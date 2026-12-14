export interface ClientOptions {
  /** Standaard https://app.mylearnq.com */
  baseUrl?: string;
  /** Cookie header van een ingelogde sessie. Nodig buiten de browser. */
  cookie?: string;
  fetch?: typeof fetch;
  headers?: Record<string, string>;
}

export interface User {
  userId: number;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: "student" | "coach" | "admin" | string;
  isActive: boolean;
  schoolId: number | null;
  [key: string]: unknown;
}

export type PhaseKey = "preparation" | "execution" | "evaluation" | "done";

export interface Phase {
  key: PhaseKey;
  label: string;
  startedOn: string | null;
  progress: number;
}

export interface SubQuestion {
  id: string;
  text: string;
  sourceId?: number;
}

export interface Challenge {
  challengeId: number;
  ownerId: number;
  title: string;
  pitch?: string;
  learningQuestion: string;
  collaborators: number[];
  creationDate: string;
  editDate: string;
  startPreparationDate: string;
  preparationProgress: number;
  startExecutionDate: string | null;
  executionProgress: number;
  startEvaluationDate: string | null;
  evaluationProgress: number;
  endChallengeDate: string | null;
  schoolYear: string;
  timeBudgetHours: number | null;
  perspectives: number[];
  subQuestions: SubQuestion[];
  worlds: number[];
  scheduledPresentationDate: string | null;
  [key: string]: unknown;
}

export interface ChallengeWithPhase extends Challenge {
  phase: Phase;
}

export interface CheckInItem {
  itemId: number;
  checkInId: number;
  challengeId: number | null;
  description: string;
  estimatedDuration: number | null;
  blockNumber: number | null;
  challengePhaseId: number | null;
  targetProgress: number | null;
  actualProgress: number | null;
  subjectId: number | null;
}

export interface CheckIn {
  checkInId: number;
  userId: number;
  date: string;
  status: "published" | "draft" | string;
  yesterdayReflection: string | null;
  learningsOrResults: string | null;
  helpOrObstacles: string | null;
  successCriteria: string | null;
  checkoutReflection: string | null;
  items: CheckInItem[];
}

export interface Question {
  key: string;
  label: string;
  required: boolean;
  order: number;
}

export interface Perspective {
  id: number;
  title: string;
  subject: string;
  color: string;
  icon: string;
  description: string;
  [key: string]: unknown;
}

export interface World {
  id: number;
  shortName: string;
  name: string;
  description: string;
  perspectives: Perspective[];
}

export interface CoreValueScore {
  coreValueId: number;
  title: string;
  subtitle: string;
  studentScore: number | null;
  coachScore: number | null;
  skillKeys: string[];
  responseCount: number;
}

export interface WorldShare {
  worldId: number;
  name: string;
  shortName: string;
  count: number;
  fraction: number;
}

export interface Session {
  sessionId: number;
  title: string;
  description: string;
  imageUrl: string | null;
  sessionDate: string;
  sessionTime: string;
  maxParticipants: number;
  registrationCount: number;
  isRegistered: boolean;
  isPast: boolean;
  [key: string]: unknown;
}

export interface Note {
  noteId: number;
  userId: number;
  content: string;
  color: "yellow" | "pink" | "blue" | "green" | string;
  posX: number;
  posY: number;
  createdAt: string;
  updatedAt: string;
}

export interface RubricRow {
  rowId: number;
  title: string;
  subtitle: string;
  /** Beschrijving per niveau, 4 is het hoogste */
  levels: Record<1 | 2 | 3 | 4, string>;
  /** 0 tot 100, null als het nog niet is ingevuld */
  studentScore: number | null;
  coachScore: number | null;
  studentLevel: 1 | 2 | 3 | 4 | null;
  coachLevel: 1 | 2 | 3 | 4 | null;
  latest: unknown;
  highestStudent: { studentScore: number; challengeId: number; challengeTitle: string } | null;
  highestCoach: { coachScore: number; challengeId: number; challengeTitle: string } | null;
}

export interface Rubric {
  id: number;
  title: string;
  fieldKey: string | null;
  rows: RubricRow[];
}

export interface RubricPhase {
  phaseId: number;
  phaseName: string;
  rubrics: Rubric[];
}

export interface SkillInfo {
  key: string;
  color: string | null;
  label: string;
  question: string | null;
}

export interface SkillRanking {
  skillKey: string;
  rank: number;
  /** Gemiddelde van 1 tot 5 */
  visibility: number;
  priority: number;
  studentVisibility: number | null;
  coachVisibility: number | null;
  blindSpot: unknown;
  isAcademic: boolean;
  responseCount: number;
  skill: SkillInfo;
}

export interface SkillIntervention {
  id: number;
  skillKey: string;
  interventionId: number | null;
  customLabel: string | null;
  status: "pending_coach" | "active" | "completing" | "approved" | "rejected" | string;
  durationWeeks?: number;
  startDate?: string;
  endDate?: string;
  skill: SkillInfo;
  label: string | null;
  [key: string]: unknown;
}

export interface ReflectionQuestion {
  questionId: number;
  questionKey: string;
  questionText: string;
  questionDescription: string | null;
  sortOrder: number;
}

export interface ReflectionEntry {
  entryId: number;
  createdAt: string;
  updatedAt: string;
  answerCount: number;
  answers?: { questionId: number | null; phase: string; questionText: string; answerText: string }[];
}

export declare const SKILLS: SkillInfo[];
export declare function rubricLevel(score: number | null | undefined): 1 | 2 | 3 | 4 | null;

export declare class MyLearnQError extends Error {
  status?: number;
}
export declare class MyLearnQAuthError extends MyLearnQError {
  location?: string;
}

export declare function decodeDevalue(arr: unknown[]): unknown;
export declare function challengePhase(c: Challenge): Phase;

export declare class MyLearnQ {
  constructor(options?: ClientOptions);
  baseUrl: string;
  /** Gegevens van een pagina, ook met zoekparameters, bijvoorbeeld "/reflection/123?entry=4" */
  route(path: string): Promise<Record<string, unknown>>;
  /** JSON van de eigen API van de site, bijvoorbeeld "/api/rubrics?phase=1&challengeId=2&userId=3" */
  json(path: string): Promise<any>;
  me(): Promise<User>;
  checkIns(userId?: number): Promise<{
    checkIns: CheckIn[];
    challenges: Challenge[];
    questions: Question[];
    plannedMinutesByChallenge: Record<string, number>;
    workBlocksPerDay: number;
    worlds: World[];
    metadata: Record<string, unknown>;
    raw: Record<string, unknown>;
  }>;
  challenges(userId?: number): Promise<{
    challenges: ChallengeWithPhase[];
    active: ChallengeWithPhase[];
    completed: ChallengeWithPhase[];
    openCount: number;
    maxOpen: number;
    collaborators: { userId: number; name: string; avatarUrl: string | null }[];
    worlds: World[];
    raw: Record<string, unknown>;
  }>;
  growth(userId?: number): Promise<{
    coreValues: CoreValueScore[];
    worldDistribution: { worlds: WorldShare[]; total: number; favorite: WorldShare | null; leastFavorite: WorldShare | null } | null;
    challengeCount: number | null;
    sessionAttendance: { attended: number; total: number } | null;
    latestEntry: unknown;
    coachNotes: unknown[];
    intro: { title: string; description: string } | null;
    raw: Record<string, unknown>;
  }>;
  notes(userId?: number): Promise<{ notes: Note[]; raw: Record<string, unknown> }>;
  rubrics(userId?: number): Promise<{
    challenges: { challengeId: number; title: string }[];
    phases: RubricPhase[];
    initialChallengeId: number | null;
    raw: Record<string, unknown>;
  }>;
  rubricScores(challengeId: number, userId?: number): Promise<RubricPhase[]>;
  skills(userId?: number): Promise<{
    ranking: SkillRanking[];
    trend: Record<string, { date: string; visibility: number }[]>;
    nextRound: { statementId: number; skillKey: string; statement: string; isReverse: boolean }[];
    roundCount: { total: number; student: number; coach: number };
    interventions: SkillIntervention[];
    open: SkillIntervention[];
    finished: SkillIntervention[];
    availableInterventions: { id: number; skillKey: string; label: string }[];
    raw: Record<string, unknown>;
  }>;
  reflections(userId?: number, entryId?: number): Promise<{
    visible: boolean;
    intro: { title: string; description: string; startDate: string; endDate: string } | null;
    phases: { phase: string; label: string; description: string; questions: ReflectionQuestion[] }[];
    entries: ReflectionEntry[];
    selectedEntry: ReflectionEntry | null;
    raw: Record<string, unknown>;
  }>;
  sessions(userId?: number): Promise<{ sessions: Session[]; reflectionQuestions: unknown[]; raw: Record<string, unknown> }>;
  /** Laat de nakijk AI van MyLearnQ een antwoord beoordelen. Er wordt niets opgeslagen. Geeft alleen hints, nooit het goede antwoord. */
  checkAnswer(args: { subject?: CheckSubject; question: string; correctAnswer: string; studentAnswer: string; hint?: string | null; context?: string | null }): Promise<{ isCorrect: boolean; feedback: string | null; formGuidance: string | null }>;
}

export default MyLearnQ;

export type CheckSubject = "dutch-language" | "arithmetic-math" | "digital-literacy" | "citizenship";
/** De vakken waarvoor MyLearnQ een nakijk AI heeft. */
export const CHECK_SUBJECTS: CheckSubject[];
