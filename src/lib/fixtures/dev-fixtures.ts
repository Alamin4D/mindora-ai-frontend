import type {
  DashboardSummary,
  ProductivityMetrics,
  TaskItem,
  GoalItem,
  ProjectItem,
  StudyDeck,
  WorkflowItem,
  UsageSummary,
} from "@/lib/api/types";

/**
 * Clearly-labeled development-only UI preview fixtures.
 * Used ONLY when NEXT_PUBLIC_ENABLE_DEV_FIXTURES=true and the developer
 * explicitly clicks "Load Dev Preview Fixture" while the backend is offline.
 * Never presented as real AI results.
 */
export const DEV_FIXTURES = {
  dashboard: {
    focusHoursToday: 4.5,
    focusHoursGoal: 6,
    tasksCompletedToday: 5,
    tasksPending: 4,
    activeGoalsCount: 3,
    studyStreakDays: 12,
    aiBriefing: {
      headline: "[DEV FIXTURE] Sample Daily Briefing Layout",
      summary:
        "This is a static development layout preview. Connect your Mindora backend to receive real personalized AI briefings.",
      topPriorities: [
        "Finalize Q1 architecture spec",
        "Review system design flashcards (15m)",
        "Update portfolio case study metrics",
      ],
      generatedAt: new Date().toISOString(),
    },
    upcomingTasks: [
      {
        id: "fix-task-1",
        title: "Review backend REST API contract",
        status: "in_progress",
        priority: "high",
        dueDate: new Date().toISOString(),
        projectName: "Mindora Launch",
        estimatedMinutes: 45,
        tags: ["engineering", "api"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "fix-task-2",
        title: "Prepare behavioral interview stories",
        status: "todo",
        priority: "medium",
        dueDate: new Date().toISOString(),
        projectName: "Career Growth",
        estimatedMinutes: 30,
        tags: ["career"],
        createdAt: new Date().toISOString(),
      },
    ] as TaskItem[],
    activeGoals: [
      {
        id: "fix-goal-1",
        title: "Ship Mindora AI v1.0",
        category: "productivity",
        progress: 68,
        targetDate: "2027-02-01",
        milestones: [
          { id: "m1", title: "Design system & shell", completed: true },
          { id: "m2", title: "API integration", completed: false },
        ],
      },
    ] as GoalItem[],
    recentActivity: [
      {
        id: "act-1",
        type: "task",
        title: "[Fixture] Sample activity item",
        description: "Preview of timeline rendering",
        timestamp: new Date().toISOString(),
      },
    ],
  } satisfies DashboardSummary,

  projects: [
    {
      id: "fix-proj-1",
      name: "Mindora Frontend",
      description: "Next.js App Router SaaS interface",
      color: "#4f46e5",
      progress: 75,
      taskCount: 12,
      completedTaskCount: 9,
    },
  ] as ProjectItem[],

  analytics: {
    rangeDays: 7,
    totalFocusHours: 28.4,
    avgDailyFocusHours: 4.1,
    tasksCompleted: 34,
    completionRate: 85,
    goalVelocityScore: 91,
    dailySeries: [
      { date: "Mon", focusHours: 4.2, tasksCompleted: 5, aiAssists: 8 },
      { date: "Tue", focusHours: 3.8, tasksCompleted: 4, aiAssists: 6 },
      { date: "Wed", focusHours: 5.1, tasksCompleted: 7, aiAssists: 11 },
      { date: "Thu", focusHours: 4.5, tasksCompleted: 6, aiAssists: 9 },
      { date: "Fri", focusHours: 4.9, tasksCompleted: 6, aiAssists: 10 },
      { date: "Sat", focusHours: 2.7, tasksCompleted: 3, aiAssists: 4 },
      { date: "Sun", focusHours: 3.2, tasksCompleted: 3, aiAssists: 5 },
    ],
    categoryBreakdown: [
      { category: "Deep Work", hours: 14.5, percentage: 51 },
      { category: "Career & Prep", hours: 6.2, percentage: 22 },
      { category: "Study", hours: 4.8, percentage: 17 },
      { category: "Planning", hours: 2.9, percentage: 10 },
    ],
  } satisfies ProductivityMetrics,

  studyDecks: [
    {
      id: "fix-deck-1",
      title: "Distributed Systems Fundamentals",
      topic: "System Design",
      cardCount: 18,
      masteredCount: 11,
      lastStudiedAt: new Date().toISOString(),
    },
  ] as StudyDeck[],

  workflows: [
    {
      id: "fix-wf-1",
      name: "Morning AI Briefing",
      description: "Summarize overdue tasks and calendar priorities at 8:00 AM",
      trigger: "Schedule: Daily 08:00",
      action: "Generate Briefing & Notify",
      enabled: true,
      runCount: 14,
      lastRunAt: new Date().toISOString(),
    },
  ] as WorkflowItem[],

  usage: {
    planName: "Pro (Preview)",
    aiTokensUsed: 142000,
    aiTokensLimit: 500000,
    documentsStored: 18,
    documentsLimit: 100,
    automationsActive: 3,
    automationsLimit: 15,
    billingCycleEnd: "2027-01-23",
  } satisfies UsageSummary,
};
