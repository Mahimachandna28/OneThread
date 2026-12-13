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

## Three views

| View | What you do |
| --- | --- |
| **Student** (Rahul Sharma) | Say what's going on in your own words, see where things are, and message your coordinator |
| **Coordinator** (Ananya Mehta) | See who needs you today, bring in the right people, share the plan, check in, and close the case |
| **Department staff** | A short to-do list of what Ananya asked you to do |

Switch people at any time with the "Viewing as" menu at the top.

## Things that respond

- A real message thread between student and coordinator, with a short "typing…" pause before Ananya replies (in the demo)
- "Needs you" list that changes as you work: new requests, replies waiting, check-ins due
- New requests light up when they arrive ("Add a sample request")
- A case can only be closed once the plan is done, a check-in has happened and the student has said how it went
- Open two tabs (say, student and coordinator) and changes show up in both

## Demo flow (2 minutes)

1. **Rahul**: "Ask for help with something else", then "Use an example", tick the consent box, and send. Ananya replies.
2. **Ananya**: open Rahul's new request, tick Dr. Arjun and Priya, then "Share the plan"
3. **Dr. Arjun / Priya**: tick off their tasks
4. **Ananya**: book a check-in, then "It happened"
5. **Rahul**: answer "Is the support helping?"
6. **Ananya**: "Close Rahul's case"

"Reset the demo" at the bottom of every page brings back the starting data.

## Build

```bash
npm run build          # dist/
npm run build:single   # dist-single/index.html (one file, works offline)
```

Built with React, TypeScript and Tailwind CSS.
