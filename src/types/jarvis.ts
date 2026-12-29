export type NavView =
  | 'overview'
  | 'dag'
  | 'models'
  | 'agents'
  | 'memory'
  | 'safety';

export type NodeStatus =
  | 'COMPLETED'
  | 'RUNNING'
  | 'READY'
  | 'PENDING'
  | 'RETRYING'
  | 'FAILED'
  | 'SKIPPED';

export type GuardStatus =
  | 'CONSISTENT'
  | 'WARNING'
  | 'MISMATCH'
  | 'REPLAN_REQUIRED';

export type GuardAction =
  | 'PROCEED'
  | 'WARN'
  | 'RECOVER'
  | 'REPLAN'
  | 'BLOCK';

export type MemoryType = 'semantic' | 'episodic' | 'procedural';

export type EventSeverity = 'INFO' | 'WARN' | 'GUARD' | 'CRITICAL';

export type ConnectionMode = 'SIMULATION' | 'LIVE_CONNECTING' | 'LIVE_CONNECTED';

export interface DagNode {
  id: string;
  label: string;
  level: number; // Kahn topological sort level L0, L1, L2...
  intent: string;
  action: string;
  tool: string;
  agent: string;
  dependsOn: string[];
  dependencyType: 'ROOT' | 'DATA' | 'STATE' | 'RESOURCE' | 'CONTEXT';
  status: NodeStatus;
  estimatedMs: number;
  actualMs?: number;
  guardStatus: GuardStatus;
  checkpointSaved: boolean;
  recoveryHint?: string;
  description: string;
}

export interface FeatureFlags {
  model_a_enabled: boolean;
  model_a_logging_mode: boolean;
  model_a_advisory_mode: boolean;
  model_b_enabled: boolean;
  model_b_logging_mode: boolean;
  consistency_guard_enabled: boolean;
  warning_mode_enabled: boolean;
  controlled_blocking_enabled: boolean;
}

export interface FeatureFlagMeta {
  key: keyof FeatureFlags;
  envVar: string;
  label: string;
  group: 'Model A' | 'Model B' | 'Consistency Guard';
  description: string;
  defaultValue: boolean;
}

export interface DesktopAgentInfo {
  id: string;
  name: string;
  modulePath: string;
  backend: string;
  status: 'ACTIVE' | 'IDLE' | 'GUARDED' | 'STOPPED';
  actionsToday: number;
  avgLatencyMs: number;
  successRate: number;
  lastAction: string;
  lastTimestamp: string;
  safeMode: boolean;
  capabilities: string[];
}

export interface ChangedResource {
  type: 'APPLICATION' | 'FILE' | 'BROWSER_TAB' | 'PROCESS';
  identifier: string;
  change: 'ADDED' | 'MISSING';
  severity: 'LOW' | 'MODERATE' | 'HIGH';
}

export interface RetrievalCandidate {
  id: string;
  goal: string;
  domain: string;
  score: number;
  rank: number;
  status: 'COMPLETED' | 'PARTIAL';
  continuationNodes: string[];
  matchedApps: string[];
}

export interface MemoryRecord {
  memory_id: string;
  memory_type: MemoryType;
  content: string;
  summary: string;
  tags: string[];
  source: string;
  confidence: number;
  importance: number;
  is_active: boolean;
  created_at: string;
  last_accessed_at: string;
  ttl_label: string;
}

export interface ProactiveSuggestion {
  id: string;
  title: string;
  rationale: string;
  sourceModule: string;
  confidence: number;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  actionLabel: string;
  targetView: NavView;
  commandPrompt: string;
  dismissed?: boolean;
}

export interface BusEvent {
  id: string;
  timestamp: string;
  severity: EventSeverity;
  source: string;
  topic: string;
  message: string;
  payload?: Record<string, string | number | boolean>;
}

export interface AcceptanceCriterion {
  id: string;
  criterion: string;
  status: 'PASS' | 'PARTIAL' | 'OPEN';
  evidence: string;
}

export interface EmergencyStopState {
  isStopped: boolean;
  reason: string | null;
  triggeredAt: string | null;
  lockFile: string;
  hotkey: string;
}
