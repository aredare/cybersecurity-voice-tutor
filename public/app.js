// Wires the page to the quiz engine. The rules live in quiz.js, which the
// tests cover. This file only renders and handles clicks.
import { lessons, questions } from './content.js';
import { buildSession, checkAnswer, feedbackLine, missedTopics, recordAnswer } from './quiz.js';

const STORAGE_KEY = 'cyber-voice-tutor.missed';
const $ = (id) => document.getElementById(id);

const state = {
  voice: false,
  missed: loadMissed(),
  session: [],
  index: 0,
  score: 0,
  checked: false,
};

// ---- Missed list, kept in this browser ----

function loadMissed() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveMissed() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.missed));
}

// ---- Voice out: ElevenLabs through the server, when the server has a key ----

let speechTurn = 0;
let audio;

async function say(text) {
  if (!state.voice) return;
  const turn = ++speechTurn;
  stopSpeaking();
  try {
    const res = await fetch('/api/speak', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const url = URL.createObjectURL(await res.blob());
    // A newer line was asked for while this one loaded, so drop this one.
    if (turn !== speechTurn) return URL.revokeObjectURL(url);
    audio = new Audio(url);
    audio.addEventListener('ended', () => URL.revokeObjectURL(url), { once: true });
    await audio.play();
  } catch {
    $('hint').textContent = 'The voice did not load this time. The text still works.';
  }
}

function stopSpeaking() {
  audio?.pause();
  audio = undefined;
}

// ---- Voice in: the browser's own speech recognition, where it exists ----

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

function listen() {
  stopSpeaking();
  const recognition = new Recognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  $('mic').disabled = true;
  $('hint').textContent = 'Listening…';
  recognition.addEventListener('result', (event) => {
    $('answer').value = event.results[0][0].transcript;
    $('hint').textContent = 'Check what was heard, then press Check answer.';
    $('check').focus();
  });
  recognition.addEventListener('error', () => {
    $('hint').textContent = 'Speech input did not work. You can type your answer instead.';
  });
  recognition.addEventListener('end', () => {
    $('mic').disabled = false;
    if ($('hint').textContent === 'Listening…') $('hint').textContent = '';
  });
  recognition.start();
}

// ---- Views ----

function show(view) {
  for (const id of ['view-home', 'view-question', 'view-summary']) $(id).hidden = id !== view;
}

function renderChips(listId, emptyId) {
  const topics = missedTopics(questions, state.missed);
  const list = $(listId);
  list.replaceChildren(...topics.map((topic) => {
    const item = document.createElement('li');
    item.textContent = topic;
    return item;
  }));
  $(emptyId).hidden = topics.length > 0;
  return topics.length;
}

function showHome() {
  stopSpeaking();
  const count = renderChips('review-list', 'review-empty');
  $('clear-missed').hidden = count === 0;
  show('view-home');
}

function startSession(lessonId) {
  state.session = buildSession(questions, state.missed, lessonId);
  state.index = 0;
  state.score = 0;
  showQuestion();
}

function showQuestion() {
  const question = state.session[state.index];
  state.checked = false;
  $('progress').textContent = `Question ${state.index + 1} of ${state.session.length} · ${question.topic}`;
  $('prompt').textContent = question.prompt;
  $('answer').value = '';
  $('answer').disabled = false;
  $('hint').textContent = '';
  $('check').hidden = false;
  $('mic').hidden = !Recognition;
  $('repeat').hidden = !state.voice;
  $('feedback').hidden = true;
  show('view-question');
  $('answer').focus();
  say(question.prompt);
}

function checkCurrent() {
  if (state.checked) return;
  const question = state.session[state.index];
  const answer = $('answer').value;
  if (!answer.trim()) {
    $('hint').textContent = 'Type or say an answer first. "I don\'t know" is a fine answer.';
    return;
  }
  const result = checkAnswer(question, answer);
  state.checked = true;
  state.missed = recordAnswer(state.missed, question.id, result.correct);
  saveMissed();
  if (result.correct) state.score += 1;

  $('answer').disabled = true;
  $('hint').textContent = '';
  $('check').hidden = true;
  $('mic').hidden = true;
  $('verdict').textContent = result.correct ? 'Correct' : 'Not quite';
  $('verdict').className = `verdict ${result.correct ? 'right' : 'wrong'}`;
  $('missing').textContent = result.correct ? '' : `Your answer didn't mention: ${result.missing.join('; ')}.`;
  $('missing').hidden = result.correct;
  $('model-answer').textContent = question.modelAnswer;
  $('explanation').textContent = question.explanation;
  $('next').textContent = state.index + 1 < state.session.length ? 'Next question' : 'See results';
  $('feedback').hidden = false;
  $('next').focus();
  say(feedbackLine(question, result.correct));
}

function next() {
  state.index += 1;
  if (state.index < state.session.length) return showQuestion();
  stopSpeaking();
  $('score').textContent = `You got ${state.score} of ${state.session.length} right.`;
  renderChips('summary-review', 'summary-empty');
  show('view-summary');
}

function renderLessons() {
  $('lessons').replaceChildren(...lessons.map((lesson) => {
    const article = document.createElement('article');
    article.className = 'lesson card';
    const title = document.createElement('h3');
    title.textContent = lesson.title;
    const summary = document.createElement('p');
    summary.className = 'muted';
    summary.textContent = lesson.summary;
    article.append(title, summary);

    for (const section of lesson.sections) {
      const heading = document.createElement('h4');
      heading.textContent = section.heading;
      article.append(heading, ...section.body.map((text) => {
        const paragraph = document.createElement('p');
        paragraph.textContent = text;
        return paragraph;
      }));
    }

    const quiz = document.createElement('button');
    quiz.textContent = `Quiz me on ${lesson.title.toLowerCase()}`;
    quiz.addEventListener('click', () => {
      startSession(lesson.id);
      document.querySelector('.tutor').scrollIntoView({ behavior: 'smooth' });
    });
    article.append(quiz);
    return article;
  }));
}

// ---- Start-up ----

async function loadConfig() {
  try {
    state.voice = (await (await fetch('/api/config')).json()).voice === true;
  } catch {
    state.voice = false;
  }
  $('voice-status').textContent = state.voice ? 'Voice: on' : 'Voice: off (text only)';
  $('voice-status').classList.toggle('on', state.voice);
}

$('start-all').addEventListener('click', () => startSession());
$('again').addEventListener('click', () => startSession());
$('home').addEventListener('click', showHome);
$('end').addEventListener('click', showHome);
$('clear-missed').addEventListener('click', () => {
  state.missed = [];
  saveMissed();
  showHome();
});
$('check').addEventListener('click', checkCurrent);
$('next').addEventListener('click', next);
$('repeat').addEventListener('click', () => say(state.session[state.index].prompt));
$('mic').addEventListener('click', listen);
$('answer').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    checkCurrent();
  }
});

$('mic-status').hidden = !Recognition;
renderLessons();
showHome();
loadConfig();
