"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, CheckCircle2, Clock, Target } from "lucide-react";
import {
  DevFixtureBanner,
  ErrorState,
  LoadingState,
  PageHeader,
} from "@/components/shared/state-views";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { analyticsApi } from "@/lib/api/endpoints";
import type { ProductivityMetrics } from "@/lib/api/types";
import { DEV_FIXTURES } from "@/lib/fixtures/dev-fixtures";

const PIE_COLORS = ["#4f46e5", "#7c3aed", "#0ea5e9", "#10b981"];

export default function AnalyticsPage() {
  const [range, setRange] = React.useState<7 | 30 | 90>(7);
  const [metrics, setMetrics] = React.useState<ProductivityMetrics | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<unknown>(null);
  const [usingFixture, setUsingFixture] = React.useState(false);

  const loadMetrics = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    setUsingFixture(false);
    try {
      const res = await analyticsApi.getMetrics(range);
      setMetrics(res);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [range]);

  React.useEffect(() => {
    let active = true;
    analyticsApi
      .getMetrics(range)
      .then((res) => {
        if (active) setMetrics(res);
      })
      .catch((err) => {
        if (active) setError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Productivity Analytics"
        description="Track deep-work hours, task completion velocity, and time allocation."
        actions={
          <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card p-1">
            {([7, 30, 90] as const).map((d) => (
              <Button
                key={d}
                size="sm"
                variant={range === d ? "default" : "ghost"}
                onClick={() => setRange(d)}
              >
                {d}d
              </Button>
            ))}
          </div>
        }
      />

      {usingFixture && <DevFixtureBanner onClear={() => void loadMetrics()} />}

      {loading && <LoadingState cards={4} />}
      {!loading && error != null && !metrics && (
        <ErrorState
          error={error}
          onRetry={() => void loadMetrics()}
          onLoadFixture={() => {
            setMetrics(DEV_FIXTURES.analytics);
            setUsingFixture(true);
            setError(null);
          }}
        />
      )}

      {!loading && metrics && (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Total Focus Hours</span>
                  <Clock className="h-4 w-4 text-indigo-500" />
                </div>
                <p className="mt-2 text-2xl font-bold">
                  {metrics.totalFocusHours}h
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Daily Average</span>
                  <BarChart3 className="h-4 w-4 text-violet-500" />
                </div>
                <p className="mt-2 text-2xl font-bold">
                  {metrics.avgDailyFocusHours}h
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Tasks Completed</span>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </div>
                <p className="mt-2 text-2xl font-bold">
                  {metrics.tasksCompleted}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Goal Velocity Score</span>
                  <Target className="h-4 w-4 text-cyan-500" />
                </div>
                <p className="mt-2 text-2xl font-bold">
                  {metrics.goalVelocityScore} / 100
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Focus Hours Trend</CardTitle>
                <CardDescription>Daily deep work hours logged</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.dailySeries}>
                    <defs>
                      <linearGradient id="focusGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="focusHours"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#focusGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Tasks Completed & AI Assists</CardTitle>
                <CardDescription>Daily execution throughput</CardDescription>
              </CardHeader>
              <CardContent className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar
                      dataKey="tasksCompleted"
                      name="Tasks"
                      fill="#4f46e5"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="aiAssists"
                      name="AI Assists"
                      fill="#0ea5e9"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Time Allocation by Category</CardTitle>
              <CardDescription>Distribution across workstreams</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2 items-center">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.categoryBreakdown}
                      dataKey="hours"
                      nameKey="category"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={4}
                    >
                      {metrics.categoryBreakdown.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3">
                {metrics.categoryBreakdown.map((item, idx) => (
                  <div
                    key={item.category}
                    className="flex items-center justify-between rounded-xl border border-border/70 px-4 py-2.5 text-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{
                          backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                        }}
                      />
                      <span className="font-medium">{item.category}</span>
                    </div>
                    <span className="text-muted-foreground">
                      {item.hours}h ({item.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
