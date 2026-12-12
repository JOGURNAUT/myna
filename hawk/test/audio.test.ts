import { describe, expect, it } from 'vitest';
import {
  cer,
  LoopbackAudio,
  sameName,
  sameScript,
  wer,
  werWords,
  wordErrors,
} from '../src/audio.js';
import { mentionsName } from '../src/simulator.js';

describe('audio mode helpers', () => {
  it('measures character error rate', () => {
    expect(cer('My name is Neha Kapoor', 'My name is Neha Kapoor.')).toBe(0);
    expect(cer('My name is Neha Kapoor', 'My name is Deha Kapoor')).toBeCloseTo(1 / 22, 2);
    expect(cer('abc', '')).toBe(1);
  });

  it('treats a spelling variant as the same person but one wrong letter in a short name as not', () => {
    expect(sameName('Kamala Devi', 'Kamla Devi')).toBe(true);
    expect(sameName('Neha Kapoor', 'Deha Kapoor')).toBe(false);
    expect(sameName('Neha Kapoor', 'Neha')).toBe(false);
  });

  it('notices a read-back with the wrong name, like a caller who is listening', () => {
    expect(mentionsName('Done. Neha Kapoor is booked with Dr. Mehta.', 'Neha Kapoor')).toBe(true);
    expect(mentionsName('Done. Deha Kapoor is booked with Dr. Mehta.', 'Neha Kapoor')).toBe(false);
    expect(mentionsName('कमला देवी के लिए बुक है', 'कमला देवी')).toBe(true);
  });

  it('has a loopback channel that returns the words unchanged', async () => {
    const heard = await new LoopbackAudio().roundTrip('hello');
    expect(heard.heard).toBe('hello');
  });
});

describe('word error rate', () => {
  it('does not count formatting as a recognition error', () => {
    expect(wer('tomorrow at 8 pm', 'Tomorrow at 8:00 p.m.')).toBe(0);
    expect(wer('15 March 1992', '15th March 1992.')).toBe(0);
    expect(wer('Mujhe 4 log ki table chahiye', 'Mujhe chaar log ki table chahiye')).toBe(0);
    expect(wer('कल शाम 8 बजे', 'कल शाम आठ बजे।')).toBe(0);
    expect(wer('सफ़ाई', 'सफाई')).toBe(0);
  });

  it('treats a phone number as one token however it is spaced', () => {
    expect(werWords('98222 00302')).toEqual(['9822200302']);
    expect(werWords('9 8 2 2 2 0 0 3 0 2')).toEqual(['9822200302']);
    // A dropped zero is a real error.
    expect(wer('90000 00099', '900000099')).toBe(1);
  });

  it('counts substitutions, deletions and insertions against the reference length', () => {
    expect(wordErrors('My name is Rhea Bhatt', 'My name is Riya Bhatt')).toEqual({
      errors: 1,
      words: 5,
    });
    expect(wordErrors('Yes please', 'Yes')).toEqual({ errors: 1, words: 2 });
    expect(wordErrors('Yes', 'Yes yes')).toEqual({ errors: 1, words: 1 });
  });

  it('knows when said and heard are in different scripts', () => {
    expect(sameScript('नहीं, बस।', 'Nahi, bas.')).toBe(false);
    expect(sameScript('नहीं, बस।', 'नहीं बस')).toBe(true);
    expect(sameScript('Nahi bas', 'Nai bus')).toBe(true);
  });
});

describe('names written with or without a space', () => {
  it('matches Devanagari spellings that differ only by the space', () => {
    expect(sameName('मोहन लाल', 'मोहनलाल')).toBe(true);
  });
});
