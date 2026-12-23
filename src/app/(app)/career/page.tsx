"use client";

import * as React from "react";
import {
  Briefcase,
  CheckCircle2,
  Loader2,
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
import { Textarea } from "@/components/ui/textarea";
import { careerApi } from "@/lib/api/endpoints";
import type { ResumeAnalysis } from "@/lib/api/types";

export default function CareerCoachPage() {
  const [targetRole, setTargetRole] = React.useState("");
  const [resumeText, setResumeText] = React.useState("");
  const [analysis, setAnalysis] = React.useState<ResumeAnalysis | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<unknown>(null);

  React.useEffect(() => {
    careerApi
      .getLatestAnalysis()
      .then((res) => {
        if (res) setAnalysis(res);
      })
      .catch(() => {
        // Latest analysis is optional on initial load
      });
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeText.trim() || !targetRole.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const result = await careerApi.analyzeResume({
        resumeText,
        targetRole,
      });
      setAnalysis(result);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Career Coach & Resume Analyzer"
        description="Evaluate ATS readiness, uncover skill gaps, and get tailored bullet rewrites and interview prep."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Analyze Your Resume</CardTitle>
            <CardDescription>
              Submit your resume text and target role to the Mindora Career API.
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
          {error != null && (
            <ErrorState error={error} onRetry={() => setError(null)} />
          )}

          {!analysis && !error && (
            <EmptyState
              icon={Briefcase}
              title="No resume analysis yet"
              description="Enter your target role and paste your resume on the left to receive ATS scoring, skill gaps, and interview questions."
            />
          )}

          {analysis && (
            <>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>ATS Readiness: {analysis.targetRole}</CardTitle>
                    <CardDescription>{analysis.readinessLabel}</CardDescription>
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
                        <span className="font-medium text-sm">{gap.skill}</span>
                        <Badge
                          variant={
                            gap.importance === "high" ? "destructive" : "warning"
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
    </div>
  );
}
