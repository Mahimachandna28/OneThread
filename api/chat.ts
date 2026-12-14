// Vercel serverless function for Saathi. The key is read from the project's
// ANTHROPIC_API_KEY environment variable; without it the chat uses its built-in answers.
import { saathiRoute } from '../server/chat.js';

export const config = { maxDuration: 60 };

export default saathiRoute;
