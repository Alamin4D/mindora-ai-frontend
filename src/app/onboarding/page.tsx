"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { FadeIn } from "@/components/shared/motion-primitives";
import { useAuth } from "@/components/providers/auth-provider";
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
import { authApi } from "@/lib/api/endpoints";
import type { OnboardingPayload } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const GOAL_OPTIONS = [
  "Land a senior or leadership role",
  "Master deep work & daily focus",
  "Accelerate technical learning",
  "Automate repetitive workflows",
  "Build a standout resume & portfolio",
  "Organize research & documents",
];

const TONE_OPTIONS: {
  value: OnboardingPayload["copilotTone"];
  label: string;
  desc: string;
}[] = [
  {
    value: "concise",
    label: "Concise & Direct",
    desc: "Bullet points, zero fluff, fast action items.",
  },
  {
    value: "analytical",
    label: "Analytical & Deep",
    desc: "Structured reasoning, trade-offs, and metrics.",
  },
  {
    value: "encouraging",
    label: "Supportive Coach",
    desc: "Warm, motivating guidance for momentum.",
  },
  {
    value: "executive",
    label: "Executive Brief",
    desc: "High-level strategic framing and clarity.",
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [step, setStep] = React.useState(1);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [roleTitle, setRoleTitle] = React.useState("");
  const [experienceLevel, setExperienceLevel] =
    React.useState<OnboardingPayload["experienceLevel"]>("mid_level");
  const [primaryGoals, setPrimaryGoals] = React.useState<string[]>([
    "Master deep work & daily focus",
  ]);
  const [copilotTone, setCopilotTone] =
    React.useState<OnboardingPayload["copilotTone"]>("concise");
  const [dailyFocusTargetHours, setDailyFocusTargetHours] = React.useState(4);

  const toggleGoal = (goal: string) => {
    setPrimaryGoals((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal]
    );
  };

  const handleComplete = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await authApi.completeOnboarding({
        roleTitle: roleTitle || "Knowledge Worker",
        experienceLevel,
        primaryGoals,
        copilotTone,
        dailyFocusTargetHours,
      });
      await refreshUser();
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save onboarding preferences."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen mindora-mesh flex flex-col items-center justify-center p-4">
      <FadeIn className="w-full max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo href="/" />
          <span className="text-xs font-medium text-muted-foreground">
            Step {step} of 3
          </span>
        </div>

        <Progress value={(step / 3) * 100} />

        <Card className="shadow-xl">
          <CardHeader>
            <div className="flex items-center gap-2 text-primary text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              Personalize Mindora AI
            </div>
            <CardTitle className="text-2xl">
              {step === 1 && "Tell us about your role"}
              {step === 2 && "What are your primary goals?"}
              {step === 3 && "Calibrate your AI Copilot"}
            </CardTitle>
            <CardDescription>
              {step === 1 &&
                "This helps our Career Coach and Dashboard tailor insights to your stage."}
              {step === 2 &&
                "Select one or more outcomes you want Mindora to prioritize."}
              {step === 3 &&
                "Choose how your Copilot communicates and your daily focus target."}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
                {error}
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="roleTitle">Current or Target Role</Label>
                  <Input
                    id="roleTitle"
                    placeholder="e.g. Senior Frontend Engineer, Product Manager"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Career Stage</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(
                      [
                        ["student", "Student"],
                        ["early_career", "Early Career"],
                        ["mid_level", "Mid-Level"],
                        ["senior", "Senior / Lead"],
                        ["executive", "Executive"],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setExperienceLevel(val)}
                        className={cn(
                          "rounded-xl border px-3 py-2.5 text-xs font-medium text-left transition-all cursor-pointer",
                          experienceLevel === val
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:bg-muted"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {GOAL_OPTIONS.map((goal) => {
                  const selected = primaryGoals.includes(goal);
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => toggleGoal(goal)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left text-sm transition-all cursor-pointer",
                        selected
                          ? "border-primary bg-primary/10 text-foreground font-medium"
                          : "border-border hover:bg-muted/70 text-muted-foreground"
                      )}
                    >
                      <span>{goal}</span>
                      {selected && (
                        <Check className="h-4 w-4 text-primary shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {TONE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setCopilotTone(opt.value)}
                      className={cn(
                        "rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                        copilotTone === opt.value
                          ? "border-primary bg-primary/10"
                          : "border-border hover:bg-muted/70"
                      )}
                    >
                      <p className="text-sm font-semibold">{opt.label}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {opt.desc}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="focusHours">Daily Deep Focus Target</Label>
                    <span className="text-sm font-bold text-primary">
                      {dailyFocusTargetHours} hours/day
                    </span>
                  </div>
                  <input
                    id="focusHours"
                    type="range"
                    min={1}
                    max={10}
                    value={dailyFocusTargetHours}
                    onChange={(e) =>
                      setDailyFocusTargetHours(Number(e.target.value))
                    }
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                disabled={step === 1 || submitting}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>

              {step < 3 ? (
                <Button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  disabled={step === 2 && primaryGoals.length === 0}
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="gradient"
                  onClick={handleComplete}
                  disabled={submitting}
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Finish Setup
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  );
}
