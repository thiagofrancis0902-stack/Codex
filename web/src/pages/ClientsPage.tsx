import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import type { Client, Tier } from '../types';

const tierOptions: Tier[] = ['low', 'mid', 'high', 'touch'];

type CsvRow = { client_name: string; tier: Tier; segment: string; contact_name: string; role: string; email: string; whatsapp: string; is_primary: string };

function parseCSV(text: string): CsvRow[] {
  const [header, ...lines] = text.split(/\r?\n/).filter(Boolean);
  const keys = header.split(',').map((k) => k.trim());
  return lines.map((line) => {
    const values = line.split(',').map((v) => v.trim());
    return Object.fromEntries(keys.map((key, idx) => [key, values[idx] ?? ''])) as CsvRow;
  });
}

export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newTier, setNewTier] = useState<Tier>('mid');

  const load = async () => {
    const { data } = await supabase.from('clients').select('*').order('created_at', { ascending: false });
    setClients((data ?? []) as Client[]);
  };

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => clients.filter((c) => c.name.toLowerCase().includes(query.toLowerCase())), [clients, query]);

  const createClient = async () => {
    if (!newName) return;
    await supabase.from('clients').insert({ name: newName, tier: newTier });
    setNewName('');
    void load();
  };

  const importCSV = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const rows = parseCSV(text);

    for (const row of rows) {
      if (!/^\d+$/.test(row.whatsapp)) continue;
      const { data: clientData } = await supabase
        .from('clients')
        .upsert({ name: row.client_name, tier: row.tier || 'mid', segment: row.segment || null }, { onConflict: 'name' })
        .select('id')
        .single();
      if (!clientData) continue;
      await supabase.from('contacts').insert({
        client_id: clientData.id,
        name: row.contact_name,
        role: row.role || null,
        email: row.email || null,
        whatsapp: row.whatsapp,
        is_primary: row.is_primary === 'true',
      });
    }
    void load();
  };

  return (
    <section>
      <h1>Clientes</h1>
      <div className="row">
        <input placeholder="Filtrar cliente" value={query} onChange={(e) => setQuery(e.target.value)} />
        <input type="file" accept=".csv" onChange={importCSV} />
      </div>
      <div className="row">
        <input placeholder="Novo cliente" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <select value={newTier} onChange={(e) => setNewTier(e.target.value as Tier)}>{tierOptions.map((tier) => <option key={tier}>{tier}</option>)}</select>
        <button onClick={() => void createClient()}>Adicionar</button>
      </div>
      <table>
        <thead><tr><th>Nome</th><th>Tier</th><th>Ações</th></tr></thead>
        <tbody>
          {filtered.map((client) => (
            <tr key={client.id}><td>{client.name}</td><td>{client.tier}</td><td><Link to={`/app/clients/${client.id}`}>Abrir</Link></td></tr>
          ))}
        </tbody>
      </table>
      <small>CSV esperado: client_name,tier,segment,contact_name,role,email,whatsapp,is_primary</small>
    </section>
  );
}
