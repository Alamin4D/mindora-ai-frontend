"use client";

import * as React from "react";
import {
  Briefcase,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Sparkles,
  TrendingUp,
} from "lucide-react";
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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { careerApi, interviewsApi } from "@/lib/api/endpoints";
import type {
  InterviewDifficulty,
  InterviewSession,
  ResumeAnalysis,
} from "@/lib/api/types";

export default function CareerCoachPage() {
  const [targetRole, setTargetRole] = React.useState("");
  const [resumeText, setResumeText] = React.useState("");
  const [analysis, setAnalysis] = React.useState<ResumeAnalysis | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);

  // Mock Interview state
  const [interviews, setInterviews] = React.useState<InterviewSession[]>([]);
  const [activeInterview, setActiveInterview] =
    React.useState<InterviewSession | null>(null);
  const [interviewRole, setInterviewRole] = React.useState("");
  const [interviewCompany, setInterviewCompany] = React.useState("");
  const [interviewDifficulty, setInterviewDifficulty] =
    React.useState<InterviewDifficulty>("MID");
  const [answerText, setAnswerText] = React.useState("");
  const [interviewLoading, setInterviewLoading] = React.useState(false);

  React.useEffect(() => {
    careerApi
      .getLatestAnalysis()
      .then((res) => {
        if (res) setAnalysis(res);
      })
      .catch(() => {
        // Optional on initial load
      });
    interviewsApi
      .list()
      .then((list) => setInterviews(list))
      .catch(() => {
        // Optional on initial load
      });
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resumeText.trim().length < 30 || !targetRole.trim()) {
      setError(
        new Error(
          "Please enter a target role and at least 30 characters of resume text."
        )
      );
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await careerApi.analyzeResume({
        resumeText: resumeText.trim(),
        targetRole: targetRole.trim(),
      });
      setAnalysis(result);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!interviewRole.trim()) return;
    setInterviewLoading(true);
    setError(null);
    try {
      const session = await interviewsApi.start({
        jobRole: interviewRole.trim(),
        company: interviewCompany.trim() || undefined,
        difficulty: interviewDifficulty,
        totalQuestions: 3,
      });
      setActiveInterview(session);
      setInterviews((prev) => [session, ...prev]);
      setAnswerText("");
    } catch (err) {
      setError(err);
    } finally {
      setInterviewLoading(false);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInterview || !answerText.trim()) return;
    const pendingTurn = activeInterview.turns.find((t) => !t.userAnswer);
    setInterviewLoading(true);
    setError(null);
    try {
      const updated = await interviewsApi.submitAnswer(activeInterview.id, {
        turnId: pendingTurn?.id,
        answer: answerText.trim(),
        totalQuestions: 3,
      });
      setActiveInterview(updated);
      setAnswerText("");
    } catch (err) {
      setError(err);
    } finally {
      setInterviewLoading(false);
    }
  };

  const handleCompleteInterview = async () => {
    if (!activeInterview) return;
    setInterviewLoading(true);
    setError(null);
    try {
      const completed = await interviewsApi.complete(activeInterview.id);
      setActiveInterview(completed);
      setInterviews((prev) =>
        prev.map((i) => (i.id === completed.id ? completed : i))
      );
    } catch (err) {
      setError(err);
    } finally {
      setInterviewLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Career Coach & Mock Interviews"
        description="Analyze resume ATS fit with structured text and practice AI-evaluated mock interviews."
      />

      {error != null && (
        <ErrorState error={error} onRetry={() => setError(null)} />
      )}

      <Tabs defaultValue="resume">
        <TabsList>
          <TabsTrigger value="resume">
            <Briefcase className="h-4 w-4 mr-1.5" />
            Resume Analyzer
          </TabsTrigger>
          <TabsTrigger value="interviews">
            <MessageSquare className="h-4 w-4 mr-1.5" />
            Mock Interviews ({interviews.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="resume">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Analyze Your Resume</CardTitle>
                <CardDescription>
                  Paste your resume text below (structured text input; minimum 30
                  characters).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAnalyze} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="targetRole">Target Role</Label>
                    <Input
                      id="targetRole"
                      placeholder="e.g. Staff Frontend Engineer"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="resumeText">Resume Content</Label>
                    <Textarea
                      id="resumeText"
                      rows={10}
                      placeholder="Paste your resume text, experience bullets, and skills..."
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="gradient"
                    className="w-full"
                    disabled={loading}
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    Run AI Resume Analysis
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="lg:col-span-7 space-y-5">
              {!analysis ? (
                <EmptyState
                  icon={Briefcase}
                  title="No resume analysis yet"
                  description="Enter your target role and paste your resume on the left to receive ATS scoring, skill gaps, bullet rewrites, and interview questions."
                />
              ) : (
                <>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle>
                          ATS Readiness: {analysis.targetRole}
                        </CardTitle>
                        <CardDescription>
                          {analysis.readinessLabel}
                        </CardDescription>
                      </div>
                      <div className="text-3xl font-extrabold text-primary">
                        {analysis.atsScore}%
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <Progress value={analysis.atsScore} />
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Key Strengths
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {analysis.strengths.map((s, i) => (
                            <Badge key={i} variant="success">
                              <CheckCircle2 className="h-3 w-3" />
                              {s}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-primary" />
                        Skill Gaps & Recommendations
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {analysis.gaps.map((gap, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-border/70 p-3.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm">
                              {gap.skill}
                            </span>
                            <Badge
                              variant={
                                gap.importance === "high"
                                  ? "destructive"
                                  : "warning"
                              }
                            >
                              {gap.importance} priority
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {gap.recommendation}
                          </p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {analysis.rewrittenBullets.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>AI Bullet Rewrites</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {analysis.rewrittenBullets.map((b, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-border/70 p-3.5 space-y-1.5 text-xs"
                          >
                            <p className="text-muted-foreground line-through">
                              {b.original}
                            </p>
                            <p className="font-medium text-foreground">
                              {b.improved}
                            </p>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  {analysis.roleMatches.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Role Matches</CardTitle>
                      </CardHeader>
                      <CardContent className="grid gap-2.5 sm:grid-cols-2">
                        {analysis.roleMatches.map((r, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-border/70 p-3 text-sm"
                          >
                            <div className="flex items-center justify-between font-medium">
                              <span>{r.title}</span>
                              <Badge variant="success">
                                {r.matchPercentage}%
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {r.salaryRange}
                            </p>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  {analysis.interviewQuestions.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle>Tailored Interview Prep</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {analysis.interviewQuestions.map((q, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-border/70 bg-muted/30 p-3.5"
                          >
                            <Badge variant="outline" className="mb-1.5">
                              {q.focusArea}
                            </Badge>
                            <p className="text-sm font-medium">{q.question}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Tip: {q.tip}
                            </p>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="interviews">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-4 h-fit">
              <CardHeader>
                <CardTitle>Start Mock Interview</CardTitle>
                <CardDescription>
                  Practice role-specific questions with AI feedback.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleStartInterview} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="intRole">Job Role</Label>
                    <Input
                      id="intRole"
                      value={interviewRole}
                      onChange={(e) => setInterviewRole(e.target.value)}
                      placeholder="e.g. Senior Backend Engineer"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="intCompany">Company (optional)</Label>
                    <Input
                      id="intCompany"
                      value={interviewCompany}
                      onChange={(e) => setInterviewCompany(e.target.value)}
                      placeholder="e.g. Stripe"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="intDiff">Difficulty</Label>
                    <select
                      id="intDiff"
                      value={interviewDifficulty}
                      onChange={(e) =>
                        setInterviewDifficulty(
                          e.target.value as InterviewDifficulty
                        )
                      }
                      className="flex h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="JUNIOR">Junior</option>
                      <option value="MID">Mid-Level</option>
                      <option value="SENIOR">Senior</option>
                      <option value="STAFF">Staff</option>
                    </select>
                  </div>
                  <Button
                    type="submit"
                    variant="gradient"
                    className="w-full"
                    disabled={interviewLoading}
                  >
                    {interviewLoading && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    Start Session
                  </Button>
                </form>

                {interviews.length > 0 && (
                  <div className="mt-6 space-y-2 border-t border-border/60 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Past Sessions
                    </p>
                    {interviews.slice(0, 5).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveInterview(s)}
                        className="flex w-full items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-left text-xs hover:bg-muted cursor-pointer"
                      >
                        <span className="truncate font-medium">
                          {s.jobRole}
                        </span>
                        <Badge
                          variant={
                            s.status === "COMPLETED" ? "success" : "secondary"
                          }
                        >
                          {s.overallScore != null
                            ? `${s.overallScore}%`
                            : s.status}
                        </Badge>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="lg:col-span-8 space-y-4">
              {!activeInterview ? (
                <EmptyState
                  icon={MessageSquare}
                  title="No active mock interview"
                  description="Start a new mock interview session on the left or select a past session."
                />
              ) : (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>{activeInterview.jobRole}</CardTitle>
                      <CardDescription>
                        {activeInterview.difficulty}
                        {activeInterview.company
                          ? ` · ${activeInterview.company}`
                          : ""}
                      </CardDescription>
                    </div>
                    {activeInterview.status === "IN_PROGRESS" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleCompleteInterview()}
                        disabled={interviewLoading}
                      >
                        Finish & Score
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {activeInterview.turns.map((turn) => (
                      <div
                        key={turn.id}
                        className="rounded-xl border border-border/70 p-4 space-y-2"
                      >
                        <p className="text-sm font-semibold">
                          Q{turn.questionIndex + 1}: {turn.question}
                        </p>
                        {turn.userAnswer && (
                          <p className="text-sm text-muted-foreground bg-muted/40 rounded-lg p-3">
                            {turn.userAnswer}
                          </p>
                        )}
                        {turn.score != null && (
                          <Badge variant="success">Score: {turn.score}/100</Badge>
                        )}
                        {turn.aiFeedback?.summary && (
                          <p className="text-xs text-muted-foreground">
                            {turn.aiFeedback.summary}
                          </p>
                        )}
                      </div>
                    ))}

                    {activeInterview.status === "IN_PROGRESS" && (
                      <form onSubmit={handleSubmitAnswer} className="space-y-3">
                        <Textarea
                          rows={4}
                          value={answerText}
                          onChange={(e) => setAnswerText(e.target.value)}
                          placeholder="Type your interview answer..."
                          required
                        />
                        <Button
                          type="submit"
                          variant="gradient"
                          disabled={interviewLoading || !answerText.trim()}
                        >
                          {interviewLoading && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                          Submit Answer
                        </Button>
                      </form>
                    )}

                    {activeInterview.status === "COMPLETED" &&
                      activeInterview.overallFeedback?.summary && (
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
                          <p className="font-semibold">
                            Overall Score: {activeInterview.overallScore ?? "—"}
                            /100
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {activeInterview.overallFeedback.summary}
                          </p>
                        </div>
                      )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
