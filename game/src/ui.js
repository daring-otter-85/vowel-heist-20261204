// Vowel Heist — the screen layer: start screen, the vault floor where words
// are cracked, and the end-of-heist report. It owns the DOM, the keyboard,
// the clock and the on-screen vowel keys; the engine owns the rules.
//
// A `?shot=start|play|end` URL parameter renders a fixed demo state for
// screenshots. It only changes what is shown, never the game itself.

import { HeistEngine, SECONDS_PER_WORD, WORDS_PER_HEIST } from './engine.js';
import { SoundBank } from './audio.js';
import { VOWELS, hashSeed, pickHeistWords, todayString } from './words.js';

const BEST_KEY = 'vowel-heist-best';
const $ = (id) => document.getElementById(id);

export class VowelHeistApp {
  constructor() {
    this.sounds = new SoundBank();
    this.engine = null;
    // Exposed for automated playtests (and curious players): the live app.
    window.__heistApp = this;
    this.mode = 'daily';
    this.timerId = null;
    this.lastTickAt = 0;
    this.shakeTimer = null;
    this._buildVowelKeys();
    this._wireButtons();
    this._showStart();
    const shot = new URLSearchParams(location.search).get('shot');
    if (shot) this._applyShot(shot);
  }

  // ---- screens ----------------------------------------------------------

  _show(screen) {
    for (const name of ['start', 'play', 'end']) {
      $('screen-' + name).classList.toggle('hidden', name !== screen);
    }
  }

  _showStart() {
    this._stopClock();
    this._show('start');
    const best = this._bestScore();
    $('best-line').textContent =
      best > 0
        ? 'Best heist so far: ' + best.toLocaleString() + ' points'
        : 'No heist on record yet — the vault is untouched.';
    $('daily-date').textContent = 'Daily Heist · ' + todayString();
  }

  _startGame(mode) {
    this.sounds.ensure();
    this.mode = mode;
    const seedText = mode === 'daily' ? 'daily-' + todayString() : 'random-' + Date.now();
    const words = pickHeistWords(hashSeed(seedText));
    this.engine = new HeistEngine(words);
    $('mode-label').textContent = mode === 'daily' ? 'DAILY HEIST' : 'NEW HEIST';
    this._show('play');
    this._renderAll();
    this._startClock();
    this._flash('Crack the first word — type its missing vowels.');
  }

  // ---- clock ------------------------------------------------------------

  _startClock() {
    this._stopClock();
    this.lastTickAt = performance.now();
    this.timerId = setInterval(() => {
      const now = performance.now();
      const dt = (now - this.lastTickAt) / 1000;
      this.lastTickAt = now;
      const event = this.engine.tick(dt);
      this._renderTimer();
      if (event && event.kind === 'tick') this.sounds.tick();
      if (event && event.kind === 'timeout') {
        this.sounds.timeout();
        if (this.engine.over) this._showEnd();
        else {
          this._flash('Too slow — “' + event.word.toUpperCase() + '” slipped away.');
          this._renderAll();
        }
      }
    }, 100);
  }

  _stopClock() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  // ---- rendering ----------------------------------------------------------

  _renderAll() {
    const e = this.engine;
    $('score').textContent = e.score.toLocaleString();
    $('streak').textContent = e.streak > 1 ? '🔥 x' + e.multiplier + ' · ' + e.streak + ' streak' : 'Streak: ' + e.streak;
    $('word-count').textContent = 'Word ' + e.wordNumber + ' / ' + WORDS_PER_HEIST;
    $('progress-fill').style.width = (100 * e.index) / WORDS_PER_HEIST + '%';
    $('progress-dots').textContent =
      '●'.repeat(e.index) + '○'.repeat(WORDS_PER_HEIST - e.index);
    this._renderTiles();
    this._renderTimer();
    this._renderSubmitState();
  }

  _renderTiles() {
    const e = this.engine;
    const board = $('tile-board');
    board.innerHTML = '';
    e.skeleton.forEach((letter, pos) => {
      const tile = document.createElement('div');
      if (letter === '') {
        const slot = e.slots.indexOf(pos);
        tile.className = 'tile vowel' + (e.locked[slot] ? ' locked' : '');
        if (!e.locked[slot] && e.filled[slot]) tile.classList.add('filled');
        if (!e.locked[slot] && slot === e.nextOpenSlot()) tile.classList.add('active');
        tile.textContent = e.locked[slot] ? e.word[pos].toUpperCase() : e.filled[slot] ? e.filled[slot].toUpperCase() : '·';
      } else {
        tile.className = 'tile consonant';
        tile.textContent = letter.toUpperCase();
      }
      board.appendChild(tile);
    });
  }

  _renderTimer() {
    const e = this.engine;
    const pct = Math.max(0, (100 * e.wordSecondsLeft) / SECONDS_PER_WORD);
    $('timer-fill').style.width = pct + '%';
    $('timer-fill').classList.toggle('low', e.wordSecondsLeft <= 5);
    $('timer-text').textContent = Math.ceil(Math.max(0, e.wordSecondsLeft)) + 's';
  }

  _renderSubmitState() {
    $('btn-submit').disabled = !this.engine.isFull();
  }

  _flash(message) {
    const el = $('feedback');
    el.textContent = message;
    el.classList.remove('pop');
    void el.offsetWidth; // restart the pop animation
    el.classList.add('pop');
  }

  // ---- input ------------------------------------------------------------

  _wireButtons() {
    $('btn-daily').addEventListener('click', () => this._startGame('daily'));
    $('btn-random').addEventListener('click', () => this._startGame('random'));
    $('btn-again').addEventListener('click', () => this._startGame(this.mode));
    $('btn-daily-again').addEventListener('click', () => this._startGame('daily'));
    $('btn-menu').addEventListener('click', () => this._showStart());
    $('btn-submit').addEventListener('click', () => this._submit());
    $('btn-back').addEventListener('click', () => this._backspace());
    $('btn-mute').addEventListener('click', () => {
      this.sounds.ensure();
      this.sounds.muted = !this.sounds.muted;
      $('btn-mute').textContent = this.sounds.muted ? '🔇 Sound off' : '🔊 Sound on';
    });
    $('btn-share').addEventListener('click', () => this._share());
    document.addEventListener('keydown', (ev) => this._onKey(ev));
    // First click anywhere wakes the audio context (browser autoplay rule).
    document.addEventListener('pointerdown', () => this.sounds.ensure(), { once: true });
  }

  _buildVowelKeys() {
    const row = $('vowel-keys');
    for (const v of VOWELS) {
      const b = document.createElement('button');
      b.className = 'vowel-key';
      b.type = 'button';
      b.textContent = v.toUpperCase();
      b.addEventListener('click', () => this._typeVowel(v));
      row.appendChild(b);
    }
  }

  _onKey(ev) {
    if ($('screen-play').classList.contains('hidden')) {
      if (ev.key === 'Enter' && !$('screen-start').classList.contains('hidden')) {
        this._startGame('daily');
      }
      return;
    }
    if (!this.engine || this.engine.over) return;
    const k = ev.key.toLowerCase();
    if (VOWELS.includes(k)) {
      this._typeVowel(k);
      ev.preventDefault();
    } else if (ev.key === 'Backspace') {
      this._backspace();
      ev.preventDefault();
    } else if (ev.key === 'Enter') {
      this._submit();
      ev.preventDefault();
    }
  }

  _typeVowel(v) {
    if (!this.engine || this.engine.over) return;
    this.sounds.ensure();
    const slot = this.engine.typeVowel(v);
    if (slot === -1) return;
    this.sounds.key();
    this._renderTiles();
    this._renderSubmitState();
  }

  _backspace() {
    if (!this.engine || this.engine.over) return;
    if (this.engine.backspace() !== -1) {
      this._renderTiles();
      this._renderSubmitState();
    }
  }

  _submit() {
    if (!this.engine || this.engine.over) return;
    const event = this.engine.submit();
    if (event.kind === 'not-ready') {
      this._flash('Fill every missing vowel first, then press Enter.');
      return;
    }
    if (event.kind === 'wrong') {
      this.sounds.wrong();
      this._shakeBoard();
      this._flash(
        event.newlyRight > 0
          ? event.newlyRight + ' vowel' + (event.newlyRight > 1 ? 's' : '') + ' locked — the rest were wrong. Streak lost.'
          : 'Wrong vowels — wiped clean. Streak lost.',
      );
      this._renderAll();
      return;
    }
    // Solved.
    this.sounds.wordDone();
    this._flash(
      '“' + event.word.toUpperCase() + '” cracked! +' + event.bonus + ' (streak x' + event.multiplier + ')',
    );
    if (this.engine.over) {
      this._showEnd();
    } else {
      this._renderAll();
    }
  }

  _shakeBoard() {
    const board = $('tile-board');
    board.classList.remove('shake');
    void board.offsetWidth;
    board.classList.add('shake');
  }

  // ---- end of heist -------------------------------------------------------

  _bestScore() {
    try {
      return Number(localStorage.getItem(BEST_KEY) || 0);
    } catch (_e) {
      return 0;
    }
  }

  _saveBest(score) {
    try {
      if (score > this._bestScore()) {
        localStorage.setItem(BEST_KEY, String(score));
        return true;
      }
    } catch (_e) {
      /* storage unavailable: best score just is not kept */
    }
    return false;
  }

  _showEnd() {
    this._stopClock();
    const s = this.engine.summary();
    const isNewBest = this._saveBest(s.score);
    if (isNewBest && s.score > 0) this.sounds.fanfare();
    else this.sounds.gameOver();
    $('end-title').textContent =
      s.solved === s.total ? '🏆 VAULT EMPTIED!' : s.solved >= 7 ? '🎉 HEIST COMPLETE!' : '🔒 THE VAULT WINS THIS TIME';
    $('end-score').textContent = s.score.toLocaleString();
    $('end-best').textContent = isNewBest
      ? '★ New best score!'
      : 'Best: ' + this._bestScore().toLocaleString();
    $('stat-solved').textContent = s.solved + ' / ' + s.total;
    $('stat-streak').textContent = s.bestStreak + ' in a row';
    $('stat-accuracy').textContent = s.accuracy + '%';
    $('stat-vowels').textContent = s.correctVowels + ' restored';
    $('share-text').textContent = this._shareLine(s);
    this._show('end');
  }

  _shareLine(s) {
    const mode = this.mode === 'daily' ? 'Daily Heist ' + todayString() : 'a fresh heist';
    return (
      'VOWEL HEIST — I cracked ' + s.solved + '/' + s.total + ' words in ' + mode +
      ' and scored ' + s.score + ' (best streak ' + s.bestStreak + ', ' + s.accuracy +
      '% vowel accuracy). Can you beat it?'
    );
  }

  _share() {
    const text = $('share-text').textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => this._flash('Result copied — paste it anywhere to challenge a friend.'),
        () => this._flash(text),
      );
    } else {
      this._flash(text);
    }
  }

  // ---- fixed demo states for screenshots ----------------------------------

  _applyShot(shot) {
    if (shot === 'start') {
      this._showStart();
      return;
    }
    if (shot === 'play') {
      // A heist mid-flight: word 4 of 10, a healthy streak, one word already
      // cracked, the current word half-filled with two vowels locked in.
      this._startGame('random');
      const e = this.engine;
      e.index = 3;
      e.score = 480;
      e.streak = 3;
      e.bestStreak = 3;
      e.solved = 3;
      e.correctVowels = 11;
      e._startWord();
      e.wordSecondsLeft = 9.4;
      // Lock the first vowel of this word and fill the second, as a player
      // mid-guess would have it.
      if (e.slots.length >= 2) {
        e.locked[0] = true;
        e.filled[0] = e.word[e.slots[0]];
        e.filled[1] = e.word[e.slots[1]];
        e.correctVowels += 1;
      }
      this._renderAll();
      this._flash('“' + e.words[2].toUpperCase() + '” cracked! +160 (streak x3)');
      this._stopClock(); // a still frame: the timer does not run in a photo
      return;
    }
    if (shot === 'end') {
      this._startGame('random');
      const e = this.engine;
      e.score = 1240;
      e.solved = 9;
      e.missed = 1;
      e.bestStreak = 5;
      e.streak = 2;
      e.correctVowels = 34;
      e.wrongVowels = 3;
      e.guesses = 12;
      e.over = true;
      this._stopClock();
      this._showEnd();
    }
  }
}
