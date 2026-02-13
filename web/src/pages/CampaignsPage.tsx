import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import type { Campaign, SurveyInvite } from '../types';

type Survey = { id: string; name: string };
type InviteWithContact = SurveyInvite & { contacts: { name: string; whatsapp: string } | null; clients: { name: string } | null };

export function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [invites, setInvites] = useState<InviteWithContact[]>([]);
  const [name, setName] = useState('');
  const [surveyId, setSurveyId] = useState('');
  const [selectedCampaign, setSelectedCampaign] = useState('');

  const load = async () => {
    const [{ data: campaignData }, { data: surveyData }] = await Promise.all([
      supabase.from('campaigns').select('*').order('created_at', { ascending: false }),
      supabase.from('surveys').select('id,name').order('name'),
    ]);
    const campaignsSafe = (campaignData ?? []) as Campaign[];
    setCampaigns(campaignsSafe);
    setSurveys((surveyData ?? []) as Survey[]);
    if (!selectedCampaign && campaignsSafe[0]) setSelectedCampaign(campaignsSafe[0].id);
  };

  const loadInvites = async (campaignId: string) => {
    const { data } = await supabase
      .from('survey_invites')
      .select('*,contacts(name,whatsapp),clients(name)')
      .eq('campaign_id', campaignId)
      .order('created_at', { ascending: false });
    setInvites((data ?? []) as InviteWithContact[]);
  };

  useEffect(() => { void load(); }, []);
  useEffect(() => { if (selectedCampaign) void loadInvites(selectedCampaign); }, [selectedCampaign]);

  const createCampaign = async () => {
    if (!name || !surveyId) return;
    await supabase.from('campaigns').insert({ name, survey_id: surveyId, status: 'active' });
    setName('');
    void load();
  };

  const generateInvites = async () => {
    if (!selectedCampaign) return;
    const { data: contacts } = await supabase.from('contacts').select('id,client_id');
    if (!contacts) return;
    const records = contacts.map((contact) => ({
      campaign_id: selectedCampaign,
      contact_id: contact.id,
      client_id: contact.client_id,
      token: crypto.randomUUID().replace(/-/g, ''),
      status: 'pending',
      expires_at: new Date(Date.now() + 1000 * 60 * 60 * 24 * 15).toISOString(),
    }));
    await supabase.from('survey_invites').insert(records);
    void loadInvites(selectedCampaign);
  };

  const openWhatsapp = async (invite: InviteWithContact) => {
    if (!invite.contacts?.whatsapp) return;
    const text = encodeURIComponent(`Olá ${invite.contacts.name}, sua opinião é importante: ${window.location.origin}/r/${invite.token}`);
    window.open(`https://wa.me/${invite.contacts.whatsapp}?text=${text}`, '_blank');
    await supabase.from('survey_invites').update({ sent_at: new Date().toISOString(), status: 'sent' }).eq('id', invite.id);
    void loadInvites(selectedCampaign);
  };

  return (
    <section>
      <h1>Campanhas</h1>
      <div className="row">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da campanha" />
        <select value={surveyId} onChange={(e) => setSurveyId(e.target.value)}>
          <option value="">Selecione o template</option>
          {surveys.map((survey) => <option key={survey.id} value={survey.id}>{survey.name}</option>)}
        </select>
        <button onClick={() => void createCampaign()}>Criar</button>
      </div>
      <div className="row">
        <select value={selectedCampaign} onChange={(e) => setSelectedCampaign(e.target.value)}>
          <option value="">Campanha ativa</option>
          {campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
        </select>
        <button onClick={() => void generateInvites()}>Gerar invites</button>
      </div>
      <table><thead><tr><th>Cliente</th><th>Contato</th><th>Status</th><th>Envio</th></tr></thead><tbody>
        {invites.map((invite) => <tr key={invite.id}><td>{invite.clients?.name}</td><td>{invite.contacts?.name}</td><td>{invite.status}</td><td><button onClick={() => void openWhatsapp(invite)}>Abrir WhatsApp</button></td></tr>)}
      </tbody></table>
    </section>
  );
}
