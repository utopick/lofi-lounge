"""Opens the page in headless Chrome at phone size, plays for a few seconds, and checks that bars go by, the samples
load and the console stays clean. Needs selenium: python3 tests/smoke.py [screenshot.png]"""
import functools, http.server, os, sys, threading, time
from selenium import webdriver
from selenium.webdriver.common.by import By

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
handler.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()

opt = webdriver.ChromeOptions()
for a in ['--headless=new', '--window-size=390,844', '--mute-audio', '--autoplay-policy=no-user-gesture-required']:
    opt.add_argument(a)
opt.set_capability('goog:loggingPrefs', {'browser': 'ALL'})
d = webdriver.Chrome(options=opt)
try:
    d.get('http://127.0.0.1:%d/index.html' % srv.server_address[1])
    d.execute_script('localStorage.clear()')
    d.refresh()
    d.find_element(By.ID, 'play').click()
    for _ in range(60):
        if d.execute_script('return lofi.clock.on'): break
        time.sleep(0.25)
    time.sleep(7)
    n = d.execute_script('return lofi.clock.n')
    loaded = d.execute_script('return Object.keys(lofi.sets).sort()')
    d.find_element(By.ID, 'scene').click()
    d.find_element(By.ID, 'new').click()
    time.sleep(1)
    # a regional style: its tempo, swing and sounds arrive, and the bars go on
    d.execute_script("const s = document.getElementById('style'); s.value = 'flamenco'; s.onchange()")
    time.sleep(4)
    style = d.execute_script('return [lofi.song.style, lofi.st.v.tempo, lofi.st.lead, lofi.clock.n, Object.keys(lofi.sets).includes("rim")]')
    print('flamenco:', style)
    assert style[0] == 'flamenco' and 78 <= style[1] <= 92 and style[2] == 'nylon' and style[4], style
    # every instrument opens, and a sweep across its front view finds notes or drums in range
    for inst in ['keyboard', 'guitar', 'bass', 'drums', 'kalimba']:
        d.execute_script('lofi.player.open(arguments[0])', inst)
        time.sleep(0.6)
        hits = d.execute_script("""const c = document.getElementById('playcv').getBoundingClientRect(), out = [];
          for (let x = 2; x < c.width; x += 4) for (let y = 2; y < c.height; y += 6) { const h = lofi.player.hitTest(x, y); if (h) out.push(h.note ?? h.part ?? 'strum'); }
          return [...new Set(out)];""")
        notes = [h for h in hits if isinstance(h, (int, float))]
        print(inst, len(hits), 'targets', (min(notes), max(notes)) if notes else hits)
        want = {'keyboard': 25, 'guitar': 30, 'bass': 20, 'drums': 6, 'kalimba': 15}[inst]
        assert len(hits) >= want, (inst, hits)
        assert all(21 <= n <= 108 for n in notes), (inst, notes)
        if len(sys.argv) > 2: d.save_screenshot(sys.argv[2] + '_' + inst + '.png')
    d.execute_script('lofi.player.close()')
    # the girl moves through her four poses, and the room always has the kalimba, the keyboard and the bass
    poses = [d.execute_script('lofi.scene.nextPose(); return lofi.scene.girl.pose') for _ in range(4)]
    assert sorted(poses) == ['floor', 'pouf', 'read', 'tv'], poses
    inst = d.execute_script('return lofi.scene.items.filter(i => i.inst).map(i => i.n)')
    assert {'kalimba', 'keyboard', 'bass'} <= set(inst), inst
    assert len(inst) == len(set(inst)), inst
    opened = d.execute_script('return Object.keys(lofi.sets)')
    assert {'guitar', 'tom', 'crash'} <= set(opened), opened
    if len(sys.argv) > 1: d.save_screenshot(sys.argv[1])
    errors = [l for l in d.get_log('browser') if l['level'] == 'SEVERE']
    print('bars played:', n, '| sample sets:', loaded)
    assert n >= 1, 'no bar went by'
    assert {'epiano', 'vibes', 'bass', 'hat', 'snare'} - set(loaded) == {'epiano'}, loaded
    assert not errors, errors
    print('ok')
finally:
    d.quit(); srv.shutdown()
