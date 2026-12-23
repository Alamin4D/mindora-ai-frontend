"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  Check,
  CheckCircle2,
  FileSearch,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { FadeIn, StaggerItem, StaggerList } from "@/components/shared/motion-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Bot,
    title: "Streaming AI Copilot",
    description:
      "Context-aware assistant for daily planning, technical synthesis, and career strategy with real-time streaming.",
    color: "text-indigo-600 bg-indigo-500/10",
  },
  {
    icon: Briefcase,
    title: "AI Career Coach",
    description:
      "ATS resume scoring, bullet rewrites, skill-gap diagnostics, and tailored interview preparation.",
    color: "text-violet-600 bg-violet-500/10",
  },
  {
    icon: CheckCircle2,
    title: "Tasks, Projects & Goals",
    description:
      "Unified execution planner connecting daily focus blocks to quarterly milestones.",
    color: "text-emerald-600 bg-emerald-500/10",
  },
  {
    icon: FileSearch,
    title: "Document Library & Search",
    description:
      "Upload notes, specs, and PDFs for instant semantic AI search and grounded citations.",
    color: "text-cyan-600 bg-cyan-500/10",
  },
  {
    icon: BookOpen,
    title: "Study Lab & Flashcards",
    description:
      "Turn any topic into spaced-repetition flashcards and adaptive quizzes with explanations.",
    color: "text-amber-600 bg-amber-500/10",
  },
  {
    icon: Workflow,
    title: "Workflow Automations",
    description:
      "Automate morning briefings, resume checks, and weekly analytics digests without code.",
    color: "text-rose-600 bg-rose-500/10",
  },
];

const PLANS = [
  {
    name: "Starter",
    price: "$0",
    period: "/month",
    description: "Essential AI productivity for individuals getting organized.",
    features: [
      "50 AI Copilot messages / month",
      "Tasks, Projects & Goal Planner",
      "5 Documents in Library",
      "Basic Study Flashcards",
    ],
    cta: "Start Free",
    popular: false,
  },
  {
    name: "Pro",
    price: "$19",
    period: "/month",
    description: "Full AI career intelligence, analytics, and unlimited study.",
    features: [
      "Unlimited Streaming Copilot",
      "AI Resume & Career Coach",
      "Semantic Document Search (100 docs)",
      "AI Content Studio & Automations",
      "Advanced Recharts Analytics",
    ],
    cta: "Get Pro",
    popular: true,
  },
  {
    name: "Team",
    price: "$49",
    period: "/seat",
    description: "Shared workspaces, team goals, and custom workflow pipelines.",
    features: [
      "Everything in Pro",
      "Shared Project & Goal Spaces",
      "Priority AI Inference",
      "Team Usage & Admin Controls",
    ],
    cta: "Contact Sales",
    popular: false,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-foreground transition-colors">
              How it works
            </a>
            <a href="#pricing" className="hover:text-foreground transition-colors">
              Pricing
            </a>
            <Link href="/dashboard" className="hover:text-foreground transition-colors">
              Workspace
            </Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button variant="gradient" size="sm" asChild>
              <Link href="/register">
                Get Started
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden mindora-mesh pt-16 pb-24 sm:pt-24 sm:pb-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <FadeIn className="mx-auto max-w-3xl text-center">
              <Badge className="mb-5 px-3.5 py-1 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5" />
                Introducing Mindora AI Workspace
              </Badge>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl bg-gradient-to-br from-foreground via-foreground to-indigo-600 dark:to-indigo-400 bg-clip-text text-transparent leading-[1.1]">
                Your AI Operating System for Deep Work & Career Growth
              </h1>
              <p className="mt-6 text-base sm:text-lg text-muted-foreground leading-relaxed">
                Unite streaming AI Copilot, goal planning, resume intelligence,
                semantic document search, and study mastery in one calm,
                high-velocity workspace.
              </p>
              <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
                <Button size="lg" variant="gradient" asChild>
                  <Link href="/register">
                    Launch Your Workspace
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/dashboard">Explore App Shell</Link>
                </Button>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                No credit card required · Connects seamlessly to your Mindora REST API
              </p>
            </FadeIn>

            {/* Interactive Product Preview Frame */}
            <FadeIn delay={0.15} className="mt-14 mx-auto max-w-5xl">
              <div className="rounded-2xl border border-border/80 bg-card/90 p-2 sm:p-3 shadow-2xl shadow-indigo-500/10 backdrop-blur-xl">
                <div className="rounded-xl border border-border/60 bg-background p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/60 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                        <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">
                        mindora.ai/dashboard — Personalized Command Center
                      </span>
                    </div>
                    <Badge variant="success">Live REST & SSE Ready</Badge>
                  </div>

                  <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-border/60 bg-card p-4">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Deep Focus Today</span>
                        <Zap className="h-4 w-4 text-indigo-500" />
                      </div>
                      <p className="mt-2 text-2xl font-bold">4.5h / 6h</p>
                      <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                        +18% vs. 7-day average
                      </p>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-card p-4">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>ATS Career Readiness</span>
                        <Briefcase className="h-4 w-4 text-violet-500" />
                      </div>
                      <p className="mt-2 text-2xl font-bold">88 / 100</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Senior Product Engineer
                      </p>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-card p-4">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Study Mastery</span>
                        <BarChart3 className="h-4 w-4 text-cyan-500" />
                      </div>
                      <p className="mt-2 text-2xl font-bold">12-Day Streak</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Distributed Systems Deck
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </FadeIn>
          </div>
        </section>

        {/* Features Bento Grid */}
        <section id="features" className="py-20 sm:py-28 border-t border-border/60">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="outline" className="mb-3">
                12 Integrated Modules
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Everything you need to execute, learn, and advance
              </h2>
              <p className="mt-3 text-muted-foreground">
                Stop context-switching between disconnected notes, task apps, and
                chat windows.
              </p>
            </div>

            <StaggerList className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <StaggerItem key={feat.title}>
                    <Card className="h-full hover:border-primary/40 hover:shadow-md transition-all">
                      <CardHeader>
                        <div
                          className={`mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl ${feat.color}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <CardTitle>{feat.title}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {feat.description}
                        </p>
                      </CardContent>
                    </Card>
                  </StaggerItem>
                );
              })}
            </StaggerList>
          </div>
        </section>

        {/* Workflow Highlight */}
        <section id="workflow" className="py-20 bg-muted/40 border-y border-border/60">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <Badge className="mb-3">Built for Real Workflows</Badge>
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  From morning briefing to career milestone in one flow
                </h2>
                <p className="mt-4 text-muted-foreground leading-relaxed">
                  Mindora connects your goals, documents, and study sessions so
                  every AI recommendation is grounded in your actual work.
                </p>
                <ul className="mt-6 space-y-3 text-sm">
                  {[
                    "Real-time SSE streaming Copilot with mode switching",
                    "Interactive 3D flashcards and adaptive quiz generation",
                    "Recharts productivity telemetry across 7, 30, and 90 days",
                    "Strict backend API separation with zero exposed keys",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Card className="p-6 bg-card">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">
                      Automated Career & Focus Loop
                    </span>
                    <Badge variant="success">Active</Badge>
                  </div>
                  {[
                    {
                      step: "08:00 AM",
                      title: "AI Morning Briefing",
                      desc: "Prioritizes 3 high-leverage tasks from your active goals",
                    },
                    {
                      step: "12:30 PM",
                      title: "15-Min Study Companion",
                      desc: "Reviews spaced-repetition cards from uploaded PDFs",
                    },
                    {
                      step: "05:00 PM",
                      title: "Resume & Skill Sync",
                      desc: "Logs completed project impact directly to career profile",
                    },
                  ].map((row) => (
                    <div
                      key={row.step}
                      className="flex items-start gap-4 rounded-xl border border-border/70 bg-background p-3.5"
                    >
                      <span className="rounded-md bg-primary/10 px-2 py-1 font-mono text-xs font-semibold text-primary">
                        {row.step}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{row.title}</p>
                        <p className="text-xs text-muted-foreground">{row.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Simple, transparent pricing
              </h2>
              <p className="mt-3 text-muted-foreground">
                Start free and upgrade as your AI usage and career goals scale.
              </p>
            </div>

            <div className="mt-14 grid gap-6 lg:grid-cols-3">
              {PLANS.map((plan) => (
                <Card
                  key={plan.name}
                  className={
                    plan.popular
                      ? "relative border-primary shadow-xl shadow-indigo-500/10"
                      : ""
                  }
                >
                  {plan.popular && (
                    <Badge className="absolute -top-3 left-6">
                      Most Popular
                    </Badge>
                  )}
                  <CardHeader>
                    <CardTitle>{plan.name}</CardTitle>
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold">{plan.price}</span>
                      <span className="text-sm text-muted-foreground">
                        {plan.period}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {plan.description}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <ul className="space-y-2.5 text-sm">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <Check className="h-4 w-4 text-primary shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      className="w-full"
                      variant={plan.popular ? "gradient" : "outline"}
                      asChild
                    >
                      <Link href="/register">{plan.cta}</Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/60 bg-card/50 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo href="/" />
          <p className="text-xs text-muted-foreground">
            © 2026 Mindora AI. Built with Next.js App Router,
            Tailwind CSS & TypeScript.
          </p>
        </div>
      </footer>
    </div>
  );
}
