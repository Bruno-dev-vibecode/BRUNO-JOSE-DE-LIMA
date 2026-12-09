export type UserRole = 'student' | 'admin';
export type AccessStatus = 'pending' | 'approved' | 'revoked';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: UserRole;
  accessStatus: AccessStatus;
  redeemedCode: string;
  totalAnswered: number;
  totalCorrect: number;
  totalWrong: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TopicId =
  | 'ldb'
  | 'bncc'
  | 'eca_legislacao'
  | 'teorias_aprendizagem'
  | 'tendencias_freire'
  | 'didatica_ppp'
  | 'avaliacao'
  | 'educacao_inclusiva'
  | 'alfabetizacao_infantil'
  | 'gestao_curriculo';

export type DifficultyLevel = 1 | 2 | 3 | 4 | 5;

export interface PedagogyQuestion {
  id: string;
  number: number;
  topic: TopicId;
  topicLabel: string;
  level: DifficultyLevel;
  bancaStyle: string;
  statement: string;
  options: string[];
  correctIndex: number;
  feedback: string;
  reference: string;
  isCustom?: boolean;
}

export interface ExamLevelConfig {
  level: DifficultyLevel;
  title: string;
  subtitle: string;
  questionCount: number;
  minutes: number;
  passingPercent: number;
  description: string;
  focusLabel: string;
}

export interface SprintExamConfig {
  id: 1 | 2 | 3 | 4 | 5;
  dayLabel: string;
  title: string;
  subtitle: string;
  questionCount: number;
  minutes: number;
  passingPercent: number;
  description: string;
  levelMix: Record<DifficultyLevel, number>; // count per topic (sum = 7 -> 7 * 10 topics = 70 questions)
  levelOffsets: Record<DifficultyLevel, number>; // disjoint slice offsets per topic
}

export interface TopicPerf {
  c: number; // correct
  w: number; // wrong
}

export interface ExamAttemptRecord {
  attemptId: string;
  userId: string;
  mode: 'simulado' | 'treino';
  level: number; // 1..5 for simulado, 0 for treino
  title: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  percentage: number;
  durationSeconds: number;
  wrongQuestionIds: string[];
  wrongSelectedOptions: number[];
  topicSummary: Record<string, TopicPerf>;
  createdAt?: { seconds?: number; toDate?: () => Date } | null;
}

export interface AuthorizedEmailRecord {
  emailKey: string;
  email: string;
  studentName: string;
  active: boolean;
  createdBy: string;
  createdAt?: unknown;
}

export interface AccessCodeRecord {
  code: string;
  label: string;
  active: boolean;
  createdBy: string;
  createdAt?: unknown;
}

export interface AdminSecuritySetting {
  passwordHash: string;
  hint: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export type AppView = 'inicio' | 'simulados' | 'banco' | 'desempenho' | 'admin';

export interface ActiveExamSession {
  mode: 'simulado' | 'treino';
  level: number;
  title: string;
  passingPercent: number;
  suggestedMinutes: number;
  questions: PedagogyQuestion[];
  answers: Record<string, number>;
  startedAtMs: number;
}

export interface CompletedExamResult {
  attempt: ExamAttemptRecord;
  questions: PedagogyQuestion[];
  answers: Record<string, number>;
  passingPercent: number;
}
