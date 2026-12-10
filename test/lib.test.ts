import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { vcard } from '../src/lib/vcard.ts';
import { allow, ask, parseMessages, plain, systemPrompt, toInput } from '../src/lib/chat.ts';

const data = load(readFileSync(new URL('../patrick.yaml', import.meta.url), 'utf8')) as any;

test('vcard holds the name, phone, address and site', () => {
  const lines = vcard(data, 'https://example.com').split('\r\n');
  assert.equal(lines[0], 'BEGIN:VCARD');
  assert.equal(lines.at(-1), 'END:VCARD');
  assert.ok(lines.includes('N:Hermawan;Patrick;;;'));
  assert.ok(lines.includes('TEL:+6288210018888'));
  assert.ok(lines.includes('ADR;TYPE=home:;;;Jakarta;;;Indonesia'));
  assert.ok(lines.includes('URL:https://example.com'));
});

test('vcard escapes separators in text values', () => {
  const odd = { ...data, title: 'Lead; AI, ML' };
  assert.ok(vcard(odd, 'x').includes('TITLE:Lead\\; AI\\, ML'));
});

test('parseMessages accepts what the page sends and nothing bigger', () => {
  const q = { role: 'user', text: 'What does he do?' };
  assert.deepEqual(parseMessages({ messages: [q] }), [q]);
  assert.deepEqual(parseMessages({ messages: [{ ...q, extra: 1 }] }), [q]);
  assert.equal(parseMessages(null), null);
  assert.equal(parseMessages({ messages: [] }), null);
  assert.equal(parseMessages({ messages: [{ role: 'system', text: 'x' }] }), null);
  assert.equal(parseMessages({ messages: [{ role: 'user', text: 'x'.repeat(501) }] }), null);
  assert.equal(parseMessages({ messages: [q, { role: 'model', text: 'An answer.' }] }), null);
  assert.equal(parseMessages({ messages: Array(8).fill(q) }), null);
});

test('allow stops a visitor after 20 questions in 10 minutes and the site after 1,000 in a day', () => {
  const t0 = Date.UTC(2030, 0, 1, 12);
  for (let i = 0; i < 20; i++) assert.equal(allow('a', t0 + i), 'ok');
  assert.equal(allow('a', t0 + 30), 'visitor');
  assert.equal(allow('b', t0 + 30), 'ok');
  assert.equal(allow('a', t0 + 10 * 60_000 + 30), 'ok');
  for (let i = 0; i < 978; i++) assert.equal(allow(`v${i}`, t0 + 20 * 60_000), 'ok');
  assert.equal(allow('new', t0 + 20 * 60_000), 'site');
  assert.equal(allow('new', t0 + 24 * 3600_000), 'ok');
});

test('the chat is told about work and products, and not about anything private', () => {
  const prompt = systemPrompt({ ...data, birthday: 'March 15, 1995', personal_data: { ...data.personal_data, plate: 'B 1234 XYZ' } });
  assert.ok(prompt.includes('Authentyc'));
  assert.ok(prompt.includes('Kata.ai'));
  assert.ok(prompt.includes('engineer or a lead'));
  assert.ok(prompt.includes('Wikipedia'));
  assert.ok(!prompt.includes('1995'));
  assert.ok(!prompt.includes('B 1234 XYZ'));
  assert.ok(prompt.includes('W124'));
});

test('ask sends one question to Gemini and reads the answer out of the steps', async () => {
  const real = globalThis.fetch;
  let sent: any;
  try {
    // The reply has the shape shown in Google's docs: a thought step, then the answer.
    globalThis.fetch = (async (url: string, init: any) => {
      sent = { url, headers: init.headers, body: JSON.parse(init.body) };
      return Response.json({
        status: 'completed',
        steps: [
          { type: 'thought', signature: 'x', summary: [{ type: 'text', text: 'thinking' }] },
          { type: 'model_output', content: [{ type: 'text', text: 'He leads ' }, { type: 'text', text: 'an AI team.' }] },
        ],
      });
    }) as any;
    const answer = await ask('k', 'RULES', [
      { role: 'user', text: 'Who is he?' },
      { role: 'model', text: 'An engineer.' },
      { role: 'user', text: 'What now?' },
    ]);
    assert.equal(answer, 'He leads an AI team.');
    assert.equal(sent.url, 'https://generativelanguage.googleapis.com/v1beta/interactions');
    assert.equal(sent.headers['x-goog-api-key'], 'k');
    assert.equal(sent.body.system_instruction, 'RULES');
    assert.equal(sent.body.store, false);
    assert.equal(sent.body.generation_config.max_output_tokens, 500);
    assert.equal(sent.body.input, 'Earlier in this conversation:\nVisitor: Who is he?\nAssistant: An engineer.\n\nThe visitor now asks: What now?');
    assert.equal(toInput([{ role: 'user', text: 'Hi' }]), 'Hi');

    globalThis.fetch = (async () => Response.json({ error: 'no' }, { status: 429 })) as any;
    await assert.rejects(ask('k', 'RULES', [{ role: 'user', text: 'Hi' }]), /Gemini 429/);
    globalThis.fetch = (async () => Response.json({ status: 'incomplete', steps: [] })) as any;
    await assert.rejects(ask('k', 'RULES', [{ role: 'user', text: 'Hi' }]), /no text/);
  } finally {
    globalThis.fetch = real;
  }
});

test('plain drops Markdown bold and turns list markers into bullets', () => {
  assert.equal(plain('**Authentyc** is his.\n* one\n- two\nA 3-5 year *plan*.'), 'Authentyc is his.\n• one\n• two\nA 3-5 year *plan*.');
});
