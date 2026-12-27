/*
 * Every note of the music, as data. `synth.ts` plays it.
 */

export type Tune = {
  bpm: number;
  /** Eighth notes in a bar. By default 8. */
  steps?: number;
  lead: "flute" | "pulse" | "square" | "bell" | "pluck";
  /** One for each bar. */
  chords: string;
  bass: "two" | "bounce" | "hold" | "walk" | "drive" | "sparse" | "waltz";
  comp: "arp" | "stab" | "pad" | "waltz" | "roll";
  /** One bar, a letter for each eighth note: `k` kick, `s` snare, `h` hi-hat, `.` rest. */
  drums: string;
  spark: "bells" | "echo";
  /** Bars split by `|`, with a note for each eighth: `.` rests, `-` holds the note before. */
  mel: string;
};

export const TUNES = {
  "Sunny Porch": {
    bpm: 96,
    lead: "flute",
    chords: "C G Am F C G F C",
    bass: "two",
    comp: "arp",
    drums: "k.h.s.h.",
    spark: "bells",
    mel: "E5 - G5 - E5 D5 C5 - | D5 - - G4 B4 - D5 - | C5 - E5 - A5 - G5 E5 | F5 - E5 D5 C5 - - . | E5 - G5 - E5 D5 C5 - | D5 - B4 D5 G5 - - . | A5 - G5 F5 E5 - D5 - | C5 - - - - - . .",
  },
  "First Steps": {
    bpm: 120,
    lead: "pulse",
    chords: "G D Em C G D C D",
    bass: "bounce",
    comp: "stab",
    drums: "k.h.skh.",
    spark: "echo",
    mel: "D5 . B4 D5 G5 - D5 . | F#5 - E5 D5 A4 - - . | B4 . G4 B4 E5 - D5 B4 | C5 - E5 - D5 - . . | D5 . B4 D5 G5 - B5 . | A5 - F#5 D5 A4 - D5 - | E5 - G5 E5 C5 - E5 G5 | F#5 - - E5 D5 - . .",
  },
  "Dew Morning": {
    bpm: 88,
    lead: "flute",
    chords: "D A Bm G D A G A",
    bass: "hold",
    comp: "arp",
    drums: "..h...h.",
    spark: "echo",
    mel: "F#5 E5 F#5 A5 - - . . | E5 D5 E5 A5 - - . . | D5 - F#5 - B5 - A5 - | G5 - - F#5 D5 - . . | F#5 E5 F#5 A5 - - D6 - | C#6 - A5 E5 - - . . | B5 - A5 G5 D5 - G5 - | A5 - - - - - . .",
  },
  "Market Stalls": {
    bpm: 132,
    lead: "pulse",
    chords: "F D7 Gm C7 F D7 Gm C7",
    bass: "walk",
    comp: "stab",
    drums: "k.hhs.hh",
    spark: "echo",
    mel: "A5 . F5 . C5 D5 F5 . | F#5 . D5 . A4 - C5 - | A#4 D5 G5 . A#5 . G5 . | E5 - G5 E5 C5 - . . | A5 . F5 A5 C6 - A5 . | D6 . C6 A5 F#5 - D5 - | G5 A5 A#5 G5 D5 - G5 - | E5 F5 G5 A#5 A5 - . .",
  },
  "Old Stones": {
    bpm: 76,
    lead: "bell",
    chords: "Am Bb Am Bb F G Am Am",
    bass: "hold",
    comp: "pad",
    drums: "........",
    spark: "echo",
    mel: "E5 - - - A4 - - - | F5 - - - D5 - - - | E5 - C5 - A4 - B4 C5 | D5 - - - A#4 - - . | C5 - F5 - A5 - - - | B5 - G5 - D5 - - - | C5 - B4 - E5 - - - | A4 - - - - - . .",
  },
  "Open Road": {
    bpm: 138,
    lead: "square",
    chords: "A E F#m D A E D E",
    bass: "drive",
    comp: "pad",
    drums: "k.h.s.hk",
    spark: "echo",
    mel: "E5 - - A5 - - G#5 - | B5 - - G#5 E5 - - . | F#5 - - A5 - - C#6 - | D6 - C#6 - A5 - - . | E5 - - A5 - - B5 - | C#6 - B5 - G#5 - E5 - | F#5 - A5 - D6 - C#6 - | B5 - - - - - . .",
  },
  "Ridge Climb": {
    bpm: 126,
    lead: "square",
    chords: "Em C D Em Em C D B7",
    bass: "drive",
    comp: "arp",
    drums: "k.ksk.ks",
    spark: "echo",
    mel: "E5 - B4 E5 G5 - F#5 E5 | G5 - - E5 C5 - E5 - | F#5 - D5 F#5 A5 - G5 F#5 | G5 - - - E5 - . . | B5 - G5 E5 B5 - A5 G5 | C6 - - B5 G5 - E5 - | A5 - F#5 D5 A5 - B5 C6 | B5 - - - D#5 - F#5 - ",
  },
  "Under Leaves": {
    bpm: 84,
    lead: "pluck",
    chords: "Dm Dm Gm Dm Bb Gm A7 Dm",
    bass: "sparse",
    comp: "arp",
    drums: "h.....h.",
    spark: "echo",
    mel: "D5 . . F5 . . A5 . | G5 . F5 . D5 - . . | A#4 . . D5 . . G5 . | F5 . D5 . A4 - . . | F5 . . A#5 . . A5 . | G5 . . D5 . . A#4 . | C#5 . E5 . G5 . A5 . | D5 - - - . . . .",
  },
  "Drip Hollow": {
    bpm: 66,
    lead: "bell",
    chords: "Cm Cm Fm Cm Ab Fm G Cm",
    bass: "sparse",
    comp: "pad",
    drums: "........",
    spark: "echo",
    mel: "G5 . . . . . C6 . | . . D#5 . . . . . | F5 . . . G#5 . . . | . . G5 . . . . . | C6 . . . . . D#5 . | . . F5 . . . C5 . | D5 . . . B4 . . . | C5 - - - . . . .",
  },
  "Little Boat": {
    bpm: 138,
    steps: 6,
    lead: "flute",
    chords: "F C Dm Bb F C Bb C",
    bass: "waltz",
    comp: "waltz",
    drums: "k.h.h.",
    spark: "bells",
    mel: "C5 - F5 - A5 - | G5 - - - E5 - | F5 - A5 - D6 - | C6 - A#5 - F5 - | A5 - F5 - C5 - | E5 - G5 - C6 - | A#5 - A5 - F5 - | G5 - - - . .",
  },
  "Music Box": {
    bpm: 108,
    steps: 6,
    lead: "bell",
    chords: "G Em C D G Em Am D",
    bass: "waltz",
    comp: "waltz",
    drums: "......",
    spark: "echo",
    mel: "B5 - D6 - B5 - | G5 - - - B5 - | E5 - G5 - C6 - | A5 - - - . . | B5 - D6 - G6 - | E6 - - - B5 - | C6 - A5 - E5 - | F#5 - - - . .",
  },
  "Warm Cup": {
    bpm: 92,
    lead: "bell",
    chords: "Cmaj7 Am7 Dm7 G7 Cmaj7 Am7 Dm7 G7",
    bass: "two",
    comp: "pad",
    drums: "..h...h.",
    spark: "echo",
    mel: "E5 - G5 - B5 - G5 - | C5 - E5 - G5 - E5 - | F5 - A5 - C6 - A5 - | B5 - - G5 D5 - . . | E5 - G5 - B5 - C6 - | A5 - - E5 C5 - . . | D5 - F5 - A5 - F5 - | G5 - - - . . . .",
  },
  "Held Breath": {
    bpm: 100,
    lead: "pulse",
    chords: "Cm Db Cm Db Ab Bb Cm G",
    bass: "drive",
    comp: "pad",
    drums: "h.h.h.hh",
    spark: "echo",
    mel: "C5 - - - G4 - - - | C#5 - - - G#4 - - - | D#5 - - - G5 - - - | F5 - - - C#5 - - - | D#5 - - G#5 - - C6 - | D6 - - A#5 - - F5 - | G5 - - - D#5 - - - | D5 - - - B4 - - - ",
  },
  Scuffle: {
    bpm: 166,
    lead: "square",
    chords: "Am Am F G Am Am F E7",
    bass: "bounce",
    comp: "stab",
    drums: "k.hsk.hs",
    spark: "echo",
    mel: "A5 E5 A5 . C6 - B5 A5 | E5 . A5 . E5 D5 C5 . | F5 A5 C6 . A5 - F5 . | G5 B5 D6 . B5 - G5 . | A5 E5 A5 . C6 - D6 E6 | C6 . A5 . E5 - A5 - | F6 - E6 C6 A5 - C6 - | B5 - G#5 E5 G#5 - B5 - ",
  },
  "Face Off": {
    bpm: 148,
    lead: "pulse",
    chords: "Em Em C D Em G C B7",
    bass: "bounce",
    comp: "roll",
    drums: "k.s.kks.",
    spark: "echo",
    mel: "E5 - . E5 G5 . B5 - | A5 G5 E5 - . . D5 E5 | C5 - E5 - G5 - C6 - | A5 - F#5 - D5 - . . | E5 - . E5 G5 . B5 - | D6 - B5 G5 - - D5 - | E5 G5 C6 - B5 - G5 - | F#5 - D#5 - B4 - . .",
  },
  "Show-off": {
    bpm: 156,
    lead: "square",
    chords: "D C G D Bm C G A",
    bass: "drive",
    comp: "stab",
    drums: "k.hsh.sh",
    spark: "echo",
    mel: "F#5 . F#5 A5 . D6 - . | E5 . E5 G5 . C6 - . | D5 G5 B5 - A5 G5 D5 - | F#5 - - E5 D5 - . . | B5 . B5 D6 . F#6 - . | E6 . C6 . G5 - E5 - | G5 A5 B5 D6 - B5 G5 - | A5 - - - C#6 - E6 - ",
  },
  "The Big Seal": {
    bpm: 144,
    lead: "square",
    chords: "Cm Ab Bb Cm Cm Ab Fm G",
    bass: "drive",
    comp: "roll",
    drums: "k.skk.ss",
    spark: "echo",
    mel: "C5 - - G5 - - D#5 - | G#5 - - G5 D#5 - C5 - | D5 - - F5 - - A#5 - | G5 - - - - - . . | C6 - - G5 - - D#6 - | D6 - C6 - G#5 - D#5 - | F5 - G#5 - C6 - F6 - | D6 - - - B5 - G5 - ",
  },
  "Torn Sky": {
    bpm: 176,
    steps: 7,
    lead: "square",
    chords: "Bm G Bm G Em G A F#",
    bass: "drive",
    comp: "roll",
    drums: "k.s.k.s",
    spark: "echo",
    mel: "B5 - - F#5 - D6 - | B5 - - G5 - D5 - | B5 - - F#5 - F#6 - | D6 - - B5 - G5 - | E5 - G5 - B5 - E6 | D6 - - B5 - G5 - | C#6 - - E6 - A5 - | A#5 - - - C#6 - - ",
  },
  Shimmer: {
    bpm: 128,
    lead: "bell",
    chords: "C D E F# C D E G",
    bass: "hold",
    comp: "roll",
    drums: "h.h.h.h.",
    spark: "echo",
    mel: "C5 E5 G5 C6 G5 E5 G5 C6 | D5 F#5 A5 D6 A5 F#5 A5 D6 | E5 G#5 B5 E6 B5 G#5 B5 E6 | F#5 A#5 C#6 F#6 - - . . | E5 G5 C6 E6 C6 G5 C6 E6 | F#5 A5 D6 F#6 D6 A5 D6 F#6 | G#5 B5 E6 G#6 E6 B5 E6 G#6 | G6 - - - - - . .",
  },
  Homeward: {
    bpm: 80,
    lead: "flute",
    chords: "C Em F C Am F G C",
    bass: "two",
    comp: "arp",
    drums: "k...s...",
    spark: "bells",
    mel: "G5 - - E5 C6 - - - | B5 - - G5 E5 - - - | A5 - - F5 C6 - A5 - | G5 - - - - - E5 F5 | E5 - A5 - C6 - B5 A5 | A5 - - F5 C5 - F5 - | D5 - G5 - B5 - D6 - | C6 - - - - - . .",
  },
  Mischief: {
    bpm: 112,
    lead: "pluck",
    chords: "Am E7 Am E7 Dm Am B7 E7",
    bass: "two",
    comp: "stab",
    drums: "k.h.s.hh",
    spark: "echo",
    mel: "A4 . C5 . E5 . D#5 E5 | G#4 . B4 . D5 . C#5 D5 | C5 . E5 . A5 . G#5 A5 | B5 - G#5 . E5 . . . | F5 . D5 . A5 . F5 . | E5 . C5 . A4 . C5 . | D#5 . F#5 . A5 . B5 . | G#5 . . E5 . . . .",
  },
} satisfies Record<string, Tune>;

export type TuneName = keyof typeof TUNES;

export type Jingle =
  | "spotted"
  | "rival"
  | "wonWild"
  | "wonTrainer"
  | "wonLeader"
  | "caught"
  | "levelUp"
  | "evolved"
  | "healed"
  | "found"
  | "badge";

/** Short tunes that play once. */
export const JINGLES: Partial<Record<Jingle, Tune>> = {};

/** How long a tune lasts, once through. */
export const seconds = ({ bpm, steps = 8, chords }: Tune) =>
  (chords.split(" ").length * steps * 30) / bpm;
