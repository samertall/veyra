export type StepType = 'http' | 'set' | 'condition' | 'approval' | 'extract' | 'ai' | 'notify' | 'wait';

export interface Step {
  id: string;
  type: StepType;
  name: string;
  config: Record<string, any>;
  retries?: number;
  onError?: 'fail' | 'continue';
}

export interface Policies {
  redactPII: boolean;
  requireApprovalForWrites: boolean;
  allowedHosts: string;
  maxSteps: number;
}

export interface Workflow {
  id: string;
  ownerId: string;
  createdAt: number;
  updatedAt: number;
  name: string;
  description: string;
  industry: string;
  minutesPerRun: number;
  steps: Step[];
  policies: Policies;
  trigger: { token: string; schedule: 'off' | 'hourly' | 'daily'; sampleInput: Record<string, any> };
  lastScheduledAt?: number;
}

export type RunStatus = 'running' | 'completed' | 'failed' | 'waiting' | 'rejected';

export interface LogEntry {
  t: number;
  stepId: string;
  stepName: string;
  type: string;
  status: 'ok' | 'error' | 'waiting' | 'skipped' | 'info';
  ms: number;
  output?: any;
  error?: string;
}

export interface Run {
  id: string;
  ownerId: string;
  createdAt: number;
  workflowId: string;
  workflowName: string;
  status: RunStatus;
  dry: boolean;
  trigger: 'manual' | 'webhook' | 'schedule' | 'seed';
  input: Record<string, any>;
  vars: Record<string, any>;
  stepOut: Record<string, any>;
  cursor: number;
  executed: number;
  approvedSteps: string[];
  logs: LogEntry[];
  startedAt: number;
  endedAt?: number;
  durationMs?: number;
  pendingApprovalId?: string;
  minutesSaved: number;
}

export interface Approval {
  id: string;
  ownerId: string;
  createdAt: number;
  runId: string;
  workflowName: string;
  stepName: string;
  message: string;
  resumeAt: number;
  grant?: string;
  status: 'pending' | 'approved' | 'rejected';
  decidedAt?: number;
  comment?: string;
  context: Record<string, any>;
}

export interface User {
  id: string;
  ownerId: string;
  createdAt: number;
  email: string;
  name: string;
  passwordHash: string;
  hourlyRate: number;
  currency: string;
  guest?: boolean;
}

export interface AuditEntry {
  id: string;
  ownerId: string;
  createdAt: number;
  seq: number;
  action: string;
  entity: string;
  entityId: string;
  detail: string;
  prevHash: string;
  hash: string;
}
