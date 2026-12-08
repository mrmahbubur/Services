export type FulfilmentJobState =
  | 'waiting_inputs'
  | 'queued'
  | 'running'
  | 'owner_review'
  | 'owner_task'
  | 'released'
  | 'failed';

export interface OrderWorkState {
  activeStage: number;
  jobState: FulfilmentJobState | string;
  summary?: string;
  checkpointApproved?: boolean;
  revisionCount?: number;
  updatedAt?: string;
}

export interface OrderWorkStateLogEntry {
  id?: string;
  timestamp?: string;
  action: string;
  reason?: string;
  operator?: string;
}

export interface OrderWorkStateUpdatePayload {
  workingDraft?: string;
  logEntry?: OrderWorkStateLogEntry;
  revisionCount?: number;
  checkpointApproved?: boolean;
  activeStage?: number;
  executionTasks?: any[];
  universalChecks?: Record<string, boolean>;
  serviceChecks?: Record<string, boolean>;
  aiTriageResult?: any;
  state?: FulfilmentJobState | string;
}
