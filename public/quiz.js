// The quiz engine. It has no DOM and no network, so the browser and the
// tests both import it.

// Turns text into lowercase words. "Bob's" becomes "bob", and punctuation
// becomes a word break.
function words(text) {
  return String(text)
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

// True if the answer's words contain the term's words, in order and next to
// each other. A term word ending in "*" matches any word that starts with it.
function containsTerm(answerWords, term) {
  const termWords = String(term).toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (word, termWord) =>
    termWord.endsWith('*') ? word.startsWith(termWord.slice(0, -1)) : word === termWord;

  for (let start = 0; start + termWords.length <= answerWords.length; start += 1) {
    if (termWords.every((termWord, i) => matches(answerWords[start + i], termWord))) return true;
  }
  return false;
}

// Checks an answer against the question's rubric. Each rubric idea must be
// present: at least one of its terms must appear in the answer.
export function checkAnswer(question, answer) {
  const answerWords = words(answer);
  const missing = question.rubric
    .filter((idea) => !idea.terms.some((term) => containsTerm(answerWords, term)))
    .map((idea) => idea.idea);
  return { correct: missing.length === 0, missing };
}

// Orders a session: missed questions first, oldest miss first, then the rest
// in content order. With a lesson id, the session holds only that lesson.
export function buildSession(questions, missedIds, lessonId) {
  const inScope = questions.filter((q) => !lessonId || q.lesson === lessonId);
  const missed = missedIds
    .map((id) => inScope.find((q) => q.id === id))
    .filter(Boolean);
  const rest = inScope.filter((q) => !missed.includes(q));
  return [...missed, ...rest];
}

// Returns the new missed list. A wrong answer adds the question once. A right
// answer removes it.
export function recordAnswer(missedIds, questionId, correct) {
  if (correct) return missedIds.filter((id) => id !== questionId);
  return missedIds.includes(questionId) ? [...missedIds] : [...missedIds, questionId];
}

// The topics of the missed questions, once each, in the order they were missed.
export function missedTopics(questions, missedIds) {
  const topics = missedIds
    .map((id) => questions.find((q) => q.id === id))
    .filter(Boolean)
    .map((q) => q.topic);
  return [...new Set(topics)];
}

export function feedbackLine(question, correct) {
  return `${correct ? 'Correct.' : 'Not quite.'} ${question.explanation}`;
}

// Every line the tutor may say aloud. The server speaks only these lines, so
// a hosted copy can't be used to voice any other text.
export function spokenLines(questions) {
  return new Set(
    questions.flatMap((q) => [q.prompt, feedbackLine(q, true), feedbackLine(q, false)]),
  );
}
