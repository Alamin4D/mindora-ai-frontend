
"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Briefcase,
  CheckCircle2,
  Clock,
  Flame,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import {
  FadeIn,
  StaggerItem,
  StaggerList,
} from "@/components/shared/motion-primitives";
import {
  DevFixtureBanner,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from "@/components/shared/state-views";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

import { dashboardApi } from "@/lib/api/endpoints";
import type {
  DashboardSummary,
  GoalItem,
  TaskItem,
} from "@/lib/api/types";
import { DEV_FIXTURES } from "@/lib/fixtures/dev-fixtures";
import { formatRelativeTime } from "@/lib/utils";

type Briefing = DashboardSummary["aiBriefing"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function toNumber(value: unknown, fallback: number): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

/**
 * Supports common API response formats:
 * { ...summary }
 * { data: { ...summary } }
 * { success: true, data: { ...summary } }
 */
function extractDashboardSummary(response: unknown): unknown {
  if (!isRecord(response)) {
    return response;
  }

  if (isRecord(response.data)) {
    const data = response.data;

    if (isRecord(data.data)) {
      return data.data;
    }

    return data;
  }

  if (isRecord(response.summary)) {
    return response.summary;
  }

  return response;
}

/**
 * Do not use new Date() here.
 * This function can run during Next.js prerendering.
 */
function normalizeBriefing(value: unknown): Briefing {
  const briefing = isRecord(value) ? value : {};

  const generatedAt =
    typeof briefing.generatedAt === "string" &&
    !Number.isNaN(Date.parse(briefing.generatedAt))
      ? briefing.generatedAt
      : "";

  return {
    headline:
      typeof briefing.headline === "string"
        ? briefing.headline
        : "Your daily briefing",

    summary:
      typeof briefing.summary === "string"
        ? briefing.summary
        : "Review your pending tasks and active goals to plan your day.",

    topPriorities: Array.isArray(briefing.topPriorities)
      ? briefing.topPriorities.filter(
          (item): item is string => typeof item === "string"
        )
      : [],

    generatedAt,
  };
}

function normalizeDashboardSummary(
  response: unknown
): DashboardSummary {
  const raw = extractDashboardSummary(response);
  const summary = isRecord(raw) ? raw : {};

  const upcomingTasks: TaskItem[] = Array.isArray(summary.upcomingTasks)
    ? (summary.upcomingTasks as TaskItem[])
    : [];

  const activeGoals: GoalItem[] = Array.isArray(summary.activeGoals)
    ? (summary.activeGoals as GoalItem[])
    : [];

  return {
    focusHoursToday: toNumber(summary.focusHoursToday, 0),
    focusHoursGoal: toNumber(summary.focusHoursGoal, 4),
    tasksCompletedToday: toNumber(summary.tasksCompletedToday, 0),
    tasksPending: toNumber(summary.tasksPending, 0),

    activeGoalsCount: toNumber(
      summary.activeGoalsCount,
      activeGoals.length
    ),

    studyStreakDays: toNumber(summary.studyStreakDays, 0),

    aiBriefing: normalizeBriefing(summary.aiBriefing),

    upcomingTasks,

    activeGoals,

    recentActivity: Array.isArray(summary.recentActivity)
      ? (summary.recentActivity as DashboardSummary["recentActivity"])
      : [],
  };
}

export default function DashboardPage() {
  const { user } = useAuth();

  const [data, setData] = React.useState<DashboardSummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<unknown>(null);
  const [usingFixture, setUsingFixture] = React.useState(false);

  const loadDashboard = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    setUsingFixture(false);

    try {
      const response = await dashboardApi.getSummary();

      setData(normalizeDashboardSummary(response));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;

    async function fetchDashboard() {
      try {
        const response = await dashboardApi.getSummary();

        if (active) {
          setData(normalizeDashboardSummary(response));
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchDashboard();

    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.fullName?.split(" ")[0] ?? "there";

  const briefing = data?.aiBriefing ?? normalizeBriefing(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Good day, ${firstName}`}
        description="Your unified command center for deep work, goals, and AI career intelligence."
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/planner">
                <Plus className="h-4 w-4" />
                New Task
              </Link>
            </Button>

            <Button variant="gradient" size="sm" asChild>
              <Link href="/copilot">
                <Bot className="h-4 w-4" />
                Ask Copilot
              </Link>
            </Button>
          </>
        }
      />

      {usingFixture && (
        <DevFixtureBanner onClear={() => void loadDashboard()} />
      )}

      {loading && <LoadingState cards={4} />}

      {!loading && error != null && !data && (
        <ErrorState
          error={error}
          onRetry={() => void loadDashboard()}
          onLoadFixture={() => {
            setData(normalizeDashboardSummary(DEV_FIXTURES.dashboard));
            setUsingFixture(true);
            setError(null);
          }}
        />
      )}

      {!loading && data && (
        <div className="space-y-6">
          {/* KPI Row */}
          <StaggerList className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StaggerItem>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Focus Today</span>
                    <Clock className="h-4 w-4 text-indigo-500" />
                  </div>

                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold">
                      {data.focusHoursToday}h
                    </span>
                    <span className="text-xs text-muted-foreground">
                      / {data.focusHoursGoal}h goal
                    </span>
                  </div>

                  <Progress
                    className="mt-3 h-1.5"
                    value={Math.min(
                      100,
                      (data.focusHoursToday /
                        Math.max(1, data.focusHoursGoal)) *
                        100
                    )}
                  />
                </CardContent>
              </Card>
            </StaggerItem>

            <StaggerItem>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Tasks Completed</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  </div>

                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold">
                      {data.tasksCompletedToday}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {data.tasksPending} pending
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-emerald-600 dark:text-emerald-400">
                    On track for daily target
                  </p>
                </CardContent>
              </Card>
            </StaggerItem>

            <StaggerItem>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Active Goals</span>
                    <Target className="h-4 w-4 text-violet-500" />
                  </div>

                  <div className="mt-2 text-2xl font-bold">
                    {data.activeGoalsCount}
                  </div>

                  <p className="mt-3 text-xs text-muted-foreground">
                    Synced with quarterly milestones
                  </p>
                </CardContent>
              </Card>
            </StaggerItem>

            <StaggerItem>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Study Streak</span>
                    <Flame className="h-4 w-4 text-amber-500" />
                  </div>

                  <div className="mt-2 text-2xl font-bold">
                    {data.studyStreakDays} days
                  </div>

                  <p className="mt-3 text-xs text-muted-foreground">
                    Keep momentum in Study Lab
                  </p>
                </CardContent>
              </Card>
            </StaggerItem>
          </StaggerList>

          {/* AI Briefing + Quick Actions */}
          <div className="grid gap-6 lg:grid-cols-3">
            <FadeIn className="lg:col-span-2">
              <Card className="h-full border-indigo-500/25 bg-gradient-to-br from-indigo-500/[0.06] via-card to-violet-500/[0.06]">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge>
                      <Sparkles className="h-3 w-3" />
                      AI Daily Briefing
                    </Badge>

                    <span className="text-xs text-muted-foreground">
                      {briefing.generatedAt
                        ? formatRelativeTime(briefing.generatedAt)
                        : "Not generated yet"}
                    </span>
                  </div>

                  <CardTitle className="mt-2 text-xl">
                    {briefing.headline}
                  </CardTitle>

                  <CardDescription>
                    {briefing.summary}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Top Recommended Priorities
                  </p>

                  {briefing.topPriorities.length === 0 ? (
                    <p className="rounded-xl border border-border/70 bg-card/80 px-3.5 py-3 text-sm text-muted-foreground">
                      No recommended priorities yet. Review your upcoming
                      tasks and active goals to get started.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {briefing.topPriorities.map((priority, index) => (
                        <li
                          key={`${index}-${priority}`}
                          className="flex items-center gap-3 rounded-xl border border-border/70 bg-card/80 px-3.5 py-2.5 text-sm"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {index + 1}
                          </span>

                          <span>{priority}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </FadeIn>

            <FadeIn delay={0.08}>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>
                    Jump into your most-used tools
                  </CardDescription>
                </CardHeader>

                <CardContent className="grid gap-2.5">
                  {[
                    {
                      href: "/copilot",
                      label: "Start AI Copilot Session",
                      icon: Bot,
                    },
                    {
                      href: "/career",
                      label: "Analyze Resume & Role Fit",
                      icon: Briefcase,
                    },
                    {
                      href: "/study",
                      label: "Review Flashcards",
                      icon: Sparkles,
                    },
                    {
                      href: "/analytics",
                      label: "Inspect Focus Analytics",
                      icon: Clock,
                    },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="flex items-center justify-between rounded-xl border border-border/70 bg-background/60 px-3.5 py-3 text-sm font-medium transition-all hover:border-primary/40 hover:bg-accent/60"
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-primary" />
                          {item.label}
                        </span>

                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    );
                  })}
                </CardContent>
              </Card>
            </FadeIn>
          </div>

          {/* Upcoming Tasks + Active Goals */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Upcoming Tasks</CardTitle>
                  <CardDescription>
                    Next items in your queue
                  </CardDescription>
                </div>

                <Button variant="ghost" size="sm" asChild>
                  <Link href="/planner">View all</Link>
                </Button>
              </CardHeader>

              <CardContent>
                {data.upcomingTasks.length === 0 ? (
                  <EmptyState
                    title="No upcoming tasks"
                    description="Create a task in your planner to start tracking today's focus."
                  />
                ) : (
                  <div className="space-y-2.5">
                    {data.upcomingTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {task.title}
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {task.projectName ?? "General"} ·{" "}
                            {task.estimatedMinutes ?? 30}m
                          </p>
                        </div>

                        <Badge
                          variant={
                            task.priority === "high" ||
                            task.priority === "urgent"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {task.priority}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Active Goals</CardTitle>
                  <CardDescription>
                    Milestone completion progress
                  </CardDescription>
                </div>

                <Button variant="ghost" size="sm" asChild>
                  <Link href="/planner?tab=goals">Manage</Link>
                </Button>
              </CardHeader>

              <CardContent>
                {data.activeGoals.length === 0 ? (
                  <EmptyState
                    title="No active goals"
                    description="Define a career or learning goal to track milestones."
                  />
                ) : (
                  <div className="space-y-4">
                    {data.activeGoals.map((goal) => (
                      <div key={goal.id} className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">
                            {goal.title}
                          </span>

                          <span className="font-semibold text-primary">
                            {goal.progress}%
                          </span>
                        </div>

                        <Progress
                          value={Math.min(
                            100,
                            Math.max(0, goal.progress)
                          )}
                          className="h-2"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {data.recentActivity.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest updates across your workspace</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data.recentActivity.slice(0, 6).map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-border/70 px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{act.title}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {act.description}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatRelativeTime(act.timestamp)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
