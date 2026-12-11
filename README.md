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
| **Student** (Rahul Sharma) | Ask for help in 3 short steps, follow your progress, tell the team if the support is helping |
| **Coordinator** (Ananya Mehta) | Drag cases across a board, choose who helps, send the plan, book check-ins, close cases |
| **Department staff** | See only your own tasks and tick them off |

Switch views at any time from the menu in the top right.

## What moves

- Drag-and-drop case board with sensible rules (a case can't close until the work is done, the check-in is held and the student has given feedback)
- Animated progress ring and counters
- Live notification bell for every role
- "Simulate request" drops a new case onto the board
- Confetti when a case closes
- Open two tabs (say, student and coordinator) and changes show up in both

## Demo flow (2 minutes)

1. **Student**: click *Ask for help*, then *Fill with an example*, and send it
2. **Coordinator**: open the new card, pick departments, then *Send plan to the team*
3. **Staff** (for example Dr. Arjun): tick off a task
4. **Coordinator**: book a check-in and mark it done
5. **Student**: answer *Is the support helping?*
6. **Coordinator**: drag the case to *Closed* 🎉

*Reset demo* in the top-right menu brings back the starting data.

## Build

```bash
npm run build          # dist/
npm run build:single   # dist-single/index.html (one file, works offline)
```

Built with React, TypeScript, Tailwind CSS and Lucide icons.
