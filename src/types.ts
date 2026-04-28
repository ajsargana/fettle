
export type AppMode = 'ui' | 'devops' | 'replica' | 'backend-api' | 'database-schema';

// File structure for multi-file projects
export interface GeneratedFile {
  path: string;
  name: string;
  content: string;
  language: string;
}

export interface DecisionTrace {
  element_id: string;
  element_type: 'ui_component' | 'service' | 'storage' | 'network' | 'layout' | 'endpoint' | 'table' | 'field';
  raw_label: string | null;
  possible_interpretations: string[];
  chosen_interpretation: string;
  confidence: number;
  reasoning: string;
  overridable: boolean;
}

export interface UIAnalysisResult {
  wireframe_code: string;
  wireframe_explanation: string;
  modern_code: string;
  modern_explanation: string;
  files?: GeneratedFile[];
  decision_trace: DecisionTrace[];
}

export interface DevOpsAnalysisResult {
  docker_compose: string;
  mermaid_diagram: string;
  explanation: string;
  decision_trace: DecisionTrace[];
}

export interface ReplicaAnalysisResult {
  code: string;
  test_code: string;
  explanation: string;
  fidelity_report: {
    component_count: number;
    detected_interactions: string[];
    accessibility_check: string;
  };
  decision_trace: DecisionTrace[];
}

export interface BackendAPIResult {
  express_code: string;
  fastapi_code: string;
  openapi_spec: string;
  postman_collection: string;
  explanation: string;
  decision_trace: DecisionTrace[];
}

export interface DatabaseSchemaResult {
  sql_ddl: string;
  prisma_schema: string;
  mongodb_schema: string;
  migration_script: string;
  seed_data: string;
  explanation: string;
  decision_trace: DecisionTrace[];
}

export type AnalysisResult = UIAnalysisResult | DevOpsAnalysisResult | ReplicaAnalysisResult | BackendAPIResult | DatabaseSchemaResult;

export enum AnalysisStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
  VIOLATION = 'VIOLATION'
}

export interface DragState {
  isDragging: boolean;
}

export interface ChatMessage {
  role: 'user' | 'ai';
  content: string;
}

export interface PlanMessage {
  role: 'user' | 'ai';
  content: string;
  timestamp?: Date;
}

export type ConstraintSeverity = 'hard' | 'soft';

export type ConstraintType = 'validation' | 'preference';

export interface Constraint {
  id: string;
  label: string;
  description: string;
  severity: ConstraintSeverity;
  mode: AppMode;
  type: ConstraintType;
  promptModifier?: string;
}

export interface Violation {
  constraintId: string;
  label: string;
  description: string;
  evidence: string;
  severity: ConstraintSeverity;
}

export interface Checkpoint {
  id: string;
  timestamp: Date;
  label: string;
  mode: AppMode;
  result: AnalysisResult;
  thumbnail?: string;
}

export interface StreamingState {
  isStreaming: boolean;
  currentText: string;
  thinkingSteps: string[];
  progress: number;
}
