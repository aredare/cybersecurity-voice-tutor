import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lessons, questions } from '../public/content.js';
import { checkAnswer } from '../public/quiz.js';

const question = (id) => {
  const found = questions.find((q) => q.id === id);
  assert.ok(found, `no question with id ${id}`);
  return found;
};

test('lesson and question ids are unique', () => {
  const ids = [...lessons, ...questions].map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every lesson has a title, a summary and sections with text', () => {
  for (const lesson of lessons) {
    assert.ok(lesson.title && lesson.summary, lesson.id);
    assert.ok(lesson.sections.length > 0, lesson.id);
    for (const section of lesson.sections) {
      assert.ok(section.heading && section.body.length > 0, `${lesson.id}: ${section.heading}`);
    }
  }
});

test('every lesson has questions, and every question belongs to a lesson', () => {
  const lessonIds = new Set(lessons.map((l) => l.id));
  for (const q of questions) assert.ok(lessonIds.has(q.lesson), q.id);
  for (const id of lessonIds) assert.ok(questions.some((q) => q.lesson === id), id);
});

test('every question has a topic, a prompt, an explanation and a rubric', () => {
  for (const q of questions) {
    assert.ok(q.topic && q.prompt && q.explanation && q.modelAnswer, q.id);
    assert.ok(q.rubric.length > 0, q.id);
    for (const idea of q.rubric) assert.ok(idea.idea && idea.terms.length > 0, `${q.id}: ${idea.idea}`);
  }
});

test("every question's model answer passes its own rubric", () => {
  for (const q of questions) {
    assert.deepEqual(checkAnswer(q, q.modelAnswer), { correct: true, missing: [] }, q.id);
  }
});

const rightAnswers = [
  ['asym-encrypt-for-bob', "the recipient's public key"],
  ['asym-encrypt-for-bob', 'his public key'],
  ['sym-key-sharing', 'exchanging the key securely'],
  ['sym-key-sharing', 'getting the key to the other person safely'],
  ['sig-keys', 'her private key to sign it and her public key to check it'],
  ['tailgating', 'piggybacking'],
  ['tailgating', 'tail gating'],
  ['spear-phishing', 'spear phishing'],
];

for (const [id, answer] of rightAnswers) {
  test(`"${answer}" is accepted for ${id}`, () => {
    assert.equal(checkAnswer(question(id), answer).correct, true);
  });
}

const wrongAnswers = [
  ['asym-encrypt-for-bob', 'my private key'],
  ['asym-encrypt-for-bob', "Bob's private key"],
  ['asym-encrypt-for-bob', 'my public key'],
  ['asym-decrypt', 'his public key'],
  ['hash-passwords', 'encryption'],
  ['hash-salt', 'a pepper'],
  ['sig-keys', 'her public key'],
  ['smishing', 'vishing'],
  ['vishing', 'smishing'],
  ['tailgating', 'shoulder surfing'],
  ['shoulder-surfing', 'tailgating'],
];

for (const [id, answer] of wrongAnswers) {
  test(`"${answer}" is rejected for ${id}`, () => {
    assert.equal(checkAnswer(question(id), answer).correct, false);
  });
}
