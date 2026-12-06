export type Phase =
  | 'home'
  | 'welcome'
  | 'transcribing'
  | 'topics'
  | 'questions'
  | 'results'
  | 'answer'
  | 'rating'
  | 'feedback'
  | 'no-answer'
  | 'ended';

export type Mode = 'scenario' | 'question';
export type Rating = 'helpful' | 'not-helpful';
export type InputMedia = 'none' | 'image' | 'audio' | 'both';

export type ChatState = {
  phase: Phase;
  mode: Mode;
  category: string | null;
  question: string | null;
  answer: string | null;
  rating: Rating | null;
  inputMedia: InputMedia;
  answerImage: boolean;
  outputMode: 'text' | 'audio';
};

export const initialState = (): ChatState => ({
  phase: 'home',
  mode: 'scenario',
  category: null,
  question: null,
  answer: null,
  rating: null,
  inputMedia: 'none',
  answerImage: false,
  outputMode: 'text',
});

export type Event =
  | { type: 'start' }
  | { type: 'choose-mode'; mode: Mode }
  | { type: 'show-topics' }
  | { type: 'choose-category'; category: string }
  | { type: 'choose-question'; question: string }
  | { type: 'submit-query'; query: string; hasMatches: boolean }
  | { type: 'begin-transcription' }
  | { type: 'finish-transcription'; query: string }
  | { type: 'fail-transcription' }
  | { type: 'choose-result'; question: string }
  | { type: 'attach-media'; media: Exclude<InputMedia, 'none'> }
  | { type: 'clear-media' }
  | { type: 'speak-answer' }
  | { type: 'stop-speech' }
  | { type: 'rate'; rating: Rating }
  | { type: 'restart' }
  | { type: 'end' };

export function transition(state: ChatState, event: Event): ChatState {
  switch (event.type) {
    case 'start':
      if (state.phase !== 'home' && state.phase !== 'ended') return state;
      return { ...initialState(), phase: 'welcome', inputMedia: state.inputMedia };
    case 'choose-mode':
      if (state.phase !== 'welcome') return state;
      return { ...state, mode: event.mode };
    case 'show-topics':
      if (state.phase !== 'welcome' || state.mode !== 'scenario') return state;
      return { ...state, phase: 'topics' };
    case 'attach-media':
      if (state.phase !== 'home' && state.phase !== 'welcome') return state;
      return {
        ...state,
        inputMedia: state.inputMedia !== 'none' && state.inputMedia !== event.media ? 'both' : event.media,
      };
    case 'clear-media':
      if (!['home', 'welcome'].includes(state.phase)) return state;
      return { ...state, inputMedia: 'none' };
    case 'begin-transcription':
      if (state.phase !== 'welcome' || !['audio', 'both'].includes(state.inputMedia)) return state;
      return { ...state, phase: 'transcribing', mode: 'question' };
    case 'finish-transcription':
      if (state.phase !== 'transcribing' || !event.query.trim()) return state;
      return { ...state, phase: 'welcome', mode: 'question', question: event.query.trim() };
    case 'fail-transcription':
      if (state.phase !== 'transcribing') return state;
      return { ...state, phase: 'welcome', mode: 'question' };
    case 'choose-category':
      if (state.phase !== 'topics' || !event.category.trim()) return state;
      return { ...state, phase: 'questions', category: event.category.trim() };
    case 'choose-question':
      if (state.phase !== 'questions' || !event.question.trim()) return state;
      return { ...state, phase: 'answer', question: event.question.trim(), answer: null };
    case 'submit-query':
      if (state.phase !== 'welcome' || !event.query.trim()) return state;
      return {
        ...state,
        mode: 'question',
        phase: event.hasMatches ? 'results' : 'no-answer',
        category: null,
        question: event.query.trim(),
        answer: null,
      };
    case 'choose-result':
      if (state.phase !== 'results' || !event.question.trim()) return state;
      return { ...state, phase: 'answer', question: event.question.trim(), answer: null };
    case 'speak-answer':
      if (state.phase !== 'answer' || !state.answer) return state;
      return { ...state, outputMode: 'audio' };
    case 'stop-speech':
      if (state.phase !== 'answer' || state.outputMode !== 'audio') return state;
      return { ...state, outputMode: 'text' };
    case 'rate':
      if (state.phase !== 'answer' || !state.answer) return state;
      return { ...state, phase: 'rating', rating: event.rating, outputMode: 'text' };
    case 'restart':
      if (!['answer', 'rating', 'feedback', 'no-answer', 'ended'].includes(state.phase)) return state;
      return { ...initialState(), phase: 'welcome' };
    case 'end':
      if (state.phase === 'home') return state;
      return { ...initialState(), phase: 'ended' };
  }
}

export function withAnswer(state: ChatState, answer: string, hasImage = false): ChatState {
  if (state.phase !== 'answer' || !answer.trim()) return state;
  return { ...state, answer: answer.trim(), answerImage: hasImage };
}

export function beginFeedback(state: ChatState): ChatState {
  if (state.phase !== 'rating' || !state.rating) return state;
  return { ...state, phase: 'feedback' };
}

export function isValid(state: ChatState): boolean {
  if (state.phase === 'transcribing' && !['audio', 'both'].includes(state.inputMedia)) return false;
  if (state.phase === 'questions' && !state.category) return false;
  if (state.phase === 'answer' && !state.question) return false;
  if (state.phase === 'rating' && (!state.question || !state.answer)) return false;
  if (state.phase === 'feedback' && !state.rating) return false;
  if (state.outputMode === 'audio' && (state.phase !== 'answer' || !state.answer)) return false;
  if (state.answerImage && !['answer', 'rating', 'feedback'].includes(state.phase)) return false;
  if (state.phase === 'results' && (!state.question || state.mode !== 'question')) return false;
  if (state.phase === 'no-answer' && (!state.question || state.mode !== 'question')) return false;
  return true;
}
