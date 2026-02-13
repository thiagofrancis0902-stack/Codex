export type Tier = 'low' | 'mid' | 'high' | 'touch';

export interface Client {
  id: string;
  name: string;
  tier: Tier;
  segment: string | null;
  created_at: string;
}

export interface Contact {
  id: string;
  client_id: string;
  name: string;
  role: string | null;
  email: string | null;
  whatsapp: string;
  is_primary: boolean;
  created_at: string;
}

export interface Campaign {
  id: string;
  name: string;
  survey_id: string;
  starts_at: string | null;
  expires_at: string | null;
  status: 'draft' | 'active' | 'completed';
  created_at: string;
}

export interface SurveyInvite {
  id: string;
  campaign_id: string;
  client_id: string;
  contact_id: string;
  token: string;
  status: 'pending' | 'sent' | 'responded' | 'expired';
  expires_at: string | null;
  sent_at: string | null;
  responded_at: string | null;
  created_at: string;
}

export interface CaseItem {
  id: string;
  client_id: string;
  contact_id: string | null;
  response_id: string;
  reason: string;
  status: 'open' | 'in_progress' | 'resolved';
  priority: 'low' | 'medium' | 'high';
  owner_id: string | null;
  sla_due_at: string | null;
  created_at: string;
}
