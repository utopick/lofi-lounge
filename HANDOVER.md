# Handover: regional styles (2026-11-29)

This note is for whoever picks up Lo-fi Lounge next. It explains what the regional styles are, how they reach
Clockscapes, and what is left to do.

## What was done

Lo-fi Lounge plays every song in a regional style if one is given. The styles live in `music.js` as the table
`STYLES`, one entry per place, and they use only the instruments the Lounge already has (the Rhodes, the FM
piano, the upright piano, the vibraphone, the nylon guitar, the two basses and the kit, now with the rim shot).
A style can set:

- the melody's scale (`scale`, one list, or `{ bright, dark }`), which is also what tapping plays;
- its own four-bar chord loops (`bright`, `dark`), written like the plain lounge's, with a few new four-note
  chord types for folk music (`6`, `m6`, `add9`, `madd9`, `sus`, `mmaj7`);
- a tempo range and a swing, which `makeSong` turns into `song.tempo` and `song.swing`;
- its kick patterns, its backbeat (`snare`: the steps, or `''` for none) and extra percussion (`perc`);
- how the keys play the chords (`comp`): reggae's skank, bossa's syncopation, tango's marcato, or a rolled
  strum;
- the sounds it suggests for the keys, melody and bass (`inst`).

A style that has loops for only one mood stays in that mood: Japanese, Persian and tango are always minor,
country and forró always major. `makeSong(seed, mood)` with no style gives exactly the songs it gave before,
and a test checks that.

The page has a Style menu. Picking a style (or New song while one is picked) sets the tempo and swing knobs
and the three instrument menus to what the style suggests, and they can still be changed by hand.

The style names are Clockscapes' region names, on purpose: Clockscapes (TP/clockscapes) copies `music.js` into
its page as `<script id="lounge">`, unchanged except that its global is `LOUNGE` instead of `Music`, and asks
for the style of each city's region. When `music.js` changes, copy it there again (the same rename) and run
Clockscapes' tests.

## Tests

`node --test tests/` checks every style over two whole forms, both moods and two busy settings: tempos in
range, chords in key with smooth four-note voicings, the melody in the style's scale, only drums the Lounge
has. `python3 tests/smoke.py` plays the page, picks Flamenco and checks its tempo, guitar and rim shot.

## What is not done yet

These were left for later, roughly in the order they would help most:

1. Melodic ornaments: grace notes before melody notes for Celtic and Galician music, and small pitch slides
   into notes for Japanese, Arabic, Persian and Indian music (a short `playbackRate` ramp on the sample).
2. Galicia's real 6/8. The bar has 16 steps, so the muiñeira is played straight in 4/4 for now; 6/8 needs
   12-step bars in `bar()` and in the page's clock.
3. Fado's turn from minor to major within a song (its loops end on a major chord, but the melody's scale does
   not follow the chord).
4. Instruments the styles really want and the Lounge doesn't have (a bagpipe, a shakuhachi, an accordion, a
   Portuguese guitar). Clockscapes has some of these recorded; they were left out on purpose for now.
5. The style's chords are not yet checked by ear against each place. The tables were written from the
   old Clockscapes engine's styles (its modes, tempos and percussion) and from the usual progressions of each
   genre; expect to tune them after listening.
