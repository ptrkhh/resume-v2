import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { data } from '../../data.ts';
import { allow, ask, parseMessages, systemPrompt } from '../../lib/chat.ts';

// The only part of the site that runs on the server; every page is built ahead of time.
export const prerender = false;

const CONTACT = 'Please message Patrick on WhatsApp or by email.';
const reply = (answer: string, status = 200) => Response.json({ answer }, { status });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const messages = parseMessages(await request.json().catch(() => null));
  if (!messages) return reply('That question could not be read. Keep it under 500 characters.', 400);

  const limit = allow(clientAddress);
  if (limit === 'visitor') return reply(`That is a lot of questions in a short time. ${CONTACT}`, 429);
  if (limit === 'site') return reply(`The assistant has answered all it can today. ${CONTACT}`, 429);

  const key = getSecret('GEMINI_API_KEY');
  if (!key) return reply(`The assistant is not set up yet. ${CONTACT}`, 503);
  try {
    return reply(await ask(key, systemPrompt(data), messages));
  } catch (e) {
    console.error('chat:', e);
    return reply(`The assistant is not available right now. ${CONTACT}`, 502);
  }
};
