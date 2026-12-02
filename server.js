import { createServer } from './lib/server.js';
import { readApiKey } from './lib/voice.js';

const PORT = Number(process.env.PORT) || 3000;

createServer().listen(PORT, '0.0.0.0', () => {
  console.log(`Cybersecurity Voice Tutor is running at http://localhost:${PORT}`);
  console.log(
    readApiKey(process.env)
      ? 'Voice: on. The tutor speaks through ElevenLabs.'
      : 'Voice: off. Text only. Set ELEVENLABS_API_KEY to hear the tutor.',
  );
});
