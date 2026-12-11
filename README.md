# OneThread: Joined-Up Student Support

**One Student. One Coordinator. One Connected Team.**
*No student should be left wondering what happens next.*

OneThread is an interactive prototype for **Track 03: Joined-Up Case Management**. It is a student-centred support system that connects students, faculty mentors, counsellors, finance, student affairs and a single named **case coordinator** around one shared view of each student's support.

> All people, cases and figures are **fictional demo data**. The app runs entirely in the browser: no backend, no database, no external APIs, no real authentication.

## Run it locally

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Open **http://localhost:5173**.

Other scripts:

| Command | What it does |
|---|---|
| `npm run build` | Production build to `dist/` (`npm run preview` serves it) |
| `npm run build:single` | One self-contained offline HTML file at `dist-single/index.html`. Double-click it as a presentation backup. |
| `npm run typecheck` | TypeScript check |

## Demo portals

On the welcome screen, click a role (no password), or use the **role switcher** in the top bar at any time:

| Role | Person | Sees |
|---|---|---|
| Student | Rahul Sharma | Home, Request support, My journey, My team, Feedback |
| Coordinator | Ananya Mehta | Overview, Case management, Department coordination, Follow-ups, Insights, Safeguarding |
| Faculty Mentor | Dr. Arjun Verma | Only Faculty actions assigned to him |
| Finance | Priya Singh | Only Finance actions |
| Counsellor | Neha Kapoor | Only Counselling actions |
| Student Affairs | Meera Iyer | Only Student Affairs actions |

**START LIVE DEMO** (top bar or welcome screen) opens an 8-step guided presenter panel with talking points.
**Reset** (top bar, sidebar or welcome screen) restores the original scenario.

All portals share one state, saved in `localStorage`. Open two tabs (e.g. student and coordinator side by side) and they stay in sync.

## Project structure

```
src/
  App.tsx                    role-based screen routing
  types.ts                   case, action, follow-up, feedback model
  data/seed.ts               Rahul's case (OT-2026-001) + 11 fictional cases
  data/users.ts              demo identities, departments, action templates
  store/AppStore.tsx         shared state + every workflow action, localStorage persistence
  lib/utils.ts, metrics.ts   dates, journey stages, dashboard metrics
  components/                Layout, role switcher, DemoGuide, UI kit, case widgets
  pages/student/             Dashboard, RequestSupport, Journey, Team, Feedback
  pages/staff/               Overview, Cases, CaseDetail, Departments, FollowUps,
                             Insights, Safeguarding, DeptTasks (department roles)
```

Stack: React 18, TypeScript, Vite, Tailwind CSS, Lucide icons, Recharts.
