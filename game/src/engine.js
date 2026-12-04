// Vowel Heist — the game engine. Pure logic, no DOM here: the UI asks the
// engine what happened and renders it. That keeps the rules testable and the
// scoring in exactly one place.
//
// Rules, in short:
//  - A heist is 10 words. Each word shows its consonants; its vowels are gone.
//  - Type a vowel (a e i o u) to fill the next empty slot. Backspace undoes.
//  - Enter checks the filled vowels. Right ones lock in green (+10 each);
//    wrong ones are wiped, cost 10 points each, and break the streak.
//  - Finish a word for a bonus: 50 + 5 per second left on its timer, times
//    a streak multiplier (x1, x2, x3 ... capped at x5).
//  - Each word has a 15-second timer. Let it run out and the word slips
//    away: no points, streak gone, next word.
//  - The heist ends after the 10th word. Best score is kept in the browser.

import { VOWELS, skeletonOf, vowelSlotsOf } from './words.js';

export const WORDS_PER_HEIST = 10;
export const SECONDS_PER_WORD = 15;
export const POINTS_PER_VOWEL = 10;
export const WORD_BASE_BONUS = 50;
export const WRONG_VOWEL_COST = 10;
export const MAX_MULTIPLIER = 5;

export class HeistEngine {
  constructor(words) {
    this.words = words.slice(0, WORDS_PER_HEIST);
    this.index = 0; // which word of the heist is being cracked
    this.score = 0;
    this.streak = 0; // consecutive words solved with no wrong vowel
    this.bestStreak = 0;
    this.solved = 0;
    this.missed = 0;
    this.wrongVowels = 0;
    this.correctVowels = 0;
    this.guesses = 0; // submitted attempts across the heist
    this.over = false;
    this.wordSecondsLeft = SECONDS_PER_WORD;
    this.lastTickSecond = SECONDS_PER_WORD;
    this._startWord();
  }

  _startWord() {
    const word = this.words[this.index];
    this.word = word;
    this.skeleton = skeletonOf(word);
    this.slots = vowelSlotsOf(word); // letter positions that hold vowels
    this.filled = new Array(this.slots.length).fill(''); // typed vowels
    this.locked = new Array(this.slots.length).fill(false); // proven right
    this.wordSecondsLeft = SECONDS_PER_WORD;
    this.lastTickSecond = SECONDS_PER_WORD;
  }

  get wordNumber() {
    return this.index + 1;
  }

  get multiplier() {
    return Math.min(1 + this.streak, MAX_MULTIPLIER);
  }

  get progress() {
    return this.index / WORDS_PER_HEIST;
  }

  // The next slot waiting for a vowel, or -1 when the word is full.
  nextOpenSlot() {
    for (let i = 0; i < this.filled.length; i++) {
      if (!this.locked[i] && this.filled[i] === '') return i;
    }
    return -1;
  }

  isFull() {
    return this.nextOpenSlot() === -1;
  }

  // Type one vowel into the next open slot. Returns the slot it landed in,
  // or -1 when the letter cannot be placed (not a vowel, or word is full).
  typeVowel(ch) {
    if (this.over) return -1;
    const letter = String(ch).toLowerCase();
    if (!VOWELS.includes(letter)) return -1;
    const slot = this.nextOpenSlot();
    if (slot === -1) return -1;
    this.filled[slot] = letter;
    return slot;
  }

  // Clear the most recently typed (not yet locked) vowel.
  backspace() {
    for (let i = this.filled.length - 1; i >= 0; i--) {
      if (!this.locked[i] && this.filled[i] !== '') {
        this.filled[i] = '';
        return i;
      }
    }
    return -1;
  }

  // Check the filled vowels. Returns an event object the UI turns into
  // feedback, sound and animation. Nothing changes when the word is not full.
  submit() {
    if (this.over || !this.isFull()) return { kind: 'not-ready' };
    this.guesses += 1;
    const wrongSlots = [];
    let newlyRight = 0;
    for (let i = 0; i < this.slots.length; i++) {
      if (this.locked[i]) continue;
      if (this.filled[i] === this.word[this.slots[i]]) {
        this.locked[i] = true;
        newlyRight += 1;
        this.correctVowels += 1;
        this.score += POINTS_PER_VOWEL;
      } else {
        wrongSlots.push(i);
        this.filled[i] = '';
        this.wrongVowels += 1;
        this.score = Math.max(0, this.score - WRONG_VOWEL_COST);
      }
    }
    if (wrongSlots.length > 0) {
      this.streak = 0;
      return { kind: 'wrong', wrongSlots, newlyRight };
    }
    // Every vowel is locked: the word is cracked.
    const secondsLeft = Math.ceil(this.wordSecondsLeft);
    const bonus = (WORD_BASE_BONUS + 5 * secondsLeft) * this.multiplier;
    this.score += bonus;
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.solved += 1;
    const solvedWord = this.word;
    const event = {
      kind: 'solved',
      word: solvedWord,
      bonus,
      secondsLeft,
      multiplier: this.multiplier,
      streak: this.streak,
    };
    this._advance();
    return event;
  }

  // Move to the next word, or end the heist after the last one.
  _advance() {
    this.index += 1;
    if (this.index >= this.words.length) {
      this.over = true;
      return;
    }
    this._startWord();
  }

  // Called by the UI clock with the seconds that passed since the last call.
  // Returns 'tick' in the last three seconds, 'timeout' when a word slips
  // away, and null otherwise.
  tick(dtSeconds) {
    if (this.over) return null;
    this.wordSecondsLeft -= dtSeconds;
    const whole = Math.ceil(this.wordSecondsLeft);
    let event = null;
    if (whole !== this.lastTickSecond) {
      this.lastTickSecond = whole;
      if (whole <= 3 && whole > 0) event = 'tick';
    }
    if (this.wordSecondsLeft <= 0) {
      this.missed += 1;
      this.streak = 0;
      const lostWord = this.word;
      this._advance();
      return { kind: 'timeout', word: lostWord };
    }
    return event ? { kind: event } : null;
  }

  // Accuracy across every vowel the player ever locked in or got wrong.
  get accuracy() {
    const total = this.correctVowels + this.wrongVowels;
    return total === 0 ? 100 : Math.round((100 * this.correctVowels) / total);
  }

  summary() {
    return {
      score: this.score,
      solved: this.solved,
      missed: this.missed,
      total: this.words.length,
      bestStreak: this.bestStreak,
      accuracy: this.accuracy,
      guesses: this.guesses,
      correctVowels: this.correctVowels,
      wrongVowels: this.wrongVowels,
    };
  }
}
