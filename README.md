# Lo-fi Lounge

Lo-fi Lounge plays endless chill lo-fi hip hop in the browser, the kind made for studying: a mellow Rhodes on
jazzy seventh and ninth chords, dusty swung drums, a soft bass, a sparse melody, vinyl crackle and rain. You
steer it with knobs while it plays, and the window at the top is a live view of the lounge that follows the music
and your hands.

![The lounge at night, with the knobs below](docs/screenshot.png)

## Using it

Serve the folder and open it, for example with `python3 -m http.server 8000` and then http://localhost:8000
(the samples are fetched, so it needs http rather than a file opened from disk). Press Play.

Drag a knob up or down to turn it, and double-tap it to put it back. Tempo, swing, warmth (how dark and
saturated the tape is), wobble (wow and flutter), space (reverb), crackle, rain and volume change the sound
right away. Busy and mood change what is written, from the next bar: busy adds hats, ghost notes, bass moves and
melody, and mood switches between bright major chords and sad minor ones. New song picks a new key, chord loops,
beat and melody. The four buttons turn the keys, bass, drums and melody on and off, and the menus choose what
plays each part.

The Style menu plays the lounge in the manner of a place: flamenco, bossa nova, Celtic, Japanese, reggae, tango
and twenty more. Each style brings its own scale for the melody, its chords, its tempo and swing, its beat and
the way the keys play, and it picks the sounds that suit it from the menus. The instruments stay the same.

Tapping the window plays a note of the song's scale on the melody sound, higher further right and louder
further up, and it lands on the next sixteenth so it stays in time. In the view, the city's windows light up
with the chords and the melody, the lamp pulses with the kick, notes rise from the record, the record spins at
the tempo, the rain follows the rain knob and the sky turns from night to sunset as the mood gets brighter.

Settings and the current song are kept in the browser under `lofi-lounge.v1`.

## How it's made

`music.js` writes the music as plain numbers: a song is a key and two four-bar chord loops, and each bar becomes
a list of notes and drum hits on sixteen steps. The song follows the form intro, A, B, A, break, B, and then
starts again. The regional styles are a table in `music.js` (`STYLES`) that `makeSong` and `bar` read; with no
style the songs are exactly the plain lounge's. `index.html` plays those through Web Audio, with a clock that schedules a little ahead, so the
timing holds even when the page is busy. The Rhodes and the kick are synthesized, the other instruments are CC0
recordings in `samples/` (see CREDITS.md), and the rain and crackle are generated noise.

Tests: `node --test tests/` checks the music (chords in key, smooth voice leading, every part in range), and
`python3 tests/smoke.py` plays the page in headless Chrome and checks the console (it needs selenium).
