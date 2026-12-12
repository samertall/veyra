import type { Policies, Step } from './types';

export interface Template {
  key: string;
  name: string;
  industry: 'financial' | 'insurance' | 'logistics' | 'healthcare' | 'legal' | 'manufacturing' | 'general';
  description: string;
  minutesPerRun: number;
  sampleInput: Record<string, any>;
  steps: Step[];
  policies?: Partial<Policies>;
}

const s = (id: string, type: Step['type'], name: string, config: Step['config'], extra: Partial<Step> = {}): Step => ({ id, type, name, config, ...extra });

export const TEMPLATES: Template[] = [
  {
    key: 'invoice-po',
    name: 'Invoice ↔ purchase order match',
    industry: 'financial',
    description: 'Compares an invoice with its PO, converts currency with live FX rates, and routes variances above tolerance to a human.',
    minutesPerRun: 14,
    sampleInput: { invoice: 'INV-4471', invoiceAmount: 12480, poAmount: 12300, currency: 'EUR' },
    steps: [
      s('s1', 'http', 'Fetch live FX rate', { method: 'GET', url: 'https://api.frankfurter.dev/v1/latest?base={{currency}}&symbols=USD', mock: { rates: { USD: 1.08 } } }, { retries: 1, onError: 'continue' }),
      s('s2', 'set', 'Store FX rate', { values: { rate: '{{steps.s1.body.rates.USD}}' } }),
      s('s3', 'condition', 'Variance above tolerance (100)?', { expr: '{{input.invoiceAmount}} - {{input.poAmount}} > 100', onTrue: 's4', onFalse: 's5' }),
      s('s4', 'approval', 'Controller review', { message: 'Invoice {{input.invoice}} exceeds PO by more than 100 {{input.currency}}. Approve posting?' }),
      s('s5', 'notify', 'Post & notify AP', { message: 'Invoice {{input.invoice}} matched and posted. Rate EUR→USD {{vars.rate}}.' }),
    ],
  },
  {
    key: 'claims-triage',
    name: 'Insurance claim triage',
    industry: 'insurance',
    description: 'Extracts claim facts, summarises with AI, and escalates high-value claims to an adjuster.',
    minutesPerRun: 22,
    sampleInput: { claimText: 'Claim CL-88213. Policyholder Jane Roe (jane.roe@example.com) reports water damage. Estimated loss: 7400 USD.' },
    policies: { redactPII: true },
    steps: [
      s('s1', 'extract', 'Extract claim facts', { source: '{{input.claimText}}', fields: 'claimId=(CL-\\d+)\nloss=Estimated loss:\\s*(\\d+)' }),
      s('s2', 'ai', 'Summarise for adjuster', { prompt: 'Summarise this insurance claim in two sentences: {{input.claimText}}', outputVar: 'summary' }),
      s('s3', 'condition', 'High value claim?', { expr: '{{vars.loss}} > 5000', onTrue: 'continue', onFalse: 's5' }),
      s('s4', 'approval', 'Adjuster approval', { message: 'Claim {{vars.claimId}} estimated at {{vars.loss}}. Approve fast-track payout?' }),
      s('s5', 'notify', 'Notify claims desk', { message: 'Claim {{vars.claimId}} processed. {{vars.summary}}' }),
    ],
  },
  {
    key: 'freight-exception',
    name: 'Freight exception handler',
    industry: 'logistics',
    description: 'Checks a shipment status endpoint, detects delays and drafts the customer update.',
    minutesPerRun: 18,
    sampleInput: { shipment: 'SHP-2291', trackingUrl: 'https://httpbin.org/json', slaHours: 48, delayHours: 61 },
    steps: [
      s('s1', 'http', 'Fetch tracking status', { method: 'GET', url: '{{input.trackingUrl}}', mock: { status: 'in_transit' } }, { retries: 2, onError: 'continue' }),
      s('s2', 'condition', 'SLA breached?', { expr: '{{input.delayHours}} > {{input.slaHours}}', onTrue: 'continue', onFalse: 'stop' }),
      s('s3', 'ai', 'Draft customer update', { prompt: 'Write a short, apologetic delay notice for shipment {{input.shipment}}, delayed {{input.delayHours}}h against a {{input.slaHours}}h SLA.', outputVar: 'notice' }),
      s('s4', 'approval', 'Dispatcher sign-off', { message: 'Send delay notice for {{input.shipment}}?' }),
      s('s5', 'notify', 'Send notice', { message: '{{vars.notice}}' }),
    ],
  },
  {
    key: 'patient-intake',
    name: 'Patient referral intake',
    industry: 'healthcare',
    description: 'Parses referral text, redacts identifiers from every log, and flags urgent referrals for clinical review.',
    minutesPerRun: 16,
    sampleInput: { referral: 'Referral for John Smith, phone 555-123-4567, email john@example.com. Priority: urgent. Reason: chest pain follow-up.' },
    policies: { redactPII: true },
    steps: [
      s('s1', 'extract', 'Parse referral', { source: '{{input.referral}}', fields: 'priority=Priority:\\s*(\\w+)\nreason=Reason:\\s*([^.]+)' }),
      s('s2', 'condition', 'Urgent?', { expr: '{{vars.priority}} == urgent', onTrue: 's3', onFalse: 's4' }),
      s('s3', 'approval', 'Clinician review', { message: 'Urgent referral: {{vars.reason}}. Schedule within 24h?' }),
      s('s4', 'notify', 'Notify scheduling', { message: 'Referral processed ({{vars.priority}}): {{vars.reason}}' }),
    ],
  },
  {
    key: 'contract-review',
    name: 'Contract clause review',
    industry: 'legal',
    description: 'Summarises a contract, checks it for risky terms and requires counsel approval before sending.',
    minutesPerRun: 35,
    sampleInput: { contract: 'Services agreement. Term: 36 months auto-renew. Liability cap: none. Governing law: Delaware.' },
    steps: [
      s('s1', 'ai', 'Identify risky clauses', { prompt: 'List the riskiest clauses in this contract in bullet points: {{input.contract}}', outputVar: 'risks' }),
      s('s2', 'condition', 'Unlimited liability?', { expr: '{{input.contract}} contains Liability cap: none', onTrue: 'continue', onFalse: 's4' }),
      s('s3', 'approval', 'Counsel approval', { message: 'Unlimited liability detected. Approve sending redlines?' }),
      s('s4', 'notify', 'Send review memo', { message: 'Contract review complete. {{vars.risks}}' }),
    ],
  },
  {
    key: 'supplier-price',
    name: 'Supplier price watch',
    industry: 'manufacturing',
    description: 'Watches a commodity or FX feed and alerts procurement when a threshold is crossed.',
    minutesPerRun: 10,
    sampleInput: { threshold: 1.05, pair: 'EUR' },
    steps: [
      s('s1', 'http', 'Fetch FX rate', { method: 'GET', url: 'https://api.frankfurter.dev/v1/latest?base={{input.pair}}&symbols=USD', mock: { rates: { USD: 1.08 } } }, { retries: 2 }),
      s('s2', 'condition', 'Above threshold?', { expr: '{{steps.s1.body.rates.USD}} > {{input.threshold}}', onTrue: 'continue', onFalse: 'stop' }),
      s('s3', 'notify', 'Alert procurement', { message: 'EUR/USD is {{steps.s1.body.rates.USD}}, above {{input.threshold}}. Review supplier quotes.' }),
    ],
  },
  {
    key: 'lead-sync',
    name: 'Lead intake & CRM sync',
    industry: 'general',
    description: 'Qualifies an inbound lead and pushes it to your CRM webhook, behind an approval gate for write calls.',
    minutesPerRun: 8,
    sampleInput: { lead: 'Acme Corp, contact amy@acme.com, 250 employees', crmUrl: 'https://httpbin.org/post' },
    policies: { requireApprovalForWrites: true, redactPII: true },
    steps: [
      s('s1', 'extract', 'Extract company size', { source: '{{input.lead}}', fields: 'size=(\\d+) employees' }),
      s('s2', 'condition', 'Qualified (50+)?', { expr: '{{vars.size}} >= 50', onTrue: 'continue', onFalse: 'stop' }),
      s('s3', 'http', 'Create CRM record', { method: 'POST', url: '{{input.crmUrl}}', headers: '{"content-type":"application/json"}', body: '{"lead":"{{input.lead}}"}', mock: { ok: true } }, { retries: 1 }),
    ],
  },
];

export const defaultPolicies: Policies = { redactPII: false, requireApprovalForWrites: true, allowedHosts: '', maxSteps: 50 };
