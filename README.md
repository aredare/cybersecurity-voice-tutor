# Cybersecurity Voice Tutor

> Status: first milestone built. Two lessons, a quiz loop that checks answers
> against written rubrics, a list of missed topics, and an optional ElevenLabs
> voice. More topics and a hosted copy are still planned.

An interactive cybersecurity study guide with a voice AI tutor. You read a
topic, then talk it through with the tutor, which asks questions and explains
what you got wrong.

## Who it's for

People studying for an entry-level cybersecurity certification, such as
CompTIA Security+, who learn better by explaining out loud than by rereading
notes.

## What it does today

1. **Study guide.** Two short lessons: cryptography basics, and social
   engineering.
2. **Quiz loop.** The tutor asks a question. You type or say your answer. The
   tutor checks it, tells you what your answer was missing, and explains the
   right answer.
3. **Missed topics.** Each question you miss goes on a list. The next session
   starts with those questions. A question leaves the list when you answer it
   correctly.
4. **Voice.** With no key, the tutor works in text. With an ElevenLabs key, it
   reads each question and each explanation aloud. In browsers that support
   speech input, a button lets you speak your answer.

The study notes were written for this project. They are not official CompTIA
material, and this project is not affiliated with or endorsed by CompTIA.

## Run it

You need Node.js 20 or later. The app uses only Node's built-in modules, so
there is nothing to install. These commands run the same in PowerShell and
in bash.

```bash
npm start
```

Then open http://localhost:3000. To use a different port, set the `PORT`
environment variable.

To run the tests:

```bash
npm test
```

### Turn on the voice

The tutor speaks when the server has an ElevenLabs API key in the
`ELEVENLABS_API_KEY` environment variable. The key stays on the server. The
browser never sees it.

```powershell
$env:ELEVENLABS_API_KEY = "your-elevenlabs-key"
npm start
```

```bash
ELEVENLABS_API_KEY="your-elevenlabs-key" npm start
```

The page shows "Voice: on" when the key is set. Each line the tutor speaks
uses ElevenLabs credits the first time it is played. The server then keeps
the audio in memory until it restarts.

### Run it on Replit

1. In Replit, import this repository from GitHub.
2. To turn on the voice, add `ELEVENLABS_API_KEY` under **Secrets**.
3. Press **Run**. The `.replit` file runs `npm start` on port 3000.

The `.replit` file also sets up an Autoscale deployment that runs
`npm start`. Deploying needs your own Replit account.

## How answers are checked

Each question has a rubric: the ideas a right answer must contain. Each idea
lists the words that count as saying it. An answer is right when it contains
every idea.

For example, the question "You want to send Bob a message that only Bob can
read. Which key do you encrypt it with?" has two ideas:

| Idea | Words that count |
|---|---|
| Bob's key, not yours | bob, recipient, receiver, his, their |
| the public key | public |

"Bob's public key" is right. "Bob's private key" is wrong, and the tutor says
the answer didn't mention the public key.

Matching ignores case and punctuation and matches whole words only. A word
ending in `*` in a rubric matches any word that starts with it, so `hash*`
matches "hash" and "hashing".

Rubric checking is free and gives the same result every time, and the tests
cover it. It has known limits:

- It misses answers that use words the rubric does not list.
- It does not understand negation. "Not the private key, the public key"
  contains "private", so a rubric that needs "private" would accept it.
- An answer that names every option, such as "public or private", can pass.

The questions ask for short answers to keep these cases rare. Rubrics live
next to the questions in [public/content.js](public/content.js).

## Privacy

- Your missed-topic list is stored in your browser's local storage. It is
  never sent to the server.
- Voice output sends only the tutor's own questions and explanations to
  ElevenLabs. The server refuses any other text, so a hosted copy can't be
  used to voice arbitrary text with your key.
- Speech input uses your browser's built-in speech recognition. Some
  browsers, including Chrome, send the audio to the browser maker's servers
  to turn it into text.

## Project layout

| Path | What it holds |
|---|---|
| `public/content.js` | The lessons, questions, rubrics and explanations |
| `public/quiz.js` | The quiz rules: checking answers, ordering a session, tracking misses. The browser and the tests share it. |
| `public/app.js`, `index.html`, `styles.css` | The page |
| `lib/server.js` | Serves the page and the voice endpoint |
| `lib/voice.js` | The ElevenLabs text-to-speech call |
| `tests/` | Tests for the quiz rules, the content and the server |

## Still planned

- More lessons, to cover the rest of the exam topics
- A hosted copy on Replit

## Stack

Node.js with no packages, Replit for building and hosting, and ElevenLabs for
the tutor's voice.

## License

MIT. See [LICENSE](LICENSE).
