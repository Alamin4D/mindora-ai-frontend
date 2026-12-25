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
import { Textarea } from "@/components/ui/textarea";
import { plannerApi } from "@/lib/api/endpoints";
import type {
  GoalItem,
  ProjectItem,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from "@/lib/api/types";
import { formatDate } from "@/lib/utils";

const taskSchema = z.object({
  title: z.string().min(2, "Title is required"),
  description: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  estimatedMinutes: z.number().min(5).max(480),
  projectId: z.string().optional(),
  dueDate: z.string().optional(),
});

type TaskFormValues = z.infer<typeof taskSchema>;

const projectSchema = z.object({
  name: z.string().min(2, "Project name is required"),
  description: z.string().optional(),
  dueDate: z.string().optional(),
});

type ProjectFormValues = z.infer<typeof projectSchema>;

const goalSchema = z.object({
  title: z.string().min(2, "Goal title is required"),
  category: z.enum(["career", "learning", "productivity", "health"]),
  targetDate: z.string().min(1, "Target date is required"),
  milestonesText: z.string().optional(),
});

type GoalFormValues = z.infer<typeof goalSchema>;

export default function PlannerPage() {
  const [tasks, setTasks] = React.useState<TaskItem[]>([]);
  const [projects, setProjects] = React.useState<ProjectItem[]>([]);
  const [goals, setGoals] = React.useState<GoalItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<unknown>(null);

  const [taskModalOpen, setTaskModalOpen] = React.useState(false);
  const [projectModalOpen, setProjectModalOpen] = React.useState(false);
  const [goalModalOpen, setGoalModalOpen] = React.useState(false);
  const [confirmDeleteTaskId, setConfirmDeleteTaskId] = React.useState<string | null>(null);

  const taskForm = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: { priority: "medium", estimatedMinutes: 30 },
  });

  const projectForm = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
  });

  const goalForm = useForm<GoalFormValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: { category: "career" },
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
        description: values.description || undefined,
        priority: values.priority as TaskPriority,
        estimatedMinutes: values.estimatedMinutes,
        projectId: values.projectId || undefined,
        dueDate: values.dueDate || undefined,
      });
      setTasks((prev) => [created, ...prev]);
      taskForm.reset({ priority: "medium", estimatedMinutes: 30 });
      setTaskModalOpen(false);
    } catch (err) {
      setError(err);
    }
  };

  const onCreateProject = async (values: ProjectFormValues) => {
    try {
      const created = await plannerApi.createProject({
        name: values.name,
        description: values.description ?? "",
        dueDate: values.dueDate || undefined,
      });
      setProjects((prev) => [created, ...prev]);
      projectForm.reset();
      setProjectModalOpen(false);
    } catch (err) {
      setError(err);
    }
  };

  const onCreateGoal = async (values: GoalFormValues) => {
    try {
      const milestones = (values.milestonesText ?? "")
        .split(/\r?\n/)
        .map((m) => m.trim())
        .filter(Boolean);
      const created = await plannerApi.createGoal({
        title: values.title,
        category: values.category,
        targetDate: values.targetDate,
        milestones,
      });
      setGoals((prev) => [created, ...prev]);
      goalForm.reset({ category: "career" });
      setGoalModalOpen(false);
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
      setConfirmDeleteTaskId(null);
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
          <div className="flex flex-wrap items-center gap-2">
            {/* Create Project */}
            <Dialog open={projectModalOpen} onOpenChange={setProjectModalOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus className="h-4 w-4" />
                  New Project
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Project</DialogTitle>
                  <DialogDescription>
                    Group related tasks under a dedicated project.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={projectForm.handleSubmit(onCreateProject)}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="projName">Project Name</Label>
                    <Input
                      id="projName"
                      placeholder="e.g. Q1 Portfolio Redesign"
                      {...projectForm.register("name")}
                    />
                    {projectForm.formState.errors.name && (
                      <p className="text-xs text-destructive">
                        {projectForm.formState.errors.name.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="projDesc">Description</Label>
                    <Textarea
                      id="projDesc"
                      rows={3}
                      placeholder="Scope and key deliverables..."
                      {...projectForm.register("description")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="projDue">Due Date (optional)</Label>
                    <Input
                      id="projDue"
                      type="date"
                      {...projectForm.register("dueDate")}
                    />
                  </div>
                  <DialogFooter>
                    <Button
                      type="submit"
                      variant="gradient"
                      disabled={projectForm.formState.isSubmitting}
                    >
                      Create Project
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {/* Create Goal */}
            <Dialog open={goalModalOpen} onOpenChange={setGoalModalOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus className="h-4 w-4" />
                  New Goal
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Goal</DialogTitle>
                  <DialogDescription>
                    Define a measurable outcome with milestones.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={goalForm.handleSubmit(onCreateGoal)}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="goalTitle">Goal Title</Label>
                    <Input
                      id="goalTitle"
                      placeholder="e.g. Pass AWS Solutions Architect Exam"
                      {...goalForm.register("title")}
                    />
                    {goalForm.formState.errors.title && (
                      <p className="text-xs text-destructive">
                        {goalForm.formState.errors.title.message}
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="goalCategory">Category</Label>
                      <select
                        id="goalCategory"
                        className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                        {...goalForm.register("category")}
                      >
                        <option value="career">Career</option>
                        <option value="learning">Learning</option>
                        <option value="productivity">Productivity</option>
                        <option value="health">Personal / Health</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="goalTargetDate">Target Date</Label>
                      <Input
                        id="goalTargetDate"
                        type="date"
                        {...goalForm.register("targetDate")}
                      />
                      {goalForm.formState.errors.targetDate && (
                        <p className="text-xs text-destructive">
                          {goalForm.formState.errors.targetDate.message}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="milestonesText">
                      Milestones (one per line)
                    </Label>
                    <Textarea
                      id="milestonesText"
                      rows={4}
                      placeholder={"Complete core networking module\nTake 2 practice exams"}
                      {...goalForm.register("milestonesText")}
                    />
                  </div>
                  <DialogFooter>
                    <Button
                      type="submit"
                      variant="gradient"
                      disabled={goalForm.formState.isSubmitting}
                    >
                      Save Goal
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {/* Create Task */}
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
                <form
                  onSubmit={taskForm.handleSubmit(onCreateTask)}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="taskTitle">Task Title</Label>
                    <Input
                      id="taskTitle"
                      placeholder="e.g. Finalize system design doc"
                      {...taskForm.register("title")}
                    />
                    {taskForm.formState.errors.title && (
                      <p className="text-xs text-destructive">
                        {taskForm.formState.errors.title.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="taskDesc">Description (optional)</Label>
                    <Textarea
                      id="taskDesc"
                      rows={2}
                      placeholder="Notes or acceptance criteria..."
                      {...taskForm.register("description")}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="priority">Priority</Label>
                      <select
                        id="priority"
                        className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                        {...taskForm.register("priority")}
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
                        {...taskForm.register("estimatedMinutes", {
                          valueAsNumber: true,
                        })}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="taskProject">Project (optional)</Label>
                      <select
                        id="taskProject"
                        className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                        {...taskForm.register("projectId")}
                      >
                        <option value="">No Project</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="taskDue">Due Date (optional)</Label>
                      <Input
                        id="taskDue"
                        type="date"
                        {...taskForm.register("dueDate")}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      type="submit"
                      variant="gradient"
                      disabled={taskForm.formState.isSubmitting}
                    >
                      Save Task
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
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
                          {task.projectName ? `${task.projectName} · ` : ""}
                          {task.estimatedMinutes ?? 30}m · {task.status}
                          {task.dueDate ? ` · Due ${formatDate(task.dueDate)}` : ""}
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
                      {confirmDeleteTaskId === task.id ? (
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-7 px-2 text-xs"
                            onClick={() => void deleteTask(task.id)}
                          >
                            Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs"
                            onClick={() => setConfirmDeleteTaskId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setConfirmDeleteTaskId(task.id)}
                          aria-label="Delete task"
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                        </Button>
                      )}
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
                description="Create a project to organize related tasks and track completion."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((proj) => (
                  <Card key={proj.id}>
                    <CardHeader>
                      <CardTitle>{proj.name}</CardTitle>
                      <CardDescription>
                        {proj.description || "No description"}
                      </CardDescription>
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
                description="Create a career, learning, or productivity goal to track milestones."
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
                      <CardDescription>
                        Target: {formatDate(goal.targetDate)}
                      </CardDescription>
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
                                m.completed
                                  ? "line-through text-muted-foreground"
                                  : ""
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
