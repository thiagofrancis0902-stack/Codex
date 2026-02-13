import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import type { CaseItem } from '../types';

export function CasesPage() {
  const [cases, setCases] = useState<CaseItem[]>([]);

  const load = async () => {
    const { data } = await supabase.from('cases').select('*').order('created_at', { ascending: false });
    setCases((data ?? []) as CaseItem[]);
  };

  useEffect(() => { void load(); }, []);

  const setStatus = async (id: string, status: CaseItem['status']) => {
    await supabase.from('cases').update({ status }).eq('id', id);
    void load();
  };

  return (
    <section>
      <h1>Fila de Cases</h1>
      <table><thead><tr><th>Motivo</th><th>Status</th><th>SLA</th><th>Ação</th></tr></thead><tbody>
        {cases.map((item) => <tr key={item.id}><td>{item.reason}</td><td>{item.status}</td><td>{item.sla_due_at ? new Date(item.sla_due_at).toLocaleString() : '-'}</td><td>
          <button onClick={() => void setStatus(item.id, 'in_progress')}>Em andamento</button>
          <button onClick={() => void setStatus(item.id, 'resolved')}>Resolver</button>
        </td></tr>)}
      </tbody></table>
    </section>
  );
}
