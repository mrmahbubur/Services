export type FulfilmentJobState =
  | 'waiting_inputs'
  | 'queued'
  | 'running'
  | 'owner_review'
  | 'owner_task'
  | 'released'
  | 'failed';

export type OrderExecutionMode = 'DIRECT' | 'GUIDED' | 'TOOL_ASSISTED' | 'TEAM_HANDOFF';
export type OrderExecutionTaskStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'COMPLETED (client action confirmed)'
  | 'PENDING CLIENT ACTION'
  | 'PENDING TEAM';

export interface OrderWorkStateTask {
  id: string;
  title: string;
  mode: OrderExecutionMode;
  status: OrderExecutionTaskStatus;
  doneCondition: string;
  estimatedMinutes: number;
  completed: boolean;
  orderIndex: number;
  clientGuidanceSteps?: string[];
  evidenceReceived?: string;
  completedAt?: string;
}

export interface OrderWorkAiTriageResult {
  isComplete?: boolean;
  missingFields?: string[];
  complexity?: string;
  threeLineSummary?: string;
  riskFlags?: string[];
}

export interface HumanCheckupChecks {
  scopeAligned: boolean;
  accuracyVerified: boolean;
  privacyRedacted: boolean;
  formattingReviewed: boolean;
  clientOwnedNeutral: boolean;
  serviceChecklistComplete: boolean;
}

export interface HumanCheckupRecord {
  id: string;
  orderId: string;
  reviewerName: string;
  reviewerEmail: string;
  verdict: 'approved' | 'changes_requested';
  stage: number;
  score: number;
  notes: string;
  checkedItems: HumanCheckupChecks;
  automatedQcPassed: boolean;
  guidedTasksResolved: boolean;
  draftFingerprint: string;
  checkedAt: string;
}

export interface AToZStageReadiness {
  stage: number;
  key: string;
  label: string;
  done: boolean;
  blocked?: boolean;
  detail: string;
}

export interface OrderWorkState {
  activeStage: number;
  jobState: FulfilmentJobState | string;
  summary?: string;
  checkpointApproved?: boolean;
  revisionCount?: number;
  totalTasks?: number;
  completedTasks?: number;
  qcPassedCount?: number;
  qcTotalCount?: number;
  trackedMinutes?: number;
  pendingChangeRequests?: number;
  pendingGuidedTasks?: number;
  executionTasks?: OrderWorkStateTask[];
  humanCheckup?: HumanCheckupRecord;
  humanCheckupStale?: boolean;
  deliveryAcceptedAt?: string;
  accessRevokedConfirmed?: boolean;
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
  executionTasks?: OrderWorkStateTask[];
  universalChecks?: Record<string, boolean>;
  serviceChecks?: Record<string, boolean>;
  aiTriageResult?: OrderWorkAiTriageResult | null;
  state?: FulfilmentJobState | string;
}

export interface OrderWorkStateSaveResult {
  success: boolean;
  workState?: any;
  orderWorkState?: OrderWorkState;
}
