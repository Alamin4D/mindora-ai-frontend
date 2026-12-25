"use client";

import * as React from "react";
import { Loader2, Play, Plus, Trash2, Workflow as WorkflowIcon } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { workflowsApi } from "@/lib/api/endpoints";
import type { WorkflowItem, WorkflowRunLog } from "@/lib/api/types";
import { DEV_FIXTURES } from "@/lib/fixtures/dev-fixtures";
import { formatRelativeTime } from "@/lib/utils";

export default function AutomationsPage() {
  const [workflows, setWorkflows] = React.useState<WorkflowItem[]>([]);
  const [logs, setLogs] = React.useState<WorkflowRunLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<unknown>(null);
  const [usingFixture, setUsingFixture] = React.useState(false);

  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [trigger, setTrigger] = React.useState("Schedule: Daily 08:00");
  const [action, setAction] = React.useState("Generate AI Briefing & Notify");
  const [runningId, setRunningId] = React.useState<string | null>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    setUsingFixture(false);
    try {
      const [wf, l] = await Promise.all([
        workflowsApi.list(),
        workflowsApi.listLogs(),
      ]);
      setWorkflows(wf);
      setLogs(l);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    Promise.all([workflowsApi.list(), workflowsApi.listLogs()])
      .then(([wf, l]) => {
        if (active) {
          setWorkflows(wf);
          setLogs(l);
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

  const handleToggle = async (wf: WorkflowItem) => {
    try {
      const updated = await workflowsApi.toggle(wf.id, !wf.enabled);
      setWorkflows((prev) => prev.map((w) => (w.id === wf.id ? updated : w)));
    } catch (err) {
      setError(err);
    }
  };

  const handleRunNow = async (id: string) => {
    if (runningId) return;
    setRunningId(id);
    try {
      const log = await workflowsApi.runNow(id);
      setLogs((prev) => [log, ...prev]);
    } catch (err) {
      setError(err);
    } finally {
      setRunningId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await workflowsApi.delete(id);
      setWorkflows((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      setError(err);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const created = await workflowsApi.create({
        name: name.trim(),
        description: description.trim(),
        trigger,
        action,
      });
      setWorkflows((prev) => [created, ...prev]);
      setName("");
      setDescription("");
      setOpen(false);
    } catch (err) {
      setError(err);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflow Automations"
        description="Automate recurring AI briefings, document indexing, and career digests."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="gradient" size="sm">
                <Plus className="h-4 w-4" />
                New Workflow
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Workflow Automation</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="wfName">Name</Label>
                  <Input
                    id="wfName"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Weekly Goal Review"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wfDesc">Description</Label>
                  <Input
                    id="wfDesc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Summarize completed milestones every Friday"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wfTrigger">Trigger</Label>
                  <Input
                    id="wfTrigger"
                    value={trigger}
                    onChange={(e) => setTrigger(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wfAction">Action</Label>
                  <Input
                    id="wfAction"
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                  />
                </div>
                <DialogFooter>
                  <Button type="submit" variant="gradient">
                    Create Workflow
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {usingFixture && <DevFixtureBanner onClear={() => void loadAll()} />}

      {loading && <LoadingState cards={3} />}
      {!loading && error != null && (
        <ErrorState
          error={error}
          onRetry={() => void loadAll()}
          onLoadFixture={() => {
            setWorkflows(DEV_FIXTURES.workflows);
            setUsingFixture(true);
            setError(null);
          }}
        />
      )}

      {!loading && !error && (
        <div className="space-y-6">
          {workflows.length === 0 ? (
            <EmptyState
              icon={WorkflowIcon}
              title="No workflows configured"
              description="Create your first automated trigger-action pipeline."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {workflows.map((wf) => (
                <Card key={wf.id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-4">
                    <div>
                      <CardTitle>{wf.name}</CardTitle>
                      <CardDescription>{wf.description}</CardDescription>
                    </div>
                    <Switch
                      checked={wf.enabled}
                      onCheckedChange={() => void handleToggle(wf)}
                      aria-label={`Toggle ${wf.name}`}
                    />
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <Badge variant="outline">Trigger: {wf.trigger}</Badge>
                      <Badge variant="secondary">Action: {wf.action}</Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        Runs: {wf.runCount} ·{" "}
                        {wf.lastRunAt
                          ? `Last ${formatRelativeTime(wf.lastRunAt)}`
                          : "Never run"}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={runningId === wf.id}
                          onClick={() => void handleRunNow(wf.id)}
                        >
                          {runningId === wf.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          Run Now
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => void handleDelete(wf.id)}
                          aria-label={`Delete ${wf.name}`}
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {logs.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Recent Execution Logs</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl border border-border/70 px-4 py-2.5 text-sm"
                  >
                    <div>
                      <p className="font-medium">{log.workflowName}</p>
                      <p className="text-xs text-muted-foreground">
                        {log.summary}
                      </p>
                    </div>
                    <Badge
                      variant={
                        log.status === "success" ? "success" : "destructive"
                      }
                    >
                      {log.status}
                    </Badge>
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
