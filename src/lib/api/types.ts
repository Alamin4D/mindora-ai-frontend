// ============================================================================
// Mindora AI — Centralized Domain & API Type Definitions
// ============================================================================

export type ApiStatus = "idle" | "loading" | "success" | "error";

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

// --- Auth & Onboarding ------------------------------------------------------

export interface User {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  roleTitle?: string | null;
  plan: "free" | "pro" | "team";
  onboardingCompleted: boolean;
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  user: User;
  data?: {
    user?: User;
    tokens?: {
      accessToken: string;
      refreshToken?: string;
      expiresIn?: string;
    };
  };
}

export interface OnboardingPayload {
  roleTitle: string;
  experienceLevel: "student" | "early_career" | "mid_level" | "senior" | "executive";
  primaryGoals: string[];
  copilotTone: "concise" | "analytical" | "encouraging" | "executive";
  dailyFocusTargetHours: number;
}

// --- Dashboard --------------------------------------------------------------

export interface DashboardSummary {
  focusHoursToday: number;
  focusHoursGoal: number;
  tasksCompletedToday: number;
  tasksPending: number;
  activeGoalsCount: number;
  studyStreakDays: number;
  aiBriefing: {
    headline: string;
    summary: string;
    topPriorities: string[];
    generatedAt: string;
  };
  upcomingTasks: TaskItem[];
  activeGoals: GoalItem[];
  recentActivity: ActivityItem[];
}

export interface ActivityItem {
  id: string;
  type: "task" | "copilot" | "career" | "study" | "document" | "workflow";
  title: string;
  description: string;
  timestamp: string;
}

// --- AI Copilot Chat --------------------------------------------------------

export type CopilotMode = "general" | "productivity" | "career" | "study" | "writing";

export interface ChatSession {
  id: string;
  title: string;
  mode: CopilotMode;
  updatedAt: string;
  messageCount: number;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
  citations?: { title: string; documentId?: string }[];
}

export interface SendMessageRequest {
  sessionId?: string;
  mode: CopilotMode;
  message: string;
  contextDocumentIds?: string[];
}

export interface StreamChunk {
  type: "token" | "session" | "done" | "error";
  content?: string;
  sessionId?: string;
  messageId?: string;
  error?: string;
}

// --- Tasks, Projects, & Goals -----------------------------------------------

export type TaskStatus = "todo" | "in_progress" | "done";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  projectId?: string | null;
  projectName?: string | null;
  estimatedMinutes?: number;
  tags: string[];
  createdAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  priority: TaskPriority;
  dueDate?: string;
  projectId?: string;
  estimatedMinutes?: number;
  tags?: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  color: string;
  progress: number;
  taskCount: number;
  completedTaskCount: number;
  dueDate?: string | null;
}

export interface CreateProjectPayload {
  name: string;
  description: string;
  color?: string;
  dueDate?: string;
}

export interface GoalItem {
  id: string;
  title: string;
  category: "career" | "learning" | "productivity" | "health";
  progress: number;
  targetDate: string;
  milestones: { id: string; title: string; completed: boolean }[];
}

export interface CreateGoalPayload {
  title: string;
  category: GoalItem["category"];
  targetDate: string;
  milestones: string[];
}

// --- Career Coach & Resume Analysis -----------------------------------------

export interface ResumeAnalysisRequest {
  resumeText: string;
  targetRole: string;
}

export interface ResumeAnalysis {
  id: string;
  targetRole: string;
  atsScore: number;
  readinessLabel: string;
  strengths: string[];
  gaps: { skill: string; importance: "high" | "medium"; recommendation: string }[];
  rewrittenBullets: { original: string; improved: string }[];
  roleMatches: { title: string; matchPercentage: number; salaryRange: string }[];
  interviewQuestions: { question: string; focusArea: string; tip: string }[];
  analyzedAt: string;
}

// --- AI Mock Interviews -----------------------------------------------------

export type InterviewDifficulty = "JUNIOR" | "MID" | "SENIOR" | "STAFF";

export interface InterviewTurn {
  id: string;
  sessionId: string;
  questionIndex: number;
  question: string;
  userAnswer?: string | null;
  aiFeedback?: {
    strengths?: string[];
    improvements?: string[];
    summary?: string;
  } | null;
  score?: number | null;
  createdAt: string;
}

export interface InterviewSession {
  id: string;
  jobRole: string;
  company?: string | null;
  difficulty: InterviewDifficulty;
  focusAreas: string[];
  status: "IN_PROGRESS" | "COMPLETED";
  overallScore?: number | null;
  overallFeedback?: {
    summary?: string;
    strengths?: string[];
    improvements?: string[];
  } | null;
  turns: InterviewTurn[];
  createdAt: string;
}

export interface StartInterviewPayload {
  jobRole: string;
  company?: string;
  difficulty?: InterviewDifficulty;
  focusAreas?: string[];
  totalQuestions?: number;
}

// --- Document Library & AI Search -------------------------------------------

export interface DocumentItem {
  id: string;
  title: string;
  fileType: "pdf" | "markdown" | "docx" | "note";
  sizeBytes: number;
  tags: string[];
  summary?: string;
  status?: "PROCESSING" | "READY" | "FAILED";
  chunkCount?: number;
  uploadedAt: string;
}

export interface DocumentSearchResult {
  documentId: string;
  title: string;
  snippet: string;
  relevanceScore: number;
  matchedAt: string;
}

export interface RagCitation {
  sourceNumber: number;
  documentId: string;
  title: string;
  fileName?: string;
  chunkIndex: number;
  similarity: number;
  excerpt: string;
}

export interface RagQueryRequest {
  question: string;
  documentIds?: string[];
  topK?: number;
}

export interface RagQueryResponse {
  answer: string;
  citations: RagCitation[];
}

export interface CreateDocumentPayload {
  title: string;
  content: string;
  fileType?: DocumentItem["fileType"];
  tags?: string[];
}

// --- Study Companion, Quizzes & Flashcards ----------------------------------

export interface StudyDeck {
  id: string;
  title: string;
  topic: string;
  cardCount: number;
  masteredCount: number;
  lastStudiedAt?: string | null;
}

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  hint?: string;
  confidence: "new" | "learning" | "mastered";
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GenerateStudyPayload {
  topic: string;
  sourceText?: string;
  cardCount?: number;
}

// --- Productivity Analytics -------------------------------------------------

export interface DailyFocusPoint {
  date: string;
  focusHours: number;
  tasksCompleted: number;
  aiAssists: number;
}

export interface CategoryBreakdown {
  category: string;
  hours: number;
  percentage: number;
}

export interface ProductivityMetrics {
  rangeDays: 7 | 30 | 90;
  totalFocusHours: number;
  avgDailyFocusHours: number;
  tasksCompleted: number;
  completionRate: number;
  goalVelocityScore: number;
  dailySeries: DailyFocusPoint[];
  categoryBreakdown: CategoryBreakdown[];
}

// --- AI Content Studio ------------------------------------------------------

export type ContentTemplateType =
  | "cover_letter"
  | "linkedin_post"
  | "executive_summary"
  | "study_guide"
  | "project_brief";

export interface ContentGenerationRequest {
  template: ContentTemplateType;
  topic: string;
  tone: "professional" | "persuasive" | "concise" | "creative";
  length: "short" | "medium" | "long";
  context?: string;
}

export interface GeneratedContent {
  id: string;
  template: ContentTemplateType;
  title: string;
  content: string;
  wordCount: number;
  createdAt: string;
}

// --- Workflow Automation ----------------------------------------------------

export interface WorkflowItem {
  id: string;
  name: string;
  description: string;
  trigger: string;
  action: string;
  enabled: boolean;
  lastRunAt?: string | null;
  runCount: number;
}

export interface CreateWorkflowPayload {
  name: string;
  description: string;
  trigger: string;
  action: string;
}

export interface WorkflowRunLog {
  id: string;
  workflowId: string;
  workflowName: string;
  status: "success" | "failed";
  summary: string;
  executedAt: string;
}

// --- Settings, Notifications, & Usage ---------------------------------------

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  read: boolean;
  category: "ai" | "task" | "career" | "system";
  createdAt: string;
}

export interface NotificationPreferences {
  dailyBriefingEmail: boolean;
  taskReminders: boolean;
  careerAlerts: boolean;
  weeklyDigest: boolean;
  inAppSounds: boolean;
}

export interface UsageSummary {
  planName: string;
  aiTokensUsed: number;
  aiTokensLimit: number;
  documentsStored: number;
  documentsLimit: number;
  automationsActive: number;
  automationsLimit: number;
  billingCycleEnd: string;
}

export interface UpdateProfilePayload {
  fullName: string;
  roleTitle: string;
}
