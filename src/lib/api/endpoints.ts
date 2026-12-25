import { apiClient } from "@/lib/api/client";
import type {
  AuthResponse,
  ChatMessage,
  ChatSession,
  ContentGenerationRequest,
  CreateDocumentPayload,
  CreateGoalPayload,
  CreateProjectPayload,
  CreateTaskPayload,
  CreateWorkflowPayload,
  DashboardSummary,
  DocumentItem,
  DocumentSearchResult,
  Flashcard,
  GenerateStudyPayload,
  GeneratedContent,
  GoalItem,
  InterviewSession,
  LoginRequest,
  NotificationItem,
  NotificationPreferences,
  OnboardingPayload,
  ProductivityMetrics,
  ProjectItem,
  QuizQuestion,
  RagQueryRequest,
  RagQueryResponse,
  RegisterRequest,
  ResumeAnalysis,
  ResumeAnalysisRequest,
  SendMessageRequest,
  StartInterviewPayload,
  StreamChunk,
  StudyDeck,
  TaskItem,
  TaskStatus,
  UpdateProfilePayload,
  UsageSummary,
  User,
  WorkflowItem,
  WorkflowRunLog,
} from "@/lib/api/types";

export const authApi = {
  login: (payload: LoginRequest) =>
    apiClient.request<AuthResponse>("/auth/login", {
      method: "POST",
      body: payload,
      skipAuth: true,
    }),

  register: (payload: RegisterRequest) =>
    apiClient.request<AuthResponse>("/auth/register", {
      method: "POST",
      body: payload,
      skipAuth: true,
    }),

  me: () => apiClient.request<User>("/auth/me"),

  completeOnboarding: (payload: OnboardingPayload) =>
    apiClient.request<User>("/auth/onboarding", {
      method: "POST",
      body: payload,
    }),

  logout: () =>
    apiClient.request<void>("/auth/logout", {
      method: "POST",
    }),
};

export const dashboardApi = {
  getSummary: () => apiClient.request<DashboardSummary>("/dashboard/summary"),
};

export const copilotApi = {
  listSessions: () => apiClient.request<ChatSession[]>("/copilot/sessions"),

  getMessages: (sessionId: string) =>
    apiClient.request<ChatMessage[]>(`/copilot/sessions/${sessionId}/messages`),

  deleteSession: (sessionId: string) =>
    apiClient.request<void>(`/copilot/sessions/${sessionId}`, {
      method: "DELETE",
    }),

  streamChat: (
    payload: SendMessageRequest,
    onChunk: (chunk: StreamChunk) => void,
    signal?: AbortSignal
  ) => apiClient.stream("/copilot/chat/stream", payload, onChunk, signal),
};

export const plannerApi = {
  listTasks: () => apiClient.request<TaskItem[]>("/planner/tasks"),

  createTask: (payload: CreateTaskPayload) =>
    apiClient.request<TaskItem>("/planner/tasks", {
      method: "POST",
      body: payload,
    }),

  updateTaskStatus: (taskId: string, status: TaskStatus) =>
    apiClient.request<TaskItem>(`/planner/tasks/${taskId}`, {
      method: "PATCH",
      body: { status },
    }),

  deleteTask: (taskId: string) =>
    apiClient.request<void>(`/planner/tasks/${taskId}`, {
      method: "DELETE",
    }),

  listProjects: () => apiClient.request<ProjectItem[]>("/planner/projects"),

  createProject: (payload: CreateProjectPayload) =>
    apiClient.request<ProjectItem>("/planner/projects", {
      method: "POST",
      body: payload,
    }),

  listGoals: () => apiClient.request<GoalItem[]>("/planner/goals"),

  createGoal: (payload: CreateGoalPayload) =>
    apiClient.request<GoalItem>("/planner/goals", {
      method: "POST",
      body: payload,
    }),

  toggleMilestone: (goalId: string, milestoneId: string, completed: boolean) =>
    apiClient.request<GoalItem>(
      `/planner/goals/${goalId}/milestones/${milestoneId}`,
      {
        method: "PATCH",
        body: { completed },
      }
    ),
};

export const careerApi = {
  analyzeResume: (payload: ResumeAnalysisRequest) =>
    apiClient.request<ResumeAnalysis>("/career/resume-analysis", {
      method: "POST",
      body: payload,
    }),

  getLatestAnalysis: () =>
    apiClient.request<ResumeAnalysis | null>("/career/resume-analysis/latest"),
};

export const documentsApi = {
  list: () => apiClient.request<DocumentItem[]>("/documents"),

  create: (payload: CreateDocumentPayload) =>
    apiClient.request<DocumentItem>("/documents", {
      method: "POST",
      body: payload,
    }),

  uploadFile: (formData: FormData) =>
    apiClient.request<DocumentItem>("/documents/upload", {
      method: "POST",
      body: formData,
    }),

  search: (query: string) =>
    apiClient.request<DocumentSearchResult[]>(
      `/documents/search?q=${encodeURIComponent(query)}`
    ),

  queryRag: (payload: RagQueryRequest) =>
    apiClient.request<RagQueryResponse>("/documents/query", {
      method: "POST",
      body: payload,
    }),

  delete: (documentId: string) =>
    apiClient.request<void>(`/documents/${documentId}`, {
      method: "DELETE",
    }),
};

export const interviewsApi = {
  list: async () => {
    const res = await apiClient.request<{ data: InterviewSession[] }>(
      "/interviews"
    );
    return res.data;
  },

  start: async (payload: StartInterviewPayload) => {
    const res = await apiClient.request<{ data: InterviewSession }>(
      "/interviews",
      {
        method: "POST",
        body: payload,
      }
    );
    return res.data;
  },

  getById: async (id: string) => {
    const res = await apiClient.request<{ data: InterviewSession }>(
      `/interviews/${id}`
    );
    return res.data;
  },

  submitAnswer: async (
    id: string,
    payload: { turnId?: string; answer: string; totalQuestions?: number }
  ) => {
    const res = await apiClient.request<{ data: InterviewSession }>(
      `/interviews/${id}/answer`,
      {
        method: "POST",
        body: payload,
      }
    );
    return res.data;
  },

  complete: async (id: string) => {
    const res = await apiClient.request<{ data: InterviewSession }>(
      `/interviews/${id}/complete`,
      {
        method: "POST",
      }
    );
    return res.data;
  },
};

export const studyApi = {
  listDecks: () => apiClient.request<StudyDeck[]>("/study/decks"),

  getDeckCards: (deckId: string) =>
    apiClient.request<Flashcard[]>(`/study/decks/${deckId}/cards`),

  generateDeck: (payload: GenerateStudyPayload) =>
    apiClient.request<StudyDeck>("/study/decks/generate", {
      method: "POST",
      body: payload,
    }),

  updateCardConfidence: (
    cardId: string,
    confidence: Flashcard["confidence"]
  ) =>
    apiClient.request<Flashcard>(`/study/cards/${cardId}`, {
      method: "PATCH",
      body: { confidence },
    }),

  generateQuiz: (topic: string, count = 5) =>
    apiClient.request<QuizQuestion[]>("/study/quiz/generate", {
      method: "POST",
      body: { topic, count },
    }),
};

export const analyticsApi = {
  getMetrics: (rangeDays: 7 | 30 | 90 = 7) =>
    apiClient.request<ProductivityMetrics>(
      `/analytics/productivity?rangeDays=${rangeDays}`
    ),
};

export const studioApi = {
  listGenerated: () => apiClient.request<GeneratedContent[]>("/studio/history"),

  generate: (payload: ContentGenerationRequest) =>
    apiClient.request<GeneratedContent>("/studio/generate", {
      method: "POST",
      body: payload,
    }),
};

export const workflowsApi = {
  list: () => apiClient.request<WorkflowItem[]>("/workflows"),

  create: (payload: CreateWorkflowPayload) =>
    apiClient.request<WorkflowItem>("/workflows", {
      method: "POST",
      body: payload,
    }),

  toggle: (workflowId: string, enabled: boolean) =>
    apiClient.request<WorkflowItem>(`/workflows/${workflowId}`, {
      method: "PATCH",
      body: { enabled },
    }),

  runNow: (workflowId: string) =>
    apiClient.request<WorkflowRunLog>(`/workflows/${workflowId}/run`, {
      method: "POST",
    }),

  delete: (workflowId: string) =>
    apiClient.request<{ deleted: boolean; id: string }>(
      `/workflows/${workflowId}`,
      {
        method: "DELETE",
      }
    ),

  listLogs: () => apiClient.request<WorkflowRunLog[]>("/workflows/logs"),
};

export const settingsApi = {
  updateProfile: (payload: UpdateProfilePayload) =>
    apiClient.request<User>("/settings/profile", {
      method: "PATCH",
      body: payload,
    }),

  listNotifications: () =>
    apiClient.request<NotificationItem[]>("/notifications"),

  markNotificationRead: (id: string) =>
    apiClient.request<NotificationItem>(`/notifications/${id}/read`, {
      method: "PATCH",
    }),

  markAllNotificationsRead: () =>
    apiClient.request<{ updatedCount: number }>("/notifications/read-all", {
      method: "PATCH",
    }),

  getNotificationPreferences: () =>
    apiClient.request<NotificationPreferences>("/settings/notifications"),

  updateNotificationPreferences: (prefs: NotificationPreferences) =>
    apiClient.request<NotificationPreferences>("/settings/notifications", {
      method: "PUT",
      body: prefs,
    }),

  getUsage: () => apiClient.request<UsageSummary>("/settings/usage"),
};
