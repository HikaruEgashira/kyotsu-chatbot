import { describe, expect, test } from 'bun:test';
import { beginFeedback, initialState, isValid, transition, withAnswer } from '../src/workflow';

describe('chat workflow', () => {
  test('media can accompany a question and speech requires a generated answer', () => {
    let state = transition(initialState(), { type: 'attach-media', media: 'image' });
    state = transition(state, { type: 'start' });
    expect(state.inputMedia).toBe('image');
    state = transition(state, { type: 'submit-query', query: 'Describe this image', hasMatches: true });
    state = transition(state, { type: 'choose-result', question: 'Photo FAQ' });
    state = withAnswer(state, 'The image shows a red square.', true);
    expect(state.answerImage).toBe(true);
    expect(transition(state, { type: 'speak-answer' }).outputMode).toBe('audio');
    expect(transition(state, { type: 'stop-speech' }).outputMode).toBe('text');
    state = transition(state, { type: 'end' });
    expect(state.inputMedia).toBe('none');
    expect(state.answerImage).toBe(false);
  });

  test('audio questions are transcribed before FAQ matching', () => {
    let state = transition(initialState(), { type: 'attach-media', media: 'image' });
    state = transition(state, { type: 'attach-media', media: 'audio' });
    expect(state.inputMedia).toBe('both');
    state = transition(state, { type: 'start' });
    state = transition(state, { type: 'begin-transcription' });
    expect(state.phase).toBe('transcribing');
    expect(transition(state, { type: 'submit-query', query: 'ignored until transcript is reviewed', hasMatches: true })).toEqual(state);
    state = transition(state, { type: 'finish-transcription', query: '窓口の土曜日の開館時間は' });
    expect(state.phase).toBe('welcome');
    expect(state.mode).toBe('question');
    expect(isValid(state)).toBe(true);
  });

  test('scenario path requires a category and question before rating', () => {
    const start = transition(initialState(), { type: 'start' });
    const topics = transition(start, { type: 'choose-mode', mode: 'scenario' });
    expect(topics.phase).toBe('welcome');
    expect(transition(topics, { type: 'choose-question', question: 'Q' })).toEqual(topics);
    const scenario = transition(topics, { type: 'show-topics' });
    const questions = transition(scenario, { type: 'choose-category', category: 'Guide' });
    const answer = transition(questions, { type: 'choose-question', question: 'How to use this app?' });
    expect(transition(answer, { type: 'rate', rating: 'helpful' })).toEqual(answer);
    const answered = withAnswer(answer, 'Add your own FAQ first.');
    expect(isValid(transition(answered, { type: 'rate', rating: 'helpful' }))).toBe(true);
  });

  test('question path distinguishes matches from no answer', () => {
    const welcome = transition(initialState(), { type: 'start' });
    const results = transition(welcome, { type: 'submit-query', query: 'how to use', hasMatches: true });
    expect(results.phase).toBe('results');
    expect(transition(results, { type: 'choose-result', question: 'How to use this app?' }).phase).toBe('answer');
    expect(transition(welcome, { type: 'submit-query', query: 'unmatched', hasMatches: false }).phase).toBe('no-answer');
  });

  test('a no-answer result can restart the question search', () => {
    let state = transition(initialState(), { type: 'start' });
    state = transition(state, { type: 'choose-mode', mode: 'question' });
    state = transition(state, { type: 'submit-query', query: 'unmatched', hasMatches: false });
    state = transition(state, { type: 'restart' });
    state = transition(state, { type: 'choose-mode', mode: 'question' });
    expect(state.phase).toBe('welcome');
    expect(state.mode).toBe('question');
    expect(isValid(state)).toBe(true);
  });

  test('feedback and restart follow an answered question', () => {
    let state = transition(initialState(), { type: 'start' });
    state = transition(state, { type: 'submit-query', query: 'hello', hasMatches: true });
    state = transition(state, { type: 'choose-result', question: 'How to use this app?' });
    state = withAnswer(state, 'Create a local FAQ.');
    state = transition(state, { type: 'rate', rating: 'not-helpful' });
    state = beginFeedback(state);
    expect(isValid(state)).toBe(true);
    state = transition(state, { type: 'end' });
    expect(state.phase).toBe('ended');
    expect(state.question).toBeNull();
    expect(state.answer).toBeNull();
    expect(transition(state, { type: 'restart' }).phase).toBe('welcome');
  });
});
