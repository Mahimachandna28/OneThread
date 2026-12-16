# OneThread

**One student. One coordinator. One connected team.**

OneThread is a student support prototype. A student asks for help once. A coordinator sees the whole picture. Faculty, Finance, Counselling and Student Affairs work from one shared plan, and the student can always see where things stand.

All data is fictional and saved only in your browser.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Layout

Every role gets the same dashboard layout:

- **Dark sidebar** with the menu for that role, a person card (click it to switch person, reset the demo or sign out) and a **Light / Dark** switch
- **Dashboard** with a gold welcome banner, four stat tiles and a donut chart
- **My activity** column on the right with dated check-ins, messages and updates

## Three views

| View | Menu | What you do |
| --- | --- | --- |
| **Student** (Rahul Sharma) | Dashboard, My support, Messages, Ask for help | Say what's going on once, see your plan and progress, message your coordinator |
| **Coordinator** (Ananya Mehta) | Dashboard, Students, Messages, Check-ins | See who needs you, bring in the right people, share the plan, check in, close the case |
| **Department staff** | Dashboard, My tasks, Done | Tick off what Ananya asked you to do |

## Things that respond

- Numbers count up, the donut chart and progress bars animate
- Message thread with a short "typing…" pause before Ananya replies (in the demo)
- Menu badges show how many students need you, who is waiting for a reply, and how many tasks are left
- "Add a sample request" drops a new student onto the coordinator's list
- A case can only be closed once the plan is done, a check-in has happened and the student has said how it went
- Light and dark mode, remembered between visits
- Open two tabs (say, student and coordinator) and changes show up in both

## Demo flow (2 minutes)

1. **Rahul**: "Ask for help", then "Use an example", tick the consent box, and send. Ananya replies.
2. **Ananya**: Students, open Rahul's new request, tick Dr. Arjun and Priya, then "Share the plan"
3. **Dr. Arjun / Priya**: My tasks, tick off their tasks
4. **Ananya**: book a check-in, then "It happened"
5. **Rahul**: answer "Is the support helping?" on the dashboard
6. **Ananya**: "Close Rahul's case"

## Saathi, the AI assistant

Every signed-in view has an **Ask Saathi** button at the bottom right. It opens a chat where anyone can ask anything: what happens next, who is helping, what to say to a student, which tasks are late, or general questions about college life.

- **With a Claude API key**, Saathi answers with Claude (`claude-opus-5-5`, streamed word by word). The key stays on the dev server (`server/chat.ts`), never in the browser. Each person only gets their own information in the context: a student sees their own case, Ananya sees her caseload, and staff see their tasks (with counselling notes left out).
- **On Vercel**, Saathi needs no key at all: it goes through Vercel AI Gateway (`anthropic/claude-sonnet-5.5`), signing in with the deployment's own OIDC token. Gateway usage is billed to the Vercel team's AI Gateway credits. Setting `ANTHROPIC_API_KEY` in the Vercel project switches it back to calling Anthropic directly.
- **Without a key**, Saathi uses a built-in helper that answers common questions from the demo data, so the demo still works offline.
- If someone mentions self-harm or a crisis, a card with 112 and Tele-MANAS 14416 is pinned to the top of the chat.

To turn on the AI, sign in once with the Anthropic CLI:

```bash
ant auth login
```

Or put a key from console.anthropic.com in `.env.local` (git ignores it):

```bash
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env.local
```

Then restart `npm run dev`. The header of the chat says **AI assistant · powered by Claude** when it is connected. The AI works with `npm run dev` and `npm run preview`; the single-file build always uses the built-in helper.

## Build

```bash
npm run build          # dist/
npm run build:single   # dist-single/index.html (one file, works offline)
```

Built with React, TypeScript, Tailwind CSS and Lucide icons. Font: Poppins (falls back to the system font offline).
