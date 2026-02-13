import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

type Survey = { id: string; name: string; survey_type: 'NPS' | 'CSAT'; config_json: Record<string, unknown> };

const defaultConfig = {
  questions: [
    { id: 'score', type: 'score' },
    { id: 'reasons', type: 'checkbox', when: 'score<=6 || score<=3' },
    { id: 'comment', type: 'textarea', when: 'score<=6 || score<=3' },
    { id: 'testimonial_consent', type: 'boolean', when: 'score>=9' },
  ],
};

export function SurveysPage() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [name, setName] = useState('');
  const [type, setType] = useState<'NPS' | 'CSAT'>('NPS');

  const load = async () => {
    const { data } = await supabase.from('surveys').select('*').order('created_at', { ascending: false });
    setSurveys((data ?? []) as Survey[]);
  };

  useEffect(() => { void load(); }, []);

  const create = async () => {
    if (!name) return;
    await supabase.from('surveys').insert({ name, survey_type: type, config_json: defaultConfig });
    setName('');
    void load();
  };

  return (
    <section>
      <h1>Templates</h1>
      <div className="row">
        <input placeholder="Nome" value={name} onChange={(e) => setName(e.target.value)} />
        <select value={type} onChange={(e) => setType(e.target.value as 'NPS' | 'CSAT')}><option>NPS</option><option>CSAT</option></select>
        <button onClick={() => void create()}>Criar</button>
      </div>
      <table><thead><tr><th>Nome</th><th>Tipo</th></tr></thead><tbody>{surveys.map((s) => <tr key={s.id}><td>{s.name}</td><td>{s.survey_type}</td></tr>)}</tbody></table>
    </section>
  );
}
