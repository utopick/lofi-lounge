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
