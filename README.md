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

## Build

```bash
npm run build          # dist/
npm run build:single   # dist-single/index.html (one file, works offline)
```

Built with React, TypeScript, Tailwind CSS and Lucide icons. Font: Poppins (falls back to the system font offline).
