type Phase =
  | 'home'
  | 'welcome'
  | 'topics'
  | 'questions'
  | 'transcribing'
  | 'transcript-review'
  | 'results'
  | 'generating'
  | 'answer'
  | 'feedback'
  | 'no-answer'
  | 'failed'
  | 'done';

let phase: Phase = 'home';
let mode: 'topic' | 'question' = 'topic';
let hasCategory = false;
let hasQuestion = false;
let hasAudio = false;
let hasImage = false;
let transcriptReviewed = false;
let answerReady = false;
let hasRating = false;
let outputAudio = false;

/** @fair */
export const start = () => {
  if (phase !== 'home') return;
  phase = 'welcome';
};

/** @fair */
export const chooseTopicMode = () => {
  if (phase !== 'welcome') return;
  mode = 'topic';
  phase = 'topics';
};

/** @fair */
export const chooseQuestionMode = () => {
  if (phase !== 'welcome') return;
  mode = 'question';
};

/** @fair */
export const chooseCategory = (selected: boolean) => {
  if (phase !== 'topics' || !selected) return;
  hasCategory = true;
  phase = 'questions';
};

/** @fair */
export const chooseTopicQuestion = (selected: boolean) => {
  if (phase !== 'questions' || !hasCategory || !selected) return;
  hasQuestion = true;
  phase = 'generating';
};

/** @fair */
export const attachAudio = () => {
  if (phase !== 'home' && phase !== 'welcome') return;
  hasAudio = true;
};

/** @fair */
export const attachImage = () => {
  if (phase !== 'home' && phase !== 'welcome') return;
  hasImage = true;
};

/** @fair */
export const clearMedia = () => {
  if (phase !== 'home' && phase !== 'welcome') return;
  hasAudio = false;
  hasImage = false;
};

/** @fair */
export const beginTranscription = () => {
  if (phase !== 'welcome' || !hasAudio) return;
  mode = 'question';
  phase = 'transcribing';
};

/** @fair */
export const finishTranscription = (recognized: boolean) => {
  if (phase !== 'transcribing' || !recognized) return;
  hasAudio = false;
  transcriptReviewed = false;
  phase = 'transcript-review';
};

/** @fair */
export const failTranscription = () => {
  if (phase !== 'transcribing') return;
  hasAudio = false;
  phase = 'failed';
};

/** @fair */
export const confirmTranscript = () => {
  if (phase !== 'transcript-review') return;
  transcriptReviewed = true;
  hasQuestion = true;
  phase = 'welcome';
};

/** @fair */
export const submitQuestion = (hasMatch: boolean) => {
  if (phase !== 'welcome' || mode !== 'question' || transcriptReviewed === false && hasAudio) return;
  hasQuestion = true;
  phase = hasMatch ? 'results' : 'no-answer';
};

/** @fair */
export const chooseResult = (selected: boolean) => {
  if (phase !== 'results' || !selected) return;
  phase = 'generating';
};

/** @fair */
export const generateAnswer = (succeeded: boolean) => {
  if (phase !== 'generating') return;
  answerReady = succeeded;
  phase = succeeded ? 'answer' : 'failed';
};

/** @fair */
export const rateAnswer = (rated: boolean) => {
  if (phase !== 'answer' || !answerReady || !rated) return;
  hasRating = true;
  outputAudio = false;
  phase = 'feedback';
};

export const speakAnswer = () => {
  if (phase !== 'answer' || !answerReady) return;
  outputAudio = true;
};

export const stopSpeech = () => {
  if (phase !== 'answer' || !outputAudio) return;
  outputAudio = false;
};

/** @fair */
export const closeChat = () => {
  if (phase === 'home' || phase === 'done') return;
  phase = 'done';
  hasCategory = false;
  hasQuestion = false;
  hasAudio = false;
  hasImage = false;
  transcriptReviewed = false;
  answerReady = false;
  hasRating = false;
  outputAudio = false;
};

export const validState = () => {
  if (phase === 'questions' && !hasCategory) return false;
  if (phase === 'transcribing' && !hasAudio) return false;
  if (phase === 'transcript-review' && (hasAudio || transcriptReviewed)) return false;
  if (phase === 'results' && (mode !== 'question' || !hasQuestion)) return false;
  if (phase === 'no-answer' && (mode !== 'question' || !hasQuestion)) return false;
  if (phase === 'generating' && !hasQuestion) return false;
  if (phase === 'answer' && (!hasQuestion || !answerReady)) return false;
  if (phase === 'feedback' && (!hasQuestion || !answerReady || !hasRating)) return false;
  if (outputAudio && (phase !== 'answer' || !answerReady)) return false;
  if (phase === 'done' && (hasCategory || hasQuestion || hasAudio || hasImage || transcriptReviewed || answerReady || hasRating || outputAudio)) return false;
  return true;
};

/** @terminating */
export const isDone = () => phase === 'done';

/** @eventually */
export const eventuallyDone = () => phase === 'done';
