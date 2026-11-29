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

The view at the top is a lounge at night, put together from the pixel-art sprites in `img/atlas.png`. Each
new song lays the room out a little differently (what stands on the cabinet, what fills its cubbies, where the
pouf, the bench and the plants go). While the music plays, the record turns at the tempo, the TV shows a lake,
a game or the weather depending on the knobs, the receiver's meters follow the mix, the lamp pulses with the
kick, windows light up across the city with each chord, and the cat sleeps on the pouf while the music is off,
wakes when it starts, grooms itself, and now and then jumps down for a walk that keeps time with the music (a
trot when it's busy). When the music stops it walks home and curls up again. The sky turns from night to dusk as the mood gets brighter, and the
rain on the glass follows the rain knob. When the room is wider than the screen, the camera drifts across it,
and you can drag to look around. Tapping the room plays a note of the song's scale on the melody sound, higher
further right and louder further up, landing on the next sixteenth so it stays in time; tapping the cat makes it
pounce.

Two to four instruments stand in the room (a drum kit, a keyboard, a guitar, a bass, and sometimes a kalimba on
the cabinet), different with every song. Tapping one opens it from the front, big, and you can play it with your
fingers: the keyboard's keys play the keys sound, the guitar's and the bass's strings play the note at the fret
you touch (the guitar's body strums the chord that is playing, the bass's body plays its root), the drum kit's
kick, snare, toms, hi-hat and crash are all live, and the kalimba's tines play the song's scale, lowest in the
middle and rising outwards as on a real one. Close goes back to the room.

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
