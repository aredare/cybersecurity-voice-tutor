import http from 'node:http';
import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { questions } from '../public/content.js';
import { spokenLines } from '../public/quiz.js';
import { readApiKey, synthesize } from './voice.js';

const PUBLIC_DIR = fileURLToPath(new URL('../public/', import.meta.url));
const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};
const MAX_BODY_BYTES = 10_000;

// Builds the app's HTTP server. Tests pass their own env and fetch.
export function createServer({ env = process.env, fetchImpl = fetch } = {}) {
  const apiKey = readApiKey(env);
  const allowedLines = spokenLines(questions);
  // Each line costs ElevenLabs credits once per server run, however often it is played.
  const audioCache = new Map();

  // Only the files directly inside public/ are served, by exact name.
  const files = new Map(
    readdirSync(PUBLIC_DIR)
      .filter((name) => CONTENT_TYPES[extname(name)])
      .map((name) => [`/${name}`, name]),
  );
  files.set('/', 'index.html');

  async function speak(req, res) {
    if (!apiKey) {
      return sendJson(res, 503, { error: 'Voice is off. Set ELEVENLABS_API_KEY to turn it on.' });
    }
    let text;
    try {
      text = JSON.parse(await readBody(req)).text;
    } catch {
      return sendJson(res, 400, { error: 'Send JSON such as {"text": "..."}.' });
    }
    if (typeof text !== 'string' || !allowedLines.has(text)) {
      return sendJson(res, 400, { error: 'The tutor only speaks its own questions and feedback.' });
    }

    let audio = audioCache.get(text);
    if (!audio) {
      try {
        audio = await synthesize(text, { apiKey, fetchImpl });
      } catch (err) {
        console.error(`Voice request failed: ${err.message}`);
        return sendJson(res, 502, { error: 'The voice service did not answer. Text still works.' });
      }
      audioCache.set(text, audio);
    }
    res.writeHead(200, { 'content-type': 'audio/mpeg', 'content-length': audio.length });
    res.end(audio);
  }

  return http.createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, 'http://localhost');
      if (pathname === '/api/config' && req.method === 'GET') {
        return sendJson(res, 200, { voice: Boolean(apiKey) });
      }
      if (pathname === '/api/speak' && req.method === 'POST') return await speak(req, res);

      const file = req.method === 'GET' ? files.get(pathname) : undefined;
      if (!file) return sendJson(res, 404, { error: 'Not found.' });
      const body = await readFile(join(PUBLIC_DIR, file));
      res.writeHead(200, { 'content-type': CONTENT_TYPES[extname(file)] });
      res.end(body);
    } catch (err) {
      console.error(err);
      if (!res.headersSent) sendJson(res, 500, { error: 'Something went wrong.' });
    }
  });
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error('Request body is too large.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}
