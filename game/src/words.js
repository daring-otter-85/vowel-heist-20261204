// Vowel Heist — the word bank.
// Every word is a common English word, grouped by length. The engine picks one
// heist of ten words per game, short words first, longer words as the heat rises.
// 'y' counts as a consonant here, so it stays locked in the skeleton like any
// other consonant; only a, e, i, o, u are ever stolen.

export const WORDS_BY_LENGTH = {
  4: [
    'bake', 'cake', 'lake', 'make', 'take', 'fish', 'dish', 'wish', 'king',
    'sing', 'ring', 'song', 'long', 'jump', 'pump', 'lamp', 'camp', 'hand',
    'land', 'sand', 'band', 'wind', 'kind', 'mind', 'find', 'gold', 'cold',
    'hold', 'fold', 'rock', 'lock', 'sock', 'back', 'pack', 'duck', 'luck',
    'sick', 'pick', 'kick', 'rain', 'pain', 'gain', 'main', 'sail', 'tail',
    'nail', 'road', 'toad', 'load', 'goat', 'boat', 'coat', 'moon', 'noon',
    'soon', 'food', 'good', 'wood', 'book', 'look', 'cook', 'foot', 'root',
    'cool', 'pool', 'tool', 'ball', 'call', 'fall', 'hall', 'wall', 'tall',
    'star', 'mars', 'bark', 'dark', 'park', 'farm', 'warm', 'yarn', 'fern',
  ],
  5: [
    'apple', 'grape', 'lemon', 'melon', 'bread', 'break', 'dream', 'cream',
    'green', 'queen', 'sweet', 'sleep', 'sheep', 'cheese', 'house', 'mouse',
    'horse', 'nurse', 'purse', 'first', 'burst', 'shirt', 'skirt', 'bird',
    'girl', 'world', 'storm', 'short', 'sport', 'north', 'fork', 'work',
    'worm', 'turn', 'burn', 'hurt', 'plant', 'plane', 'train', 'brain',
    'chain', 'paint', 'point', 'joint', 'coin', 'boil', 'soil', 'royal',
    'loyal', 'table', 'cable', 'happy', 'lucky', 'funny', 'sunny', 'windy',
    'rainy', 'music', 'magic', 'tiger', 'snake', 'shark', 'whale', 'eagle', 'ocean', 'river', 'beach',
    'cloud', 'flame', 'stone', 'metal', 'glass', 'paper', 'candy',
  ],
  6: [
    'planet', 'rocket', 'garden', 'window', 'yellow', 'purple', 'silver',
    'golden', 'banana', 'orange', 'monkey', 'donkey', 'turtle', 'people',
    'little', 'bottle', 'candle', 'handle', 'simple', 'circle', 'uncle',
    'marble', 'ribbon', 'basket', 'pocket', 'jacket', 'carrot', 'potato',
    'tomato', 'dinner', 'pirate', 'dragon', 'wizard', 'castle', 'bridge',
    'forest', 'river', 'island', 'desert', 'jungle', 'camera', 'guitar',
    'violin', 'magnet', 'engine', 'pillow', 'blanket', 'candle', 'rocket',
    'saddle', 'ladder', 'hammer', 'butter', 'cookie',
    'muffin', 'donut', 'waffle', 'pepper', 'ginger', 'copper', 'bronze', 'marble', 'velvet', 'cotton',
    'rubber', 'wooden', 'golden', 'silver',
  ],
  7: [
    'rainbow', 'popcorn', 'holiday', 'morning', 'evening', 'journey',
    'mystery', 'whisper', 'thunder', 'blanket', 'chicken', 'kitchen',
    'picture', 'captain', 'diamond', 'emerald', 'balloon', 'curtain',
    'pumpkin', 'sausage', 'waffles', 'biscuit', 'cupcake', 'snowman',
    'penguin', 'dolphin', 'octopus', 'giraffe', 'leopard', 'cheetah',
    'buffalo', 'sparrow', 'teacher', 'student', 'library', 'science',
    'history', 'english', 'country', 'village', 'airport', 'station',
    'railway', 'lantern', 'compass', 'harbour', 'captain',
    'pirate', 'treasure', 'emerald', 'sapphire', 'crystal', 'marble',
    'velvet', 'leather', 'curtain', 'blanket',
  ],
  8: [
    'elephant', 'computer', 'keyboard', 'airplane', 'birthday', 'building',
    'mountain', 'sandwich', 'homework', 'baseball', 'football', 'tomorrow',
    'hospital', 'dinosaur', 'question', 'magazine', 'umbrella', 'backpack',
    'notebook', 'calendar', 'festival', 'carnival', 'treasure', 'starfish',
    'seahorse', 'campfire', 'firework', 'sunshine', 'hedgehog', 'kangaroo',
    'playtime', 'backyard', 'doorbell', 'earrings',
    'goldfish', 'handmade', 'headband', 'keyboard', 'ladybird', 'landmark',
    'lifetime', 'moonbeam', 'notebook', 'painting', 'raincoat',
    'seashore', 'skylight', 'snowball', 'sunlight', 'suitcase', 'sunshine', 'teenager',
    'treasure', 'umbrella',
  ],
};

// The vowels the thieves take. Everything else stays locked in place.
export const VOWELS = 'aeiou';

// A tiny deterministic generator so a daily heist is the same for everyone
// who plays it that day, and a seeded heist can be replayed exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Turn any short string (a date, a share code) into a 32-bit seed.
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Today's date as YYYY-MM-DD in the player's local time.
export function todayString() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return d.getFullYear() + '-' + m + '-' + day;
}

// The skeleton a player sees: consonants in place, vowels replaced by blanks.
export function skeletonOf(word) {
  return word.split('').map((ch) => (VOWELS.includes(ch) ? '' : ch));
}

// Positions of the stolen vowels inside a word.
export function vowelSlotsOf(word) {
  const slots = [];
  for (let i = 0; i < word.length; i++) {
    if (VOWELS.includes(word[i])) slots.push(i);
  }
  return slots;
}

// A heist is ten words: the first three are short warm-ups, then the words
// grow longer as the heat rises. No word repeats inside one heist.
export function pickHeistWords(seed, count = 10) {
  const rand = mulberry32(seed);
  const bands = [4, 4, 5, 5, 6, 6, 6, 7, 7, 8];
  const used = new Set();
  const words = [];
  for (let i = 0; i < count; i++) {
    const len = bands[Math.min(i, bands.length - 1)];
    // Enforce the band's length here, so a word filed under the wrong
    // length can never be dealt into a heist at that length.
    const pool = WORDS_BY_LENGTH[len].filter(
      (w) => w.length === len && !used.has(w) && vowelSlotsOf(w).length > 0,
    );
    const pick = pool[Math.floor(rand() * pool.length)];
    used.add(pick);
    words.push(pick);
  }
  return words;
}
