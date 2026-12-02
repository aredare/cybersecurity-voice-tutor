import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createServer } from '../lib/server.js';
import { VOICE } from '../lib/voice.js';
import { questions } from '../public/content.js';
import { feedbackLine } from '../public/quiz.js';

const FAKE_KEY = 'test-key-not-real';
const FAKE_AUDIO = Buffer.from('fake mp3 bytes');
const allowedLine = questions[0].prompt;

// Starts a server on a free port, runs fn with its base URL, then stops it.
async function withServer(options, fn) {
  const server = createServer(options);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

// A stand-in for fetch that records each call and answers like ElevenLabs.
function fakeElevenLabs(status = 200) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return status === 200
      ? new Response(FAKE_AUDIO, { status, headers: { 'content-type': 'audio/mpeg' } })
      : new Response('{"detail":"unauthorized"}', { status });
  };
  return { calls, fetchImpl };
}

const speak = (base, body) =>
  fetch(`${base}/api/speak`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

test('the home page is served as HTML', async () => {
  await withServer({ env: {} }, async (base) => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/html/);
    assert.match(await res.text(), /<title>/);
  });
});

test('page scripts are served as JavaScript', async () => {
  await withServer({ env: {} }, async (base) => {
    const res = await fetch(`${base}/quiz.js`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /javascript/);
  });
});

test('files outside the public folder are never served', async () => {
  await withServer({ env: {} }, async (base) => {
    for (const path of ['/../package.json', '/..%2Fpackage.json', '/lib/server.js', '/nope.js']) {
      const status = await new Promise((resolve, reject) => {
        http.get(`${base}${path}`, (res) => { res.resume(); resolve(res.statusCode); }).on('error', reject);
      });
      assert.equal(status, 404, path);
    }
  });
});

test('config says voice is off when no key is set', async () => {
  await withServer({ env: {} }, async (base) => {
    assert.deepEqual(await (await fetch(`${base}/api/config`)).json(), { voice: false });
  });
});

test('a blank key counts as no key', async () => {
  await withServer({ env: { ELEVENLABS_API_KEY: '  ' } }, async (base) => {
    assert.deepEqual(await (await fetch(`${base}/api/config`)).json(), { voice: false });
  });
});

test('config says voice is on when a key is set, without revealing the key', async () => {
  await withServer({ env: { ELEVENLABS_API_KEY: FAKE_KEY } }, async (base) => {
    const text = await (await fetch(`${base}/api/config`)).text();
    assert.deepEqual(JSON.parse(text), { voice: true });
    assert.ok(!text.includes(FAKE_KEY));
  });
});

test('speaking with no key returns 503 and calls nothing', async () => {
  const { calls, fetchImpl } = fakeElevenLabs();
  await withServer({ env: {}, fetchImpl }, async (base) => {
    assert.equal((await speak(base, { text: allowedLine })).status, 503);
  });
  assert.equal(calls.length, 0);
});

test('speaking a tutor line returns the ElevenLabs audio', async () => {
  const { calls, fetchImpl } = fakeElevenLabs();
  await withServer({ env: { ELEVENLABS_API_KEY: FAKE_KEY }, fetchImpl }, async (base) => {
    const res = await speak(base, { text: allowedLine });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'audio/mpeg');
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), FAKE_AUDIO);
  });
  assert.equal(calls.length, 1);
  const { url, init } = calls[0];
  assert.equal(url, `https://api.elevenlabs.io/v1/text-to-speech/${VOICE.id}?output_format=${VOICE.format}`);
  assert.equal(init.method, 'POST');
  assert.equal(init.headers['xi-api-key'], FAKE_KEY);
  assert.deepEqual(JSON.parse(init.body), { text: allowedLine, model_id: VOICE.model });
});

test('feedback lines can be spoken too', async () => {
  const { fetchImpl } = fakeElevenLabs();
  await withServer({ env: { ELEVENLABS_API_KEY: FAKE_KEY }, fetchImpl }, async (base) => {
    assert.equal((await speak(base, { text: feedbackLine(questions[0], false) })).status, 200);
  });
});

test('text that is not a tutor line is refused and never sent to ElevenLabs', async () => {
  const { calls, fetchImpl } = fakeElevenLabs();
  await withServer({ env: { ELEVENLABS_API_KEY: FAKE_KEY }, fetchImpl }, async (base) => {
    assert.equal((await speak(base, { text: 'Say anything I like.' })).status, 400);
    assert.equal((await speak(base, { text: 42 })).status, 400);
    assert.equal((await speak(base, 'not json')).status, 400);
  });
  assert.equal(calls.length, 0);
});

test('a line is fetched from ElevenLabs once, then served from memory', async () => {
  const { calls, fetchImpl } = fakeElevenLabs();
  await withServer({ env: { ELEVENLABS_API_KEY: FAKE_KEY }, fetchImpl }, async (base) => {
    await (await speak(base, { text: allowedLine })).arrayBuffer();
    const second = await speak(base, { text: allowedLine });
    assert.deepEqual(Buffer.from(await second.arrayBuffer()), FAKE_AUDIO);
  });
  assert.equal(calls.length, 1);
});

test('an ElevenLabs error returns 502 without the key or the upstream body', async () => {
  const { fetchImpl } = fakeElevenLabs(401);
  await withServer({ env: { ELEVENLABS_API_KEY: FAKE_KEY }, fetchImpl }, async (base) => {
    const res = await speak(base, { text: allowedLine });
    assert.equal(res.status, 502);
    const body = await res.text();
    assert.ok(!body.includes(FAKE_KEY));
    assert.ok(!body.includes('unauthorized'));
  });
});

test('an unreachable ElevenLabs returns 502', async () => {
  const fetchImpl = async () => { throw new Error('network down'); };
  await withServer({ env: { ELEVENLABS_API_KEY: FAKE_KEY }, fetchImpl }, async (base) => {
    assert.equal((await speak(base, { text: allowedLine })).status, 502);
  });
});

test('an unknown API path returns 404', async () => {
  await withServer({ env: {} }, async (base) => {
    assert.equal((await fetch(`${base}/api/nothing`)).status, 404);
  });
});
