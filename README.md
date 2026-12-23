# Mindora AI — Frontend

Premium AI-powered productivity and career management SaaS frontend built with **Next.js App Router**, **React**, **TypeScript**, **Tailwind CSS**, **shadcn/ui** primitives, **Motion**, **Recharts**, **React Hook Form**, and **Zod**.

> **Frontend-only repository:** This workspace contains only the frontend application. All AI inference, persistence, and authentication are served by the separate Mindora AI backend via REST & SSE.

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | `http://localhost:8000/api/v1` | Base URL of the Mindora AI backend REST API. |
| `NEXT_PUBLIC_APP_URL` | No | `http://localhost:3000` | Public frontend URL for metadata. |
| `NEXT_PUBLIC_ENABLE_DEV_FIXTURES` | No | `false` | Set to `true` only in local development to allow loading clearly-labeled static UI layout fixtures when the backend is offline. |

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification Commands

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Documented Backend REST & Streaming Endpoints

All requests are sent through the centralized typed API client (`src/lib/api/client.ts`) with `Authorization: Bearer <token>` when authenticated.

### Auth & Onboarding
- `POST /auth/login` — Email/password login (`AuthResponse`)
- `POST /auth/register` — User registration (`AuthResponse`)
- `GET /auth/me` — Current user profile (`User`)
- `POST /auth/onboarding` — Save onboarding preferences (`User`)
- `POST /auth/logout` — Revoke session

### Dashboard
- `GET /dashboard/summary` — KPIs, AI daily briefing, upcoming tasks, active goals, recent activity

### AI Copilot (Streaming)
- `GET /copilot/sessions` — List chat sessions
- `GET /copilot/sessions/:id/messages` — Fetch conversation history
- `DELETE /copilot/sessions/:id` — Delete a session
- `POST /copilot/chat/stream` — SSE/NDJSON streaming chat endpoint (`{ type: "session" | "token" | "done" | "error", ... }`)

### Tasks, Projects & Goals
- `GET /planner/tasks` · `POST /planner/tasks` · `PATCH /planner/tasks/:id` · `DELETE /planner/tasks/:id`
- `GET /planner/projects` · `POST /planner/projects`
- `GET /planner/goals` · `POST /planner/goals` · `PATCH /planner/goals/:goalId/milestones/:milestoneId`

### AI Career Coach
- `POST /career/resume-analysis` — Analyze resume text against target role
- `GET /career/resume-analysis/latest` — Fetch latest saved analysis

### Document Library & AI Search
- `GET /documents` · `POST /documents` · `POST /documents/upload` · `DELETE /documents/:id`
- `GET /documents/search?q=...` — Semantic AI document search

### Study Companion
- `GET /study/decks` · `GET /study/decks/:id/cards` · `POST /study/decks/generate`
- `PATCH /study/cards/:id` — Update spaced-repetition confidence
- `POST /study/quiz/generate` — Generate adaptive quiz questions

### Productivity Analytics
- `GET /analytics/productivity?rangeDays=7|30|90` — Focus hours, completion velocity, category breakdown

### AI Content Studio
- `GET /studio/history` · `POST /studio/generate`

### Workflow Automations
- `GET /workflows` · `POST /workflows` · `PATCH /workflows/:id` · `POST /workflows/:id/run` · `GET /workflows/logs`

### Settings, Notifications & Usage
- `PATCH /settings/profile`
- `GET /notifications` · `PATCH /notifications/:id/read`
- `GET /settings/notifications` · `PUT /settings/notifications`
- `GET /settings/usage`
