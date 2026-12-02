// The tutor's voice: one call to the ElevenLabs text-to-speech API.
// The key stays on the server. The browser never sees it.

export const VOICE = {
  // "Lily", one of the ElevenLabs default voices.
  id: 'pFZP5JQG7iQjIQuC4Bku',
  // Flash is the low-latency model, so the tutor answers without a long pause.
  model: 'eleven_flash_v2_5',
  format: 'mp3_44100_128',
};

// Returns the ElevenLabs key from the environment, or an empty string when
// voice is off.
export function readApiKey(env) {
  return (env.ELEVENLABS_API_KEY ?? '').trim();
}

// Returns MP3 audio of the text. Throws an error that names the HTTP status
// but never the key.
export async function synthesize(text, { apiKey, fetchImpl = fetch }) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${VOICE.id}?output_format=${VOICE.format}`;
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'content-type': 'application/json', accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: VOICE.model }),
  });
  if (!res.ok) throw new Error(`ElevenLabs returned HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}
