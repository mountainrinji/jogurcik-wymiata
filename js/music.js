// "The Entertainer" (Scott Joplin, 1902, public domain): the first theme,
// arranged as a ~1 minute chiptune loop with the Web Audio API.

const SIXTEENTH = 0.11; // seconds

// Each bar of 2/4 is 8 sixteenths: [chord, [[note, length], ...]].
// "-" holds the previous note (no new attack).
const THEME = [
  ["C", [["E5", 1], ["C6", 2], ["E5", 1], ["C6", 2], ["E5", 1], ["C6", 1]]],
  ["C", [["-", 5], ["C6", 1], ["D6", 1], ["D#6", 1]]],
  ["G", [["E6", 1], ["C6", 1], ["D6", 1], ["E6", 2], ["B5", 1], ["D6", 2]]],
  ["C", [["C6", 6], ["D5", 1], ["D#5", 1]]],
  ["C", [["E5", 1], ["C6", 2], ["E5", 1], ["C6", 2], ["E5", 1], ["C6", 1]]],
  ["C", [["-", 5], ["A5", 1], ["G5", 1], ["F#5", 1]]],
  ["D", [["A5", 1], ["C6", 1], ["E6", 2], ["D6", 1], ["C6", 1], ["A5", 1], ["D6", 1]]],
  ["G", [["-", 6], ["D5", 1], ["D#5", 1]]],
  ["C", [["E5", 1], ["C6", 2], ["E5", 1], ["C6", 2], ["E5", 1], ["C6", 1]]],
  ["C", [["-", 5], ["C6", 1], ["D6", 1], ["D#6", 1]]],
  ["G", [["E6", 1], ["C6", 1], ["D6", 1], ["E6", 2], ["B5", 1], ["D6", 2]]],
  ["C", [["C6", 6], ["C6", 1], ["D6", 1]]],
  ["C", [["E6", 1], ["C6", 1], ["D6", 1], ["E6", 2], ["C6", 1], ["D6", 1], ["C6", 1]]],
  ["C", [["E6", 1], ["C6", 1], ["D6", 1], ["E6", 2], ["C6", 1], ["D6", 1], ["C6", 1]]],
  ["G", [["E6", 1], ["C6", 1], ["D6", 1], ["E6", 2], ["B5", 1], ["D6", 2]]],
  ["C", [["C6", 6]]], // + pickup into the next pass
];

const INTRO = THEME.slice(12); // the closing run doubles as an intro

const CHORDS = {
  C: { root: "C3", notes: ["E4", "G4"] },
  G: { root: "G2", notes: ["F4", "B4"] },
  D: { root: "D3", notes: ["F#4", "C5"] },
};

// Each pass through the theme sounds a bit different.
const PASSES = [
  { transpose: 0, octave: 0,   lead: "square",   volume: 0.5 },
  { transpose: 0, octave: 12,  lead: "square",   volume: 0.35 },
  { transpose: 5, octave: 0,   lead: "sawtooth", volume: 0.3 },  // up to F, like Joplin's trio
  { transpose: 0, octave: 0,   lead: "square",   volume: 0.45, doubled: true },
];

const NOTE_INDEX = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };

function noteMidi(name) {
  const [, letter, octave] = name.match(/^([A-G]#?)(\d)$/);
  return 12 * (Number(octave) + 1) + NOTE_INDEX[letter];
}

const midiFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

const music = {
  ctx: null,
  master: null,
  playing: false,
  muted: localStorage.getItem("jw-muted") === "1",
  timer: null,

  // Browsers may keep the audio suspended until the first click or key press;
  // in that case the music begins as soon as it's allowed.
  start() {
    if (this.muted) return;
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.12;
      this.master.connect(this.ctx.destination);
      this.begun = false;
      this.ctx.addEventListener("statechange", () => this.beginIfAllowed());
    }
    this.ctx.resume().catch(() => {});
    // iOS only unlocks audio once something is actually played inside a tap.
    const blip = this.ctx.createBufferSource();
    blip.buffer = this.ctx.createBuffer(1, 1, 22050);
    blip.connect(this.ctx.destination);
    blip.start(0);
    this.playing = true;
    this.beginIfAllowed();
  },

  beginIfAllowed() {
    if (!this.ctx || !this.playing || this.begun || this.ctx.state !== "running") return;
    this.begun = true;
    let t = this.ctx.currentTime + 0.1;
    t = this.playBars(INTRO, t, { transpose: 0, octave: 0, lead: "square", volume: 0.45, doubled: true }, 0);
    this.schedulePass(0, t);
  },

  // Called on taps / key presses. iOS won't unlock an AudioContext created before the
  // first tap, so a still-silent one is replaced with a fresh one made inside the tap.
  unlock() {
    if (this.muted || (this.ctx && this.ctx.state === "running")) return;
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = null;
    this.playing = false;
    this.start();
  },

  stop() {
    this.playing = false;
    this.begun = false;
    clearTimeout(this.timer);
    if (this.ctx) this.ctx.suspend();
  },

  toggle() {
    this.muted = !this.muted;
    localStorage.setItem("jw-muted", this.muted ? "1" : "0");
    if (this.muted) this.stop();
    else {
      if (this.ctx) this.ctx.close();
      this.ctx = null;
      this.start();
    }
    updateMusicButton();
  },

  tone(freq, start, length, type, volume) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    osc.connect(gain).connect(this.master);
    osc.start(start);
    osc.stop(start + length + 0.02);
  },

  // Plays bars starting at time t, ending with a pickup into the key of `nextTranspose`.
  // Returns the time the bars end.
  playBars(bars, t, pass, nextTranspose) {
    const shift = pass.transpose + pass.octave;

    bars.forEach(([chordName, notes], i) => {
      const barStart = t + i * 8 * SIXTEENTH;
      const isLast = i === bars.length - 1;
      const line = isLast ? [...notes, ["D5", 1], ["D#5", 1]] : notes;

      let n = barStart;
      line.forEach(([note, len], k) => {
        const isPickup = isLast && k >= notes.length;
        if (note === "-") {
          n += len * SIXTEENTH;
          return;
        }
        const midi = noteMidi(note) + (isPickup ? nextTranspose : shift);
        // Hold-ties lengthen the sound a little, but keep it snappy.
        let held = len;
        if (line[k + 1] && line[k + 1][0] === "-") held += line[k + 1][1];
        const dur = Math.min(held, 3) * SIXTEENTH * 0.95;
        this.tone(midiFreq(midi), n, dur, pass.lead, pass.volume);
        if (pass.doubled) this.tone(midiFreq(midi - 12), n, dur, "triangle", 0.4);
        n += len * SIXTEENTH;
      });

      // Ragtime "oom-pah" left hand: bass, chord, fifth, chord
      const chord = CHORDS[chordName];
      const root = noteMidi(chord.root) + pass.transpose;
      this.tone(midiFreq(root), barStart, SIXTEENTH * 1.8, "triangle", 0.9);
      this.tone(midiFreq(root + 7), barStart + 4 * SIXTEENTH, SIXTEENTH * 1.8, "triangle", 0.8);
      for (const off of [2, 6]) {
        for (const c of chord.notes) {
          this.tone(midiFreq(noteMidi(c) + pass.transpose), barStart + off * SIXTEENTH, SIXTEENTH * 1.2, "triangle", 0.35);
        }
      }
    });

    return t + bars.length * 8 * SIXTEENTH;
  },

  schedulePass(index, t) {
    if (!this.playing) return;
    const pass = PASSES[index];
    const next = (index + 1) % PASSES.length;
    const end = this.playBars(THEME, t, pass, PASSES[next].transpose + PASSES[next].octave);
    this.timer = setTimeout(() => this.schedulePass(next, end), (end - this.ctx.currentTime - 0.5) * 1000);
  },
};

function updateMusicButton() {
  const btn = document.getElementById("music-toggle");
  if (btn) btn.textContent = t(music.muted ? "music.off" : "music.on");
}

// Play even when the iPhone's silent switch is on (Safari 17+).
if (navigator.audioSession) navigator.audioSession.type = "playback";

music.start();

// Phones count a tap as permission only when the finger is lifted (touchend / pointerup).
const GESTURE_EVENTS = ["pointerup", "touchend", "click", "keydown"];
GESTURE_EVENTS.forEach((type) => window.addEventListener(type, () => music.unlock(), true));

window.addEventListener("keydown", (e) => {
  if (e.code === "KeyM") music.toggle();
});

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("music-toggle");
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    music.toggle();
  });
  btn.addEventListener("pointerdown", (e) => e.stopPropagation());
  updateMusicButton();
});
