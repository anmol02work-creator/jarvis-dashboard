export type StageMode = 'ABSTRACT' | 'LIVE_TASK';

export type AgentVisualState =
  | 'IDLE'
  | 'THINKING'
  | 'EXECUTING'
  | 'AWAITING_PERMISSION'
  | 'COMPLETED'
  | 'STOPPED';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface PermissionRequest {
  id: string;
  taskTitle: string;
  action: string;
  agent: string;
  target: string;
  risk: RiskLevel;
  rationale: string;
  requestedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'jarvis' | 'system';
  text: string;
  timestamp: string;
  meta?: string;
}

export type TaskSceneType = 'terminal' | 'explorer' | 'browser' | 'editor';

export interface TaskStep {
  id: string;
  label: string;
  agent: string;
  scene: TaskSceneType;
  cursorX: number; // percentage 0-100
  cursorY: number; // percentage 0-100
  click?: boolean;
  typedText?: string;
  hotkey?: string;
  durationMs: number;
  terminalLines?: string[];
  explorerFiles?: Array<{ name: string; status: 'idle' | 'selected' | 'moved'; dest?: string }>;
  editorLine?: string;
  browserUrl?: string;
  browserStatus?: string;
  permission?: Omit<PermissionRequest, 'id' | 'requestedAt' | 'taskTitle'>;
}

export interface TaskScenario {
  id: string;
  title: string;
  prompt: string;
  shortLabel: string;
  scene: TaskSceneType;
  summary: string;
  steps: TaskStep[];
}

export interface SystemTelemetry {
  health: 'OPTIMAL' | 'ELEVATED' | 'HALTED';
  uptime: string;
  cpuPct: number;
  cpuTempC: number;
  cpuCores: string;
  cpuSeries: number[];
  ramPct: number;
  ramUsedGb: number;
  ramTotalGb: number;
  ramSeries: number[];
  gpuPct: number;
  gpuTempC: number;
  vramUsedGb: number;
  vramTotalGb: number;
  gpuSeries: number[];
  diskPct: number;
  diskReadMb: number;
  diskWriteMb: number;
  netDownMbps: number;
  netUpMbps: number;
  batteryPct: number;
  processes: number;
  latencyMs: number;
}
