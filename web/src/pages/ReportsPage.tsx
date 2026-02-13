import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

type Resp = {
  id: string;
  client_id: string;
  campaign_id: string;
  submitted_at: string;
  score_type: 'NPS' | 'CSAT';
  score_value: number;
  clients: { name: string; tier: string } | null;
};

type Invite = { id: string; status: string; created_at: string; campaign_id: string };

type CaseRisk = { id: string; client_id: string; status: string };

export function ReportsPage() {
  const [responses, setResponses] = useState<Resp[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [cases, setCases] = useState<CaseRisk[]>([]);
  const [period, setPeriod] = useState('90');
  const [tier, setTier] = useState('all');
  const [campaign, setCampaign] = useState('all');

  useEffect(() => {
    void (async () => {
      const [{ data: respData }, { data: invData }, { data: caseData }] = await Promise.all([
        supabase.from('responses').select('id,client_id,campaign_id,submitted_at,score_type,score_value,clients(name,tier)'),
        supabase.from('survey_invites').select('id,status,created_at,campaign_id'),
        supabase.from('cases').select('id,client_id,status').neq('status', 'resolved'),
      ]);
      setResponses((respData ?? []) as Resp[]);
      setInvites((invData ?? []) as Invite[]);
      setCases((caseData ?? []) as CaseRisk[]);
    })();
  }, []);

  const filtered = useMemo(() => {
    const since = new Date(Date.now() - Number(period) * 86400000);
    return responses.filter((r) => new Date(r.submitted_at) >= since)
      .filter((r) => tier === 'all' || r.clients?.tier === tier)
      .filter((r) => campaign === 'all' || r.campaign_id === campaign);
  }, [responses, period, tier, campaign]);

  const nps = (subset: Resp[]) => {
    const base = subset.filter((r) => r.score_type === 'NPS');
    if (base.length === 0) return 0;
    const promoters = base.filter((r) => r.score_value >= 9).length;
    const detractors = base.filter((r) => r.score_value <= 6).length;
    return Math.round(((promoters - detractors) / base.length) * 100);
  };

  const csatBase = filtered.filter((r) => r.score_type === 'CSAT');
  const csatAvg = csatBase.length ? (csatBase.reduce((sum, r) => sum + r.score_value, 0) / csatBase.length).toFixed(2) : '0';
  const csatSat = csatBase.length ? Math.round((csatBase.filter((r) => r.score_value >= 4).length / csatBase.length) * 100) : 0;
  const responseRate = invites.length ? Math.round((invites.filter((i) => i.status === 'responded').length / invites.length) * 100) : 0;

  const clientMap = new Map<string, { name: string; npsValues: number[]; risk: boolean }>();
  filtered.forEach((r) => {
    const item = clientMap.get(r.client_id) ?? { name: r.clients?.name ?? 'N/A', npsValues: [], risk: false };
    if (r.score_type === 'NPS') item.npsValues.push(r.score_value);
    if (r.score_type === 'NPS' && r.score_value <= 6) item.risk = true;
    clientMap.set(r.client_id, item);
  });
  cases.forEach((c) => {
    const current = clientMap.get(c.client_id);
    if (current) current.risk = true;
  });
  const ranking = Array.from(clientMap.values()).map((item) => {
    const npsValue = item.npsValues.length ? Math.round(((item.npsValues.filter((v) => v >= 9).length - item.npsValues.filter((v) => v <= 6).length) / item.npsValues.length) * 100) : 0;
    return { ...item, nps: npsValue };
  });

  return (
    <section>
      <h1>Relatórios</h1>
      <div className="row">
        <select value={period} onChange={(e) => setPeriod(e.target.value)}><option value="30">30 dias</option><option value="90">90 dias</option></select>
        <select value={tier} onChange={(e) => setTier(e.target.value)}><option value="all">Todos tiers</option><option value="low">low</option><option value="mid">mid</option><option value="high">high</option><option value="touch">touch</option></select>
        <input value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="ID campanha ou all" />
      </div>
      <div className="grid-3">
        <article className="card"><h3>NPS geral ({period}d)</h3><p>{nps(filtered)}</p></article>
        <article className="card"><h3>CSAT médio / % satisfeitos</h3><p>{csatAvg} / {csatSat}%</p></article>
        <article className="card"><h3>Taxa de resposta</h3><p>{responseRate}%</p></article>
      </div>
      <h2>Ranking por NPS</h2>
      <table><thead><tr><th>Cliente</th><th>NPS</th></tr></thead><tbody>{ranking.sort((a, b) => b.nps - a.nps).map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.nps}</td></tr>)}</tbody></table>
      <h2>Risco</h2>
      <table><thead><tr><th>Cliente</th><th>Risco</th></tr></thead><tbody>{ranking.filter((r) => r.risk).map((row) => <tr key={`risk-${row.name}`}><td>{row.name}</td><td>Alto</td></tr>)}</tbody></table>
    </section>
  );
}
