// node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const M = require('../music.js');

test('the same seed and mood give the same song', () => {
  assert.deepStrictEqual(M.makeSong(42, 0.7), M.makeSong(42, 0.7));
  assert.strictEqual(M.makeSong(42, 0.2).dark, true);
  assert.strictEqual(M.makeSong(42, 0.8).dark, false);
});

test('a whole loop of bars stays in range and in key', () => {
  for (const seed of [1, 2, 3, 99, 123456]) for (const mood of [0.2, 0.8]) for (const busy of [0, 0.5, 1]) {
    const song = M.makeSong(seed, mood);
    let prev = null;
    for (let n = 0; n < M.FORM_LEN * 2; n++) {
      const b = M.bar(song, n, busy, prev);
      const tones = M.TYPES[b.chord.type].map(x => (b.chord.root + x) % 12);
      assert.ok(b.voicing.length === 4 && b.voicing[0] >= 50 && b.voicing[0] <= 62, 'voicing low note ' + b.voicing);
      for (let i = 1; i < 4; i++) assert.ok(b.voicing[i] > b.voicing[i - 1], 'ascending');
      for (const v of b.voicing) assert.ok(tones.includes(v % 12), 'chord tone');
      if (prev) assert.ok(b.voicing.reduce((s, x, i) => s + Math.abs(x - prev[i]), 0) <= 16, 'smooth voice leading');
      for (const e of b.events) {
        assert.ok(Number.isInteger(e.step) && e.step >= 0 && e.step < 16, 'step ' + e.step);
        assert.ok(e.vel > 0 && e.vel <= 1 && e.dur > 0 && Number.isFinite(e.note));
        if (e.part === 'bass') assert.ok(e.note >= 28 && e.note <= 47, 'bass ' + e.note);
        if (e.part === 'lead') {
          const sc = M.PENT[song.dark ? 'dark' : 'bright'];
          assert.ok(sc.includes(((e.note - song.key) % 12 + 12) % 12), 'lead in scale');
          assert.ok(e.note >= 60 && e.note <= 96, 'lead ' + e.note);
        }
      }
      const sec = b.section.name;
      const drums = b.events.some(e => e.part === 'kick');
      assert.strictEqual(drums, sec === 'A' || sec === 'B', 'drums only in A and B');
      prev = b.voicing;
    }
  }
});

test('the plain lounge is the same with no style as before styles', () => {
  const song = M.makeSong(7, 0.7);
  assert.strictEqual(song.style, undefined);
  assert.strictEqual(song.scale, undefined);
  assert.deepStrictEqual(Object.keys(song), ['seed', 'dark', 'key', 'progs', 'kick']);
});

test('every regional style stays in range, in its scale, on its chords and in its tempo', () => {
  const drums = ['kick', 'snare', 'hat', 'openhat', 'ghost', 'rim', 'shaker'];
  for (const [name, st] of Object.entries(M.STYLES)) for (const seed of [1, 2, 99]) for (const mood of [0.2, 0.8]) {
    const song = M.makeSong(seed, mood, name);
    assert.strictEqual(song.style, name);
    assert.ok(song.tempo >= st.tempo[0] && song.tempo <= st.tempo[1] && song.tempo >= 60 && song.tempo <= 95, name + ' tempo');
    assert.ok(song.swing >= 0 && song.swing <= 1, name + ' swing');
    for (const k of Object.values(song.kick)) assert.ok(/^[x.]{16}$/.test(k), name + ' kick ' + k);
    for (const pat of Object.values(st.perc || {})) assert.ok(/^[xX.]{16}$/.test(pat), name + ' perc ' + pat);
    for (const v of Object.values(st.inst || {})) assert.ok(['rhodes', 'epiano', 'piano', 'vibes', 'nylon', 'bass', 'upright'].includes(v), name + ' inst ' + v);
    let prev = null;
    for (let n = 0; n < M.FORM_LEN * 2; n++) for (const busy of [0, 1]) {
      const b = M.bar(song, n, busy, prev);
      const tones = M.TYPES[b.chord.type].map(x => (b.chord.root + x) % 12);
      assert.ok(b.voicing.length === 4 && b.voicing[0] >= 50 && b.voicing[0] <= 62, name + ' voicing ' + b.voicing);
      for (const v of b.voicing) assert.ok(tones.includes(v % 12), name + ' chord tone');
      for (const e of b.events) {
        assert.ok(Number.isInteger(e.step) && e.step >= 0 && e.step < 16, name + ' step ' + e.step);
        assert.ok(e.vel > 0 && e.vel <= 1 && e.dur > 0 && Number.isFinite(e.note));
        if (e.part === 'lead') {
          assert.ok(song.scale.includes(((e.note - song.key) % 12 + 12) % 12), name + ' lead in scale');
          assert.ok(e.note >= 57 && e.note <= 96, name + ' lead ' + e.note);
        }
        if (!['keys', 'bass', 'lead'].includes(e.part)) assert.ok(drums.includes(e.part), name + ' drum ' + e.part);
      }
      if (busy) prev = b.voicing;
    }
  }
});
