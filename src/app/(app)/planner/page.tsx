"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CheckCircle2,
  Circle,
  FolderKanban,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import {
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { plannerApi } from "@/lib/api/endpoints";
import type {
  GoalItem,
  ProjectItem,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from "@/lib/api/types";

const taskSchema = z.object({
  title: z.string().min(2, "Title is required"),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  estimatedMinutes: z.number().min(5).max(480),
});

type TaskFormValues = z.infer<typeof taskSchema>;

export default function PlannerPage() {
  const [tasks, setTasks] = React.useState<TaskItem[]>([]);
  const [projects, setProjects] = React.useState<ProjectItem[]>([]);
  const [goals, setGoals] = React.useState<GoalItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<unknown>(null);
  const [taskModalOpen, setTaskModalOpen] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: { priority: "medium", estimatedMinutes: 30 },
  });

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [t, p, g] = await Promise.all([
        plannerApi.listTasks(),
        plannerApi.listProjects(),
        plannerApi.listGoals(),
      ]);
      setTasks(t);
      setProjects(p);
      setGoals(g);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      plannerApi.listTasks(),
      plannerApi.listProjects(),
      plannerApi.listGoals(),
    ])
      .then(([t, p, g]) => {
        if (active) {
          setTasks(t);
          setProjects(p);
          setGoals(g);
        }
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
  }, []);

  const onCreateTask = async (values: TaskFormValues) => {
    try {
      const created = await plannerApi.createTask({
        title: values.title,
        priority: values.priority as TaskPriority,
        estimatedMinutes: values.estimatedMinutes,
      });
      setTasks((prev) => [created, ...prev]);
      reset();
      setTaskModalOpen(false);
    } catch (err) {
      setError(err);
    }
  };

  const toggleTaskDone = async (task: TaskItem) => {
    const nextStatus: TaskStatus = task.status === "done" ? "todo" : "done";
    try {
      const updated = await plannerApi.updateTaskStatus(task.id, nextStatus);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch (err) {
      setError(err);
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await plannerApi.deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err);
    }
  };

  const toggleMilestone = async (
    goalId: string,
    milestoneId: string,
    completed: boolean
  ) => {
    try {
      const updated = await plannerApi.toggleMilestone(
        goalId,
        milestoneId,
        completed
      );
      setGoals((prev) => prev.map((g) => (g.id === goalId ? updated : g)));
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tasks, Projects & Goals"
        description="Connect daily execution tasks to multi-week projects and long-term goals."
        actions={
          <Dialog open={taskModalOpen} onOpenChange={setTaskModalOpen}>
            <DialogTrigger asChild>
              <Button variant="gradient" size="sm">
                <Plus className="h-4 w-4" />
                Add Task
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Task</DialogTitle>
                <DialogDescription>
                  Add a new actionable item to your planner.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit(onCreateTask)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="taskTitle">Task Title</Label>
                  <Input
                    id="taskTitle"
                    placeholder="e.g. Finalize system design doc"
                    {...register("title")}
                  />
                  {errors.title && (
                    <p className="text-xs text-destructive">
                      {errors.title.message}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="priority">Priority</Label>
                    <select
                      id="priority"
                      className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      {...register("priority")}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="minutes">Estimate (mins)</Label>
                    <Input
                      id="minutes"
                      type="number"
                      {...register("estimatedMinutes", { valueAsNumber: true })}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" variant="gradient" disabled={isSubmitting}>
                    Save Task
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {loading && <LoadingState cards={3} />}

      {!loading && error != null && (
        <ErrorState error={error} onRetry={() => void loadAll()} />
      )}

      {!loading && !error && (
        <Tabs defaultValue="tasks">
          <TabsList>
            <TabsTrigger value="tasks">Tasks ({tasks.length})</TabsTrigger>
            <TabsTrigger value="projects">
              Projects ({projects.length})
            </TabsTrigger>
            <TabsTrigger value="goals">Goals ({goals.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="tasks" className="space-y-3">
            {tasks.length === 0 ? (
              <EmptyState
                title="No tasks yet"
                description="Create your first task to start organizing your day."
              />
            ) : (
              tasks.map((task) => (
                <Card key={task.id} className="p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => void toggleTaskDone(task)}
                        className="text-primary hover:scale-110 transition-transform cursor-pointer"
                        aria-label="Toggle task completion"
                      >
                        {task.status === "done" ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5 text-muted-foreground" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={
                            task.status === "done"
                              ? "text-sm font-medium line-through text-muted-foreground truncate"
                              : "text-sm font-medium truncate"
                          }
                        >
                          {task.title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {task.estimatedMinutes ?? 30}m · {task.status}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          task.priority === "urgent" || task.priority === "high"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {task.priority}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => void deleteTask(task.id)}
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="projects">
            {projects.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="No projects found"
                description="Projects created in the backend will appear here with task progress."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((proj) => (
                  <Card key={proj.id}>
                    <CardHeader>
                      <CardTitle>{proj.name}</CardTitle>
                      <CardDescription>{proj.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">
                          {proj.completedTaskCount} / {proj.taskCount} tasks
                        </span>
                        <span className="font-semibold">{proj.progress}%</span>
                      </div>
                      <Progress value={proj.progress} />
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="goals">
            {goals.length === 0 ? (
              <EmptyState
                icon={Target}
                title="No goals configured"
                description="Track career, learning, and productivity milestones here."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {goals.map((goal) => (
                  <Card key={goal.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <Badge>{goal.category}</Badge>
                        <span className="text-sm font-bold text-primary">
                          {goal.progress}%
                        </span>
                      </div>
                      <CardTitle className="mt-2">{goal.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Progress value={goal.progress} />
                      <div className="space-y-2 pt-2">
                        {goal.milestones.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() =>
                              void toggleMilestone(goal.id, m.id, !m.completed)
                            }
                            className="flex w-full items-center gap-2.5 rounded-lg border border-border/60 px-3 py-2 text-left text-xs hover:bg-muted/60 cursor-pointer"
                          >
                            {m.completed ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                            ) : (
                              <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
                            )}
                            <span
                              className={
                                m.completed ? "line-through text-muted-foreground" : ""
                              }
                            >
                              {m.title}
                            </span>
                          </button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
