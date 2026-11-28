// The music: chords, voicings, bass, drums and melody, as plain numbers. No audio here, so it can be tested in node.
(function (root) {
  'use strict';

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(a, b) {
    let h = (Math.imul(a >>> 0, 0x9e3779b1) ^ Math.imul((b >>> 0) + 0x7f4a7c15, 0x85ebca6b)) >>> 0;
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
    return h >>> 0;
  }
  const pick = (r, list) => list[Math.floor(r() * list.length)];

  const TYPES = {
    maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14],
    7: [0, 4, 7, 10], 9: [0, 4, 7, 10, 14], m7b5: [0, 3, 6, 10], '7b9': [0, 4, 7, 10, 13],
  };
  const LABEL = { maj7: 'maj7', maj9: 'maj9', m7: 'm7', m9: 'm9', 7: '7', 9: '9', m7b5: 'm7♭5', '7b9': '7♭9' };
  const NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

  // Four-bar loops, one chord a bar, as [semitones above the tonic, chord type].
  const BRIGHT = [
    [[2, 'm9'], [7, '9'], [0, 'maj9'], [9, 'm7']],
    [[0, 'maj9'], [9, 'm9'], [2, 'm7'], [7, '9']],
    [[5, 'maj9'], [4, 'm7'], [2, 'm9'], [0, 'maj7']],
    [[5, 'maj7'], [7, '9'], [4, 'm7'], [9, 'm9']],
    [[0, 'maj7'], [4, '7'], [9, 'm9'], [5, 'maj9']],
  ];
  const DARK = [
    [[0, 'm9'], [5, 'm9'], [10, '9'], [3, 'maj9']],
    [[0, 'm9'], [8, 'maj9'], [3, 'maj7'], [10, '9']],
    [[5, 'm9'], [10, '9'], [3, 'maj9'], [8, 'maj7']],
    [[2, 'm7b5'], [7, '7b9'], [0, 'm9'], [0, 'm7']],
  ];
  const KICKS = ['x.........x.....', 'x......x..x.....', 'x.....x...x..x..', 'x..x......x.....', 'x.......x.x.....'];
  const FORM = [['intro', 4], ['A', 8], ['B', 8], ['A', 8], ['break', 4], ['B', 8]];
  const FORM_LEN = FORM.reduce((s, f) => s + f[1], 0);
  const PENT = { bright: [0, 2, 4, 7, 9], dark: [0, 3, 5, 7, 10] };

  function makeSong(seed, mood) {
    const r = rng(seed);
    const dark = mood < 0.5;
    const pool = dark ? DARK : BRIGHT;
    const a = Math.floor(r() * pool.length);
    let b = Math.floor(r() * (pool.length - 1));
    if (b >= a) b++;
    return {
      seed, dark, key: Math.floor(r() * 12),
      progs: { A: pool[a], B: pool[b] },
      kick: { A: pick(r, KICKS), B: pick(r, KICKS) },
    };
  }

  function section(n) {
    let i = ((n % FORM_LEN) + FORM_LEN) % FORM_LEN, idx = 0;
    for (const [name, len] of FORM) {
      if (i < len) return { name, bar: i, len, id: idx, cycle: Math.floor(n / FORM_LEN) };
      i -= len; idx++;
    }
  }

  function chordAt(song, n) {
    const s = section(n);
    const prog = song.progs[s.name === 'B' ? 'B' : 'A'];
    const [off, type] = prog[n % 4];
    const root = (song.key + off) % 12;
    return { root, type, label: NAMES[root] + LABEL[type] };
  }

  // Rootless when the chord has five notes (the bass plays the root); each inversion is tried and the one
  // nearest the last chord wins, so the hands barely move.
  function voice(chord, prev) {
    let iv = TYPES[chord.type].slice();
    if (iv.length > 4) iv = iv.slice(1);
    const base = iv.map(x => chord.root + x);
    let best = null, bestScore = Infinity;
    for (let k = 0; k < base.length; k++) {
      const inv = base.slice(k).concat(base.slice(0, k).map(x => x + 12));
      let lo = inv[0];
      for (let i = 1; i < inv.length; i++) while (inv[i] <= inv[i - 1]) inv[i] += 12;
      for (let shift = -24; shift <= 48; shift += 12) {
        lo = inv[0] + shift;
        if (lo < 50 || lo > 62) continue;
        const c = inv.map(x => x + shift);
        const score = prev && prev.length === c.length
          ? c.reduce((s, x, i) => s + Math.abs(x - prev[i]), 0)
          : Math.abs((c[0] + c[c.length - 1]) / 2 - 62);
        if (score < bestScore) { bestScore = score; best = c; }
      }
    }
    return best;
  }

  function bassNote(root) {
    let n = 31 + ((root - 31) % 12 + 12) % 12;
    return n;
  }

  function motif(song, s) {
    const r = rng(hash(song.seed, 7000 + s.id * 31 + s.cycle * 977));
    const spots = [0, 2, 3, 6, 8, 10, 11, 14, 16, 18, 19, 22, 24, 26, 28];
    const notes = [];
    let deg = 5 + Math.floor(r() * 3);
    for (const st of spots) {
      if (r() < 0.55) continue;
      deg = Math.max(2, Math.min(10, deg + pick(r, [-2, -1, -1, 0, 1, 1, 2])));
      notes.push({ step: st, deg, dur: pick(r, [2, 3, 4, 6]) });
    }
    if (!notes.length) notes.push({ step: 0, deg, dur: 6 });
    return notes;
  }

  function leadNote(song, deg) {
    const sc = PENT[song.dark ? 'dark' : 'bright'];
    const base = 57 + ((song.key - 9) % 12 + 12) % 12; // the tonic between A3 and G#4
    return base + sc[deg % 5] + 12 * Math.floor(deg / 5);
  }

  // Everything that plays in bar n, as events on 16 sixteenth steps. busy (0 to 1) sets how much happens.
  function bar(song, n, busy, prevVoicing) {
    const r = rng(hash(song.seed, n));
    const s = section(n);
    const chord = chordAt(song, n);
    const next = chordAt(song, n + 1);
    const voicing = voice(chord, prevVoicing);
    const ev = [];
    const add = (part, step, note, vel, dur, extra) => ev.push(Object.assign({ part, step, note, vel, dur }, extra));
    const last = s.bar === s.len - 1;
    const drums = s.name === 'A' || s.name === 'B';

    // Keys: a held chord, or a chord and a softer push before the bar line.
    const comps = [[[0, 16, 1]], [[0, 10, 1], [10, 6, 0.7]], [[0, 6, 1], [6, 4, 0.55], [10, 6, 0.8]]];
    const comp = drums ? comps[Math.min(2, Math.floor(r() * (1 + busy * 2.5)))] : comps[0];
    for (const [st, du, vm] of comp)
      voicing.forEach((note, i) => add('keys', st, note, 0.5 * vm * (0.9 + 0.2 * r()), du, { off: i * 0.014 }));

    if (drums) {
      const bn = bassNote(chord.root);
      add('bass', 0, bn, 0.85, 7);
      if (r() < 0.35 + busy * 0.45) add('bass', pick(r, [7, 10]), r() < 0.5 ? bn : (bn + 7 > 47 ? bn - 5 : bn + 7), 0.6, 4);
      if (r() < busy * 0.7) { const nb = bassNote(next.root); add('bass', 14, nb + (r() < 0.5 ? -1 : 1), 0.5, 2); }

      const kick = song.kick[s.name];
      for (let i = 0; i < 16; i++) if (kick[i] === 'x') add('kick', i, 0, i === 0 ? 1 : 0.8, 4);
      if (last && r() < 0.5) add('kick', 15, 0, 0.6, 2);
      add('snare', 4, 0, 0.8, 4); add('snare', 12, 0, 0.85, 4);
      for (let i = 0; i < 16; i += 2) {
        if (i === 14 && r() < 0.18) add('openhat', i, 0, 0.35, 4);
        else add('hat', i, 0, i % 4 === 0 ? 0.5 : 0.32, 1);
        if (r() < busy * 0.5) add('hat', i + 1, 0, 0.2, 1);
      }
      for (const i of [3, 7, 9, 11, 15]) if (r() < busy * 0.25) add('ghost', i, 0, 0.25, 1);
      if (s.name === 'B') for (let i = 2; i < 16; i += 4) add('shaker', i, 0, 0.22, 1);
      if (last) { add('ghost', 13, 0, 0.3, 1); add('ghost', 14, 0, 0.35, 1); }
    }

    // Lead: a two-bar idea for the section, repeated, moved up a step in its second half.
    const leadOn = s.name === 'B' || (s.name === 'A' && (busy > 0.55 || s.bar >= 4)) || (s.name === 'break' && s.bar % 2 === 1);
    if (leadOn) {
      const half = (s.bar % 2) * 16, lift = s.bar >= 4 && s.name !== 'break' ? 1 : 0;
      for (const m of motif(song, s)) {
        if (m.step < half || m.step >= half + 16) continue;
        if (s.name === 'break' && m.step % 8) continue;
        add('lead', m.step - half, leadNote(song, m.deg + lift), 0.45 + 0.15 * r(), m.dur);
      }
    }
    return { section: s, chord, voicing, events: ev };
  }

  const api = { rng, hash, makeSong, section, chordAt, voice, bar, leadNote, TYPES, PENT, FORM_LEN, NAMES };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Music = api;
})(this);
