import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import type { CaseItem, Contact } from '../types';

type HistoryRow = { id: string; submitted_at: string; score_value: number | null; score_type: string | null };

export function ClientDetailPage() {
  const { id } = useParams();
  const [tab, setTab] = useState<'contacts' | 'history' | 'cases'>('contacts');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [contactName, setContactName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');

  const load = async () => {
    if (!id) return;
    const [{ data: contactData }, { data: historyData }, { data: caseData }] = await Promise.all([
      supabase.from('contacts').select('*').eq('client_id', id).order('is_primary', { ascending: false }),
      supabase.from('responses').select('id,submitted_at,score_value,score_type').eq('client_id', id).order('submitted_at', { ascending: false }),
      supabase.from('cases').select('*').eq('client_id', id).order('created_at', { ascending: false }),
    ]);
    setContacts((contactData ?? []) as Contact[]);
    setHistory((historyData ?? []) as HistoryRow[]);
    setCases((caseData ?? []) as CaseItem[]);
  };

  useEffect(() => { void load(); }, [id]);

  const addContact = async () => {
    if (!id || !contactName || !/^\d+$/.test(whatsapp)) return;
    await supabase.from('contacts').insert({ client_id: id, name: contactName, whatsapp, is_primary: contacts.length === 0 });
    setContactName('');
    setWhatsapp('');
    void load();
  };

  const setPrimary = async (contactId: string) => {
    if (!id) return;
    await supabase.from('contacts').update({ is_primary: false }).eq('client_id', id);
    await supabase.from('contacts').update({ is_primary: true }).eq('id', contactId);
    void load();
  };

  return (
    <section>
      <h1>Cliente</h1>
      <div className="row">
        <button onClick={() => setTab('contacts')}>Contatos</button>
        <button onClick={() => setTab('history')}>Histórico</button>
        <button onClick={() => setTab('cases')}>Cases</button>
      </div>
      {tab === 'contacts' && (
        <>
          <div className="row">
            <input placeholder="Nome" value={contactName} onChange={(e) => setContactName(e.target.value)} />
            <input placeholder="WhatsApp (somente dígitos)" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
            <button onClick={() => void addContact()}>Adicionar contato</button>
          </div>
          <table><thead><tr><th>Nome</th><th>WhatsApp</th><th>Principal</th></tr></thead><tbody>
            {contacts.map((contact) => <tr key={contact.id}><td>{contact.name}</td><td>{contact.whatsapp}</td><td>{contact.is_primary ? 'Sim' : <button onClick={() => void setPrimary(contact.id)}>Definir</button>}</td></tr>)}
          </tbody></table>
        </>
      )}
      {tab === 'history' && <table><thead><tr><th>Data</th><th>Tipo</th><th>Nota</th></tr></thead><tbody>{history.map((h) => <tr key={h.id}><td>{new Date(h.submitted_at).toLocaleString()}</td><td>{h.score_type}</td><td>{h.score_value ?? '-'}</td></tr>)}</tbody></table>}
      {tab === 'cases' && <table><thead><tr><th>Motivo</th><th>Status</th><th>Prioridade</th></tr></thead><tbody>{cases.map((c) => <tr key={c.id}><td>{c.reason}</td><td>{c.status}</td><td>{c.priority}</td></tr>)}</tbody></table>}
    </section>
  );
}
