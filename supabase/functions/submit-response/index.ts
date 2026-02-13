import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const { token, score, reasons, comment, testimonial_consent } = await req.json();

  if (!token || typeof score !== 'number') {
    return Response.json({ error: 'token e score são obrigatórios' }, { status: 400 });
  }

  const { data: invite } = await supabase
    .from('survey_invites')
    .select('id, campaign_id, client_id, contact_id, status, expires_at, campaigns!inner(survey_id), surveys!campaigns_survey_id_fkey(survey_type)')
    .eq('token', token)
    .maybeSingle();

  if (!invite) return Response.json({ error: 'Invite não encontrado' }, { status: 404 });
  if (invite.status === 'responded') return Response.json({ error: 'Invite já respondido' }, { status: 409 });
  if (invite.expires_at && new Date(invite.expires_at) < new Date()) return Response.json({ error: 'Invite expirado' }, { status: 410 });

  const scoreType = (invite as any).surveys?.survey_type as 'NPS' | 'CSAT';
  const surveyId = (invite as any).campaigns?.survey_id as string;

  const { data: created, error: responseError } = await supabase.from('responses').insert({
    invite_id: invite.id,
    campaign_id: invite.campaign_id,
    client_id: invite.client_id,
    contact_id: invite.contact_id,
    survey_id: surveyId,
    score_type: scoreType,
    score_value: score,
    reasons: Array.isArray(reasons) ? reasons : [],
    comment: comment ?? null,
    testimonial_consent: testimonial_consent ?? false,
    payload: { token, score, reasons, comment, testimonial_consent },
  }).select('id').single();

  if (responseError) return Response.json({ error: responseError.message }, { status: 400 });

  await supabase.from('survey_invites').update({ status: 'responded', responded_at: new Date().toISOString() }).eq('id', invite.id);

  const lowScore = scoreType === 'NPS' ? score <= 6 : score <= 3;
  if (lowScore) {
    await supabase.from('cases').insert({
      response_id: created.id,
      client_id: invite.client_id,
      contact_id: invite.contact_id,
      reason: 'Nota baixa em pesquisa',
      status: 'open',
      priority: 'high',
      sla_due_at: new Date(Date.now() + 1000 * 60 * 60 * 48).toISOString(),
    });
  }

  return Response.json({ ok: true }, { status: 201 });
});
