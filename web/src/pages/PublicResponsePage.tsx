import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

type InvitePayload = {
  invite_id: string;
  token: string;
  status: string;
  expires_at: string | null;
  contact_name: string | null;
  survey_name: string | null;
  survey_type: 'NPS' | 'CSAT' | null;
};

const lowReasons = ['Atendimento lento', 'Produto confuso', 'Falta de suporte', 'Outro'];

export function PublicResponsePage() {
  const { token } = useParams();
  const [invite, setInvite] = useState<InvitePayload | null>(null);
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState('');
  const [reasons, setReasons] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!token) return;
    void (async () => {
      const { data } = await supabase.rpc('public_get_invite', { token_input: token }).maybeSingle();
      if (data) {
        setInvite(data as unknown as InvitePayload);
        setStatus('ready');
      } else {
        setStatus('not_found');
      }
    })();
  }, [token]);

  const isLow = useMemo(() => {
    if (!invite?.survey_type) return false;
    return invite.survey_type === 'NPS' ? score <= 6 : score <= 3;
  }, [invite, score]);

  const canConsent = invite?.survey_type === 'NPS' && score >= 9;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const endpoint = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/submit-response`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({ token, score, reasons, comment, testimonial_consent: consent }),
    });
    setStatus(response.ok ? 'submitted' : 'error');
  };

  if (status === 'loading') return <p>Carregando...</p>;
  if (status === 'not_found') return <p>Link inválido.</p>;
  if (status === 'submitted') return <p>Obrigado pela resposta!</p>;

  const max = invite?.survey_type === 'NPS' ? 10 : 5;

  return (
    <section className="card narrow">
      <h1>{invite?.survey_name}</h1>
      <p>Olá, {invite?.contact_name}. Sua resposta é confidencial e tratada conforme LGPD para melhoria de atendimento.</p>
      <form onSubmit={submit}>
        <label>Nota (0 a {max})<input type="number" min={0} max={max} value={score} onChange={(e) => setScore(Number(e.target.value))} required /></label>
        {isLow && (
          <>
            <p>Quais motivos melhor explicam sua nota?</p>
            {lowReasons.map((reason) => (
              <label key={reason}><input type="checkbox" checked={reasons.includes(reason)} onChange={(e) => setReasons((prev) => e.target.checked ? [...prev, reason] : prev.filter((v) => v !== reason))} />{reason}</label>
            ))}
            <label>Comentário
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} />
            </label>
          </>
        )}
        {canConsent && <label><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />Autorizo uso do meu depoimento.</label>}
        <button type="submit">Enviar</button>
      </form>
      {status === 'error' && <p className="error">Não foi possível enviar.</p>}
    </section>
  );
}
