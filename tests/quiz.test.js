import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkAnswer,
  buildSession,
  recordAnswer,
  missedTopics,
  feedbackLine,
  spokenLines,
} from '../public/quiz.js';

const encryptForBob = {
  id: 'q-bob',
  lesson: 'crypto',
  topic: 'Asymmetric encryption',
  prompt: 'Which key do you use to encrypt a message that only Bob can read?',
  rubric: [
    { idea: "Bob's key, not yours", terms: ['bob', 'recipient', 'receiver'] },
    { idea: 'the public key', terms: ['public'] },
  ],
  explanation: 'Anyone can encrypt with Bob\'s public key. Only Bob\'s private key can decrypt it.',
};

const hashing = {
  id: 'q-hash',
  lesson: 'crypto',
  topic: 'Hashing',
  prompt: 'What do you call a one-way function that turns a file into a fixed-length fingerprint?',
  rubric: [{ idea: 'a hash', terms: ['hash*'] }],
  explanation: 'A hash function is one-way.',
};

const tailgating = {
  id: 'q-tail',
  lesson: 'social',
  topic: 'Tailgating',
  prompt: 'What is it called when someone follows you through a secure door without badging in?',
  rubric: [{ idea: 'tailgating or piggybacking', terms: ['tailgat*', 'piggyback*'] }],
  explanation: 'Tailgating is following someone through a door.',
};

const pretexting = {
  id: 'q-pretext',
  lesson: 'social',
  topic: 'Pretexting',
  prompt: 'An attacker calls pretending to be from IT support. What is the made-up story called?',
  rubric: [{ idea: 'a pretext', terms: ['pretext*'] }],
  explanation: 'The invented story is the pretext.',
};

const hashingAgain = { ...hashing, id: 'q-hash-2' };

const questions = [encryptForBob, hashing, tailgating, pretexting];

test('an answer with every idea in the rubric is correct', () => {
  assert.deepEqual(checkAnswer(encryptForBob, "Bob's public key"), { correct: true, missing: [] });
});

test('matching ignores case and punctuation', () => {
  assert.equal(checkAnswer(encryptForBob, 'THE RECIPIENT\'S... Public key!').correct, true);
});

test('an answer missing an idea is wrong and names the missing idea', () => {
  assert.deepEqual(checkAnswer(encryptForBob, "Bob's private key"), {
    correct: false,
    missing: ['the public key'],
  });
});

test('an empty answer is wrong and misses every idea', () => {
  assert.deepEqual(checkAnswer(encryptForBob, '   '), {
    correct: false,
    missing: ["Bob's key, not yours", 'the public key'],
  });
});

test('a term matches whole words only', () => {
  const keyQuestion = { ...hashing, rubric: [{ idea: 'a key', terms: ['key'] }] };
  assert.equal(checkAnswer(keyQuestion, 'the keyboard').correct, false);
  assert.equal(checkAnswer(keyQuestion, 'a key').correct, true);
});

test('a term ending in * matches any word that starts with it', () => {
  assert.equal(checkAnswer(hashing, 'hashing').correct, true);
  assert.equal(checkAnswer(hashing, 'a hash').correct, true);
  assert.equal(checkAnswer(hashing, 'a cache').correct, false);
});

test('a term of several words matches only those words in that order', () => {
  const mfa = { ...hashing, rubric: [{ idea: 'something you have', terms: ['something you have'] }] };
  assert.equal(checkAnswer(mfa, 'Something you HAVE, like a phone').correct, true);
  assert.equal(checkAnswer(mfa, 'you have something').correct, false);
});

test('a session with no missed questions keeps content order', () => {
  assert.deepEqual(buildSession(questions, []).map((q) => q.id), ['q-bob', 'q-hash', 'q-tail', 'q-pretext']);
});

test('a session starts with missed questions, oldest miss first', () => {
  assert.deepEqual(
    buildSession(questions, ['q-pretext', 'q-hash']).map((q) => q.id),
    ['q-pretext', 'q-hash', 'q-bob', 'q-tail'],
  );
});

test('a lesson session holds only that lesson, missed questions first', () => {
  assert.deepEqual(
    buildSession(questions, ['q-pretext', 'q-hash'], 'social').map((q) => q.id),
    ['q-pretext', 'q-tail'],
  );
});

test('a session ignores missed ids that are no longer in the content', () => {
  assert.deepEqual(
    buildSession(questions, ['gone', 'q-tail']).map((q) => q.id),
    ['q-tail', 'q-bob', 'q-hash', 'q-pretext'],
  );
});

test('a wrong answer adds the question to the missed list once', () => {
  const once = recordAnswer([], 'q-hash', false);
  assert.deepEqual(once, ['q-hash']);
  assert.deepEqual(recordAnswer(once, 'q-hash', false), ['q-hash']);
});

test('a right answer removes the question from the missed list', () => {
  assert.deepEqual(recordAnswer(['q-hash', 'q-bob'], 'q-hash', true), ['q-bob']);
});

test('recording an answer does not change the list it was given', () => {
  const missed = ['q-hash'];
  recordAnswer(missed, 'q-bob', false);
  recordAnswer(missed, 'q-hash', true);
  assert.deepEqual(missed, ['q-hash']);
});

test('missed topics are listed once each, in the order they were missed', () => {
  const all = [...questions, hashingAgain];
  assert.deepEqual(missedTopics(all, ['q-tail', 'q-hash', 'q-hash-2', 'gone']), ['Tailgating', 'Hashing']);
});

test('feedback starts with the verdict, then the explanation', () => {
  assert.equal(feedbackLine(hashing, true), 'Correct. A hash function is one-way.');
  assert.equal(feedbackLine(hashing, false), 'Not quite. A hash function is one-way.');
});

test('the tutor can say each prompt and both kinds of feedback, and nothing else', () => {
  const lines = spokenLines([hashing]);
  assert.deepEqual([...lines].sort(), [
    'Correct. A hash function is one-way.',
    'Not quite. A hash function is one-way.',
    hashing.prompt,
  ].sort());
});
