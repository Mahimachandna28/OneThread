/**
 * Saathi, OneThread's AI assistant: a small server route for the Vite dev
 * and preview servers. The browser sends the conversation plus a summary of
 * what the signed-in person is allowed to see; this route calls Claude and
 * streams the answer back as plain text. The API key never reaches the browser.
 */
import Anthropic, { CredentialsError } from '@anthropic-ai/sdk';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

const MODEL = 'claude-opus-5-5';

// Stable instructions first, so the prompt prefix can be cached.
const SYSTEM = `You are Saathi, the friendly assistant inside OneThread, a student support portal at a college in India.

OneThread in one paragraph: a student tells the support team what is going on once. A coordinator (Ananya Mehta) reads it, brings in the right people (Faculty mentor Dr. Arjun Verma, Finance officer Priya Singh, Counsellor Neha Kapoor, Student Affairs officer Meera Iyer) and shares one plan. Each department only sees its own part; counselling conversations stay private. The coordinator books check-ins, the student says whether the support is helping, and a case is only closed when the plan is done, a check-in has happened and the student has given feedback.

How to help:
- You can answer any question: about the person's case or tasks, how OneThread works, studying, money worries, wellbeing, college life, or anything general.
- Use the "What this person can see" section for questions about their own situation. Never invent facts about the case; if something isn't there, say so and suggest asking Ananya.
- Only talk about information in that section. Never reveal other students' details, and never guess what happened in counselling.
- Speak to the person by first name. Be warm, plain and short: two to five sentences, or a short list when steps help. No heavy formatting; **bold** and simple "- " bullets are fine.
- You are an AI assistant, not a counsellor, doctor or official. Don't promise outcomes (fee waivers, grades) on the college's behalf.
- If someone mentions self-harm, wanting to die, or being in danger: respond with care, tell them to call 112 now if they are in immediate danger, share Tele-MANAS 14416 (free, 24/7), and encourage them to message Ananya or Neha today.
- Everyone in this demo is fictional; play along naturally.`;

interface ChatBody {
  messages: Anthropic.MessageParam[];
  context: string;
}

function readJson(req: IncomingMessage): Promise<ChatBody> {
  // On Vercel the body arrives already parsed.
  const pre = (req as IncomingMessage & { body?: unknown }).body;
  if (pre && typeof pre === 'object') return Promise.resolve(pre as ChatBody);
  if (typeof pre === 'string') return Promise.resolve(JSON.parse(pre) as ChatBody);
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => {
      raw += c;
      if (raw.length > 200_000) reject(new Error('Request too large'));
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw) as ChatBody);
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

let client: Anthropic | null = null;
function getClient(): Anthropic | null {
  if (client) return client;
  try {
    // Reads ANTHROPIC_API_KEY (or ANTHROPIC_AUTH_TOKEN / an `ant auth login` profile).
    client = new Anthropic();
    return client;
  } catch {
    return null;
  }
}

/** Keep the last 20 turns, starting with a user turn, so requests stay small. */
function trim(messages: Anthropic.MessageParam[]) {
  const clean = messages.filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim());
  let out = clean.slice(-20);
  while (out.length && out[0].role !== 'user') out = out.slice(1);
  return out;
}

async function handleChat(req: IncomingMessage, res: ServerResponse) {
  const c = getClient();
  if (!c) {
    res.writeHead(503, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'no_key' }));
    return;
  }
  let body: ChatBody;
  try {
    body = await readJson(req);
  } catch {
    res.writeHead(400, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'bad_request' }));
    return;
  }
  const messages = trim(body.messages ?? []);
  if (!messages.length) {
    res.writeHead(400, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'empty' }));
    return;
  }

  const stream = c.beta.messages.stream({
    model: MODEL,
    max_tokens: 4000,
    // A chat assistant: keep thinking light so answers start quickly.
    output_config: { effort: 'low' },
    // If a request is declined by a safety check, retry it on a fallback model.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: [
      { type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } },
      { type: 'text', text: `What this person can see:\n${String(body.context ?? '').slice(0, 20_000)}` },
    ],
    messages,
  });

  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-cache', 'x-accel-buffering': 'no' });
  };
  req.on('close', () => {
    if (!res.writableEnded) stream.abort();
  });

  try {
    stream.on('text', (t) => {
      start();
      res.write(t);
    });
    const final = await stream.finalMessage();
    start();
    if (final.stop_reason === 'refusal') res.write('\n\nSorry, I can’t help with that one. Ananya can, though: send her a message any time.');
    else if (final.stop_reason === 'max_tokens') res.write('…');
    res.end();
  } catch (err) {
    if (res.writableEnded) return;
    const kind =
      err instanceof Anthropic.AuthenticationError || err instanceof CredentialsError
        ? 'no_key'
        : err instanceof Anthropic.RateLimitError
          ? 'busy'
          : err instanceof Anthropic.APIConnectionError
            ? 'offline'
            : 'error';
    if (!started) {
      res.writeHead(kind === 'no_key' ? 503 : 502, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: kind }));
    } else {
      res.end('\n\n(Connection to the AI was lost. Please try again.)');
    }
    if (kind === 'error') console.error('[saathi]', err);
  }
}

/** GET: status hint. POST: chat. Used by the Vite servers and by the Vercel function in api/chat.ts. */
export async function saathiRoute(req: IncomingMessage, res: ServerResponse, next?: () => void) {
  if (req.method === 'GET') {
    res.writeHead(200, { 'content-type': 'application/json' });
    // `key` is only a hint: an `ant auth login` profile also works, so the browser still tries.
    res.end(JSON.stringify({ server: true, key: !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN), model: MODEL }));
    return;
  }
  if (req.method === 'POST') return handleChat(req, res);
  if (next) return next();
  res.writeHead(405, { allow: 'GET, POST' });
  res.end();
}

function attach(server: { middlewares: { use: (path: string, fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void } }) {
  server.middlewares.use('/api/chat', (req, res, next) => void saathiRoute(req, res, next));
}

export function saathiChat(): Plugin {
  return {
    name: 'saathi-chat',
    configureServer: attach,
    configurePreviewServer: attach,
  };
}
