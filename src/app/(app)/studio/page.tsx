"use client";

import * as React from "react";
import { Check, Copy, History, Loader2, Sparkles } from "lucide-react";
import {
  EmptyState,
  ErrorState,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { studioApi } from "@/lib/api/endpoints";
import type {
  ContentGenerationRequest,
  ContentTemplateType,
  GeneratedContent,
} from "@/lib/api/types";
import { formatRelativeTime } from "@/lib/utils";

const TEMPLATES: { value: ContentTemplateType; label: string }[] = [
  { value: "cover_letter", label: "Tailored Cover Letter" },
  { value: "linkedin_post", label: "LinkedIn Thought Post" },
  { value: "executive_summary", label: "Executive Summary" },
  { value: "study_guide", label: "Structured Study Guide" },
  { value: "project_brief", label: "Project Kickoff Brief" },
];

export default function ContentStudioPage() {
  const [template, setTemplate] =
    React.useState<ContentTemplateType>("cover_letter");
  const [topic, setTopic] = React.useState("");
  const [tone, setTone] =
    React.useState<ContentGenerationRequest["tone"]>("professional");
  const [length, setLength] =
    React.useState<ContentGenerationRequest["length"]>("medium");
  const [context, setContext] = React.useState("");

  const [history, setHistory] = React.useState<GeneratedContent[]>([]);
  const [output, setOutput] = React.useState<GeneratedContent | null>(null);
  const [generating, setGenerating] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    studioApi
      .listGenerated()
      .then((items) => {
        if (active) setHistory(items);
      })
      .catch(() => {
        // Optional history load
      });
    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim().length < 3) {
      setError(new Error("Topic must be at least 3 characters."));
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const res = await studioApi.generate({
        template,
        topic: topic.trim(),
        tone,
        length,
        context: context.trim() || undefined,
      });
      setOutput(res);
      setHistory((prev) => [res, ...prev]);
    } catch (err) {
      setError(err);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!output?.content) return;
    await navigator.clipboard.writeText(output.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Content Studio"
        description="Draft career documents, executive briefs, and study guides via your Mindora backend."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Content Parameters</CardTitle>
              <CardDescription>
                Select a template, tone, and target length.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGenerate} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="template">Template</Label>
                  <select
                    id="template"
                    value={template}
                    onChange={(e) =>
                      setTemplate(e.target.value as ContentTemplateType)
                    }
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {TEMPLATES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="studioTopic">Topic or Role</Label>
                  <Input
                    id="studioTopic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Senior Frontend Engineer at Acme AI"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="tone">Tone</Label>
                    <select
                      id="tone"
                      value={tone}
                      onChange={(e) =>
                        setTone(
                          e.target.value as ContentGenerationRequest["tone"]
                        )
                      }
                      className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="professional">Professional</option>
                      <option value="persuasive">Persuasive</option>
                      <option value="concise">Concise</option>
                      <option value="creative">Creative</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="length">Length</Label>
                    <select
                      id="length"
                      value={length}
                      onChange={(e) =>
                        setLength(
                          e.target.value as ContentGenerationRequest["length"]
                        )
                      }
                      className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="short">Short</option>
                      <option value="medium">Medium</option>
                      <option value="long">Long</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="context">Additional Context (optional)</Label>
                  <Textarea
                    id="context"
                    rows={4}
                    value={context}
                    onChange={(e) => setContext(e.target.value)}
                    placeholder="Key achievements, audience, or constraints..."
                  />
                </div>

                <Button
                  type="submit"
                  variant="gradient"
                  className="w-full"
                  disabled={generating}
                >
                  {generating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  Generate Draft
                </Button>
              </form>
            </CardContent>
          </Card>

          {history.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <History className="h-4 w-4 text-primary" />
                  Generation History
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-64 overflow-y-auto">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOutput(item)}
                    className="flex w-full items-center justify-between rounded-xl border border-border/70 px-3 py-2 text-left text-xs hover:bg-muted transition-colors cursor-pointer"
                  >
                    <span className="truncate font-medium pr-2">
                      {item.title}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          {error != null && (
            <ErrorState error={error} onRetry={() => setError(null)} />
          )}

          {!output && !error && (
            <EmptyState
              icon={Sparkles}
              title="Ready to draft"
              description="Configure your template and click Generate Draft to create content using the backend AI engine."
            />
          )}

          {output && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>{output.title}</CardTitle>
                  <CardDescription>{output.wordCount} words</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{output.template}</Badge>
                  <Button variant="outline" size="sm" onClick={handleCopy}>
                    {copied ? (
                      <Check className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="rounded-xl border border-border/70 bg-muted/30 p-5 text-sm leading-relaxed whitespace-pre-wrap">
                  {output.content}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
