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
    // the folk styles' plainer colours, still four notes: a sixth, an added ninth, a suspended fourth
    6: [0, 4, 7, 9], m6: [0, 3, 7, 9], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], sus: [0, 5, 7, 10], mmaj7: [0, 3, 7, 11],
  };
  const LABEL = { maj7: 'maj7', maj9: 'maj9', m7: 'm7', m9: 'm9', 7: '7', 9: '9', m7b5: 'm7♭5', '7b9': '7♭9',
    6: '6', m6: 'm6', add9: 'add9', madd9: 'm(add9)', sus: '7sus4', mmaj7: 'm(maj7)' };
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

  // Regional styles: the same lo-fi, with the place's scale, chords, tempo, swing, beat and way of playing,
  // on the same instruments (they suggest which). Each is optional; anything left out is the plain lounge.
  //   scale: the melody's notes (and the taps'), above the key; { bright, dark } when the mood changes them
  //   bright, dark: four-bar loops as above (either one serves both moods when the other is missing)
  //   tempo: [slowest, fastest], swing: 0 (straight) to 1
  //   kicks: kick patterns to pick from; snare: the backbeat's steps ('' for none); perc: { drum: pattern },
  //     upper case for an accent; drums are the lounge's kit: hat, openhat, snare, ghost, rim, shaker
  //   comp: how the keys play the chords: 'skank' (reggae's off-beat stabs), 'bossa' (the guitar's syncopation),
  //     'marcato' (tango's four even chords), 'roll' (each note a little after the last, like a strum)
  //   inst: the suggested sounds, { keys, lead, bass }, from the menus
  const MAJ = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10];
  const STYLES = {
    celtic: { scale: { bright: [0, 2, 4, 7, 9], dark: [0, 2, 3, 7, 9] }, tempo: [74, 86], swing: 0.45,
      bright: [[[0, 'add9'], [10, 'add9'], [5, 'add9'], [0, 'add9']], [[0, 'add9'], [7, 'sus'], [10, 'add9'], [0, 'add9']]],
      dark: [[[0, 'm7'], [10, 'add9'], [0, 'm7'], [5, 'add9']], [[0, 'madd9'], [3, 'add9'], [10, 'add9'], [0, 'madd9']]],
      perc: { ghost: 'x.....x.x.....x.' }, inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    galicia: { scale: MAJ, tempo: [66, 74], swing: 0,
      bright: [[[0, 'add9'], [10, 'add9'], [0, 'add9'], [7, 'sus']], [[0, 'add9'], [5, 'add9'], [7, 'sus'], [0, 'add9']]],
      kicks: ['x.....x.........'], perc: { rim: '..x..x..x..x..x.' }, inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    flamenco: { scale: [0, 1, 4, 5, 7], tempo: [78, 92], swing: 0.1, comp: 'roll',
      bright: [[[5, 'm7'], [3, '7'], [1, 'maj7'], [0, '7b9']], [[0, '7b9'], [1, 'maj7'], [0, '7b9'], [1, 'maj7']]],
      kicks: ['x.....x...x.....'], perc: { rim: '...x..x...x.x...' }, inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    rioja: { scale: MAJ, tempo: [74, 86], swing: 0.15, comp: 'roll',
      bright: [[[0, 'maj7'], [5, 'maj7'], [7, '7'], [0, 'maj7']]], dark: [[[0, 'm7'], [5, 'm7'], [7, '7'], [0, 'm7']]],
      perc: { rim: 'x.....x.....x...' }, inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    soul: { tempo: [72, 84], swing: 0.3,
      bright: [[[0, '9'], [5, '9'], [0, '9'], [7, '9']], [[2, 'm9'], [7, '9'], [0, 'maj9'], [0, 'maj9']]],
      dark: [[[0, 'm9'], [5, '9'], [0, 'm9'], [5, '9']]],
      kicks: ['x.....x...x.....', 'x..x......x..x..'], inst: { keys: 'rhodes', lead: 'vibes', bass: 'bass' } },
    techno: { scale: MIN, tempo: [86, 95], swing: 0,
      dark: [[[0, 'm9'], [0, 'm9'], [8, 'maj9'], [10, '9']], [[0, 'm9'], [3, 'maj9'], [8, 'maj9'], [10, 'sus']]],
      kicks: ['x...x...x...x...'], perc: { openhat: '..x...x...x...x.' }, inst: { keys: 'epiano', lead: 'vibes', bass: 'bass' } },
    japan: { scale: [0, 2, 3, 7, 8], tempo: [66, 78], swing: 0.15,
      dark: [[[0, 'm9'], [8, 'maj7'], [0, 'm9'], [8, 'maj7']], [[0, 'm7'], [5, 'm7'], [8, 'maj9'], [7, 'sus']]],
      kicks: ['x..........x....'], inst: { keys: 'epiano', lead: 'nylon', bass: 'bass' } },
    india: { scale: { bright: [0, 2, 4, 7, 10], dark: [0, 2, 3, 7, 10] }, tempo: [70, 84], swing: 0.1,
      bright: [[[0, '7'], [0, 'sus'], [10, 'add9'], [0, '7']]], dark: [[[0, 'm7'], [0, 'm7'], [10, 'add9'], [0, 'm7']]],
      perc: { rim: 'x.....x...x.....' }, inst: { keys: 'epiano', lead: 'nylon', bass: 'bass' } },
    china: { scale: MAJ, tempo: [66, 78], swing: 0.1,
      bright: [[[0, 'add9'], [9, 'm7'], [5, 'add9'], [7, 'sus']], [[0, '6'], [2, 'm7'], [7, 'sus'], [0, '6']]],
      inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    hijaz: { scale: [0, 1, 4, 5, 7], tempo: [70, 84], swing: 0.1,
      bright: [[[0, '7'], [1, 'maj7'], [0, '7'], [10, 'm7']], [[0, '7b9'], [5, 'm7'], [1, 'maj7'], [0, '7b9']]],
      perc: { rim: 'x.....x.x.......' }, inst: { keys: 'epiano', lead: 'nylon', bass: 'bass' } },
    persian: { scale: [0, 1, 3, 5, 7], tempo: [64, 76], swing: 0.1,
      dark: [[[0, 'm7'], [10, 'add9'], [8, 'maj7'], [0, 'm7']], [[0, 'm7'], [1, 'maj7'], [10, 'add9'], [0, 'm7']]],
      perc: { rim: 'x.....x.........' }, inst: { keys: 'epiano', lead: 'nylon', bass: 'bass' } },
    steppe: { scale: MIN, tempo: [72, 84], swing: 0.25,
      dark: [[[0, 'madd9'], [0, 'madd9'], [10, 'add9'], [0, 'madd9']], [[0, 'm7'], [3, 'add9'], [10, 'add9'], [0, 'm7']]],
      kicks: ['x..x..x...x..x..'], inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    forro: { scale: [0, 2, 4, 7, 10], tempo: [78, 92], swing: 0.05,
      bright: [[[0, '7'], [5, '6'], [7, '7'], [0, '7']]],
      kicks: ['x......x.x......'], perc: { shaker: 'x.x.x.x.x.x.x.x.', rim: '..x...x...x...x.' },
      inst: { keys: 'piano', lead: 'vibes', bass: 'bass' } },
    cumbia: { tempo: [80, 92], swing: 0,
      bright: [[[0, '6'], [7, '7'], [0, '6'], [7, '7']]], dark: [[[0, 'm6'], [5, 'm7'], [7, '7'], [0, 'm6']]],
      kicks: ['x.......x.......'], perc: { shaker: 'X.xxX.xxX.xxX.xx' }, inst: { keys: 'piano', lead: 'nylon', bass: 'bass' } },
    afrobeat: { scale: MIN, tempo: [80, 92], swing: 0.1,
      dark: [[[0, 'm9'], [5, '9'], [0, 'm9'], [5, '9']]], bright: [[[0, '9'], [10, 'add9'], [0, '9'], [10, 'add9']]],
      kicks: ['x.....x...x..x..'], perc: { shaker: 'xxxxxxxxxxxxxxxx', rim: 'x..x..x...x.x...' },
      inst: { keys: 'epiano', lead: 'vibes', bass: 'bass' } },
    bossa: { tempo: [70, 80], swing: 0.08, comp: 'bossa',
      bright: [[[0, 'maj9'], [2, '9'], [2, 'm9'], [7, '9']], [[0, 'maj7'], [9, 'm7'], [2, 'm9'], [7, '7b9']]],
      dark: [[[0, 'm9'], [5, '9'], [10, 'maj9'], [7, '7b9']]],
      kicks: ['x..x....x..x....'], perc: { rim: 'x..x..x...x..x..' }, inst: { keys: 'rhodes', lead: 'piano', bass: 'upright' } },
    fado: { scale: [0, 2, 5, 7, 10], tempo: [60, 66], swing: 0.1, comp: 'roll',
      dark: [[[0, 'm6'], [7, '7'], [0, 'm6'], [0, '6']], [[0, 'm7'], [5, 'm6'], [7, '7'], [0, 'm6']]],
      inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    tango: { scale: [0, 2, 3, 7, 8], tempo: [62, 72], swing: 0, comp: 'marcato',
      dark: [[[0, 'm6'], [7, '7b9'], [0, 'm6'], [5, 'm6']], [[0, 'mmaj7'], [8, 'maj7'], [7, '7b9'], [0, 'm6']]],
      kicks: ['x...x...x...x...'], snare: '', inst: { keys: 'piano', lead: 'piano', bass: 'upright' } },
    country: { scale: MAJ, tempo: [76, 88], swing: 0.25, comp: 'roll',
      bright: [[[0, '6'], [5, '6'], [0, '6'], [7, '7']]], kicks: ['x.......x.......'],
      inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    andean: { scale: MIN, tempo: [72, 84], swing: 0.1,
      dark: [[[0, 'm7'], [3, 'add9'], [10, 'add9'], [0, 'm7']]], kicks: ['x.....x.x.......'],
      inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    reggae: { tempo: [66, 76], swing: 0.2, comp: 'skank',
      bright: [[[0, 'add9'], [5, 'add9'], [7, 'sus'], [5, 'add9']]], dark: [[[0, 'm7'], [5, 'm7'], [0, 'm7'], [5, 'm7']]],
      kicks: ['........x.......'], snare: '8', inst: { keys: 'epiano', lead: 'vibes', bass: 'bass' } },
    balkan: { scale: [0, 2, 3, 7, 8], tempo: [80, 92], swing: 0,
      dark: [[[0, 'm6'], [5, 'm6'], [7, '7'], [0, 'm6']]], kicks: ['x.....x...x.....'], perc: { rim: '..x...x...x...x.' },
      inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    slavic: { scale: [0, 2, 3, 7, 8], tempo: [64, 74], swing: 0.1,
      dark: [[[0, 'm7'], [5, 'm6'], [8, 'maj7'], [7, '7']]], inst: { keys: 'piano', lead: 'piano', bass: 'upright' } },
    mexico: { tempo: [78, 90], swing: 0.1, comp: 'roll',
      bright: [[[0, '6'], [7, '7'], [7, '7'], [0, '6']]], dark: [[[0, 'm6'], [5, 'm6'], [7, '7'], [0, 'm6']]],
      kicks: ['x.....x.x.......'], inst: { keys: 'piano', lead: 'nylon', bass: 'upright' } },
    victorian: { scale: MAJ, tempo: [62, 72], swing: 0,
      bright: [[[0, 'add9'], [9, 'm7'], [5, 'add9'], [7, '7']]], dark: [[[0, 'm7'], [8, 'maj7'], [5, 'm7'], [7, '7']]],
      kicks: ['x.......x.......'], inst: { keys: 'piano', lead: 'piano', bass: 'upright' } },
    dungeon: { scale: MIN, tempo: [60, 68], swing: 0,
      dark: [[[0, 'madd9'], [8, 'maj7'], [10, 'add9'], [0, 'madd9']]], kicks: ['x.........x.....'],
      inst: { keys: 'epiano', lead: 'vibes', bass: 'upright' } },
  };
  // what a style plays for a mood: its pool of loops and its scale (the plain lounge's when it has none)
  const poolOf = (st, dark) => (dark ? st.dark || st.bright : st.bright || st.dark);
  const scaleOf = (st, dark) => (Array.isArray(st.scale) ? st.scale : st.scale?.[dark ? 'dark' : 'bright']) || PENT[dark ? 'dark' : 'bright'];

  // style: a name from STYLES, or nothing for the plain lounge (whose songs are the same as before styles)
  function makeSong(seed, mood, style) {
    const r = rng(seed);
    const st = STYLES[style];
    // a style with loops for one mood only plays in that mood (Japan is always minor, country always major)
    const dark = st ? (mood < 0.5 ? !!st.dark : !st.bright) : mood < 0.5;
    const pool = st ? poolOf(st, dark) : dark ? DARK : BRIGHT;
    const a = Math.floor(r() * pool.length);
    let b = pool.length > 1 ? Math.floor(r() * (pool.length - 1)) : 0;
    if (pool.length > 1 && b >= a) b++;
    const kicks = st?.kicks || KICKS;
    const song = {
      seed, dark, key: Math.floor(r() * 12),
      progs: { A: pool[a], B: pool[b] },
      kick: { A: pick(r, kicks), B: pick(r, kicks) },
    };
    if (st) {
      song.style = style;
      song.scale = scaleOf(st, dark);
      song.tempo = Math.round(st.tempo[0] + r() * (st.tempo[1] - st.tempo[0]));
      song.swing = st.swing;
    }
    return song;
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
    const sc = song.scale || PENT[song.dark ? 'dark' : 'bright'];
    const base = 57 + ((song.key - 9) % 12 + 12) % 12; // the tonic between A3 and G#4
    return base + sc[deg % sc.length] + 12 * Math.floor(deg / sc.length);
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

    // Keys: a held chord, or a chord and a softer push before the bar line; a style may play them its way.
    const style = STYLES[song.style] || {};
    const comps = [[[0, 16, 1]], [[0, 10, 1], [10, 6, 0.7]], [[0, 6, 1], [6, 4, 0.55], [10, 6, 0.8]]];
    const ways = {
      skank: [[4, 2, 0.9], [12, 2, 0.9]].concat(busy > 0.5 ? [[6, 1, 0.5], [14, 1, 0.5]] : []),
      bossa: [[0, 3, 1], [3, 3, 0.75], [6, 4, 0.85], [10, 2, 0.7], [12, 4, 0.8]],
      marcato: [[0, 3, 1], [4, 3, 0.75], [8, 3, 0.9], [12, 3, 0.75]],
    };
    const comp = drums ? ways[style.comp] || comps[Math.min(2, Math.floor(r() * (1 + busy * 2.5)))] : comps[0];
    const spread = style.comp === 'roll' ? 0.035 : 0.014;
    for (const [st, du, vm] of comp)
      voicing.forEach((note, i) => add('keys', st, note, 0.5 * vm * (0.9 + 0.2 * r()), du, { off: i * spread }));

    if (drums) {
      const bn = bassNote(chord.root);
      add('bass', 0, bn, 0.85, 7);
      if (r() < 0.35 + busy * 0.45) add('bass', pick(r, [7, 10]), r() < 0.5 ? bn : (bn + 7 > 47 ? bn - 5 : bn + 7), 0.6, 4);
      if (r() < busy * 0.7) { const nb = bassNote(next.root); add('bass', 14, nb + (r() < 0.5 ? -1 : 1), 0.5, 2); }

      const kick = song.kick[s.name];
      for (let i = 0; i < 16; i++) if (kick[i] === 'x') add('kick', i, 0, i === 0 ? 1 : 0.8, 4);
      if (last && r() < 0.5) add('kick', 15, 0, 0.6, 2);
      if (style.snare === undefined) { add('snare', 4, 0, 0.8, 4); add('snare', 12, 0, 0.85, 4); }
      else for (const i of style.snare.split(' ').filter(Boolean)) add('snare', +i, 0, 0.8, 4);
      for (const [drum, pat] of Object.entries(style.perc || {}))
        for (let i = 0; i < 16; i++) if (pat[i] !== '.') add(drum, i, 0, pat[i] === 'X' ? 0.5 : 0.32, 1);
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

  const api = { rng, hash, makeSong, section, chordAt, voice, bar, leadNote, TYPES, PENT, FORM_LEN, NAMES, STYLES };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Music = api;
})(this);
