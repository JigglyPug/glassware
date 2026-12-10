"""Check that Kaleidoscope's prompt only goes to the claude.ai tab it opened (and, with --etch, Etch's sync).

    python3 tools/tests/handofftest.py
    python3 tools/tests/handofftest.py --etch

Opens claude.ai pages (stand-ins) with a prompt waiting in Kaleidoscope's storage and checks who takes
it: the tab opened for it (its one-time id in the address) does; a plain claude.ai/new tab you opened
yourself doesn't, nor does a tab with another id, nor one whose prompt has no id (from before tabs had
them) or has expired. The real claude.ai can't be reached from here, so this tests Kaleidoscope's side
of the hand-off only.

It also checks the AniList side when the Claude tab doesn't open or goes away (shot.js --opentab):
- the browser blocks the tab (GM_openInTab gives nothing back, or throws, and so does window.open), for
  a new board, an update of the last board, and Paste/Paste + send: the waiting prompt is cleared, no
  board job is left running, and the status line says Claude couldn't be opened
- the tab opens and you close it before the board comes back: the job ends with a message saying so
  (not a progress bar that runs for 15 minutes), and the waiting prompt is cleared; while the tab is
  still open the job keeps going

And that damaged or out-of-date values in Kaleidoscope's storage never break a page (an uncaught error,
or "undefined"/"NaN"/"[object" on screen):
- a waiting prompt of the wrong shape (not an object, text not text, no time or a time that isn't a
  number, a bad tab id, a board job without its id, an update without its page) is cleared on claude.ai
  and the tab says so; before, one with no time never expired
- a saved board list with junk in it: the panel and the board page use the good board and skip the rest
  (a chat link that isn't on claude.ai is dropped); a list that isn't a list counts as no board
- a running job or past board times that are junk: they're dropped and a new board still starts
- a result from the Claude tab with fields of the wrong kind: the job ends with a plain message, and a
  chat link that isn't on claude.ai gets no button
And that a follow-up keeps the board in step (Follow-up opens the board's chat in a tab tagged for it):
- that tab watches the chat: a reply with edits to the board updates the saved board and says so; a plain answer
  leaves it alone; a reply to "Update board" is left to the update; edits that don't fit leave the board as it was
  and say so
- a tab of the same chat without the follow-up's id watches nothing
With --etch, the same for Etch's sync through a Claude tab (no API key), on a claude.ai stand-in
(fixtures/claude-standin.js) and a Discord stand-in with a real clip (seeds/etch-clip.mp4):
- only the tab opened for it (its one-time id) sends it: each frame sheet goes in once (through the upload button,
  or pasted when there isn't one), the captions come back from the answer (not from Claude's thinking), and the
  waiting sync and the id in the address are cleared; a tab Etch didn't open, one for another sync, or a sync over
  10 minutes old sends nothing; at the usage limit nothing is sent and Etch gets Claude's own words; signed out, the
  sync keeps waiting for the sign-in; a waiting sync of the wrong shape is cleared and nothing is sent
- on the chat site: Sync opens claude.ai/new with a one-time id and the frame sheets and lines waiting; captions that
  come back are kept; a closed tab or the usage limit ends the sync at once with a sentence; signed out, it keeps
  waiting and says to sign in; a blocked tab leaves nothing waiting and says Claude couldn't be opened
Prints "clean" or the problems.
"""
import json, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = os.path.dirname(HERE)   # HERE is the tools folder
sys.path[:0] = [HERE] + [os.path.join(HERE, d) for d in ('lib', 'build', 'tests')]
from screens import CLOCK
from datetime import datetime

NOW = int(datetime.fromisoformat(CLOCK).timestamp() * 1000)
JS = f'{R}/desktop/kaleidoscope/kaleidoscope.user.js'
READ = "(async () => { await new Promise(r => setTimeout(r, 800)); return { left: 'kaleidoscope.handoff' in window.__gm, url: location.href }; })()"

def taken(url, handoff, script=JS):
    seed = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump({'kaleidoscope.handoff': handoff}, seed); seed.close()
    r = subprocess.run(['node', f'{HERE}/lib/shot.js', script, url, '/dev/null', '--clock', CLOCK, '--seed', seed.name, '--eval', READ, '--print'],
                       capture_output=True, text=True, timeout=120)
    os.unlink(seed.name)
    line = next((l for l in r.stdout.splitlines() if l.startswith('EVAL ')), None)
    if not line: raise RuntimeError((r.stderr or r.stdout)[-300:])
    got = json.loads(line[5:])
    return not got['left'], got['url']

ANILIST = 'https://anilist.co/user/JigglyPug/animelist'
BOARD = {'id': 'b1', 'ts': NOW - 3600 * 1000, 'label': 'Recent', 'mode': 'recent', 'user': 'JigglyPug', 'type': 'ANIME',
         'conv': 'https://claude.ai/chat/0b7f3c2e-1d4a-4c55-9e1f-6a2b8c9d0e11', 'html': '<p>board</p>'}
# Opens the panel, presses a Recommend mode (or "Update board"), optionally closes the Claude tab, and reads the result.
SEND = """(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const root = document.querySelector('kaleidoscope-root').shadowRoot, p = root.querySelector('#kaleidoscope-panel');
  const press = () => { if (ACTION === 'update') { const b = [...p.querySelectorAll('button')].find(b => b.textContent.trim() === 'Update board'); if (b) b.click(); return !!b; }
    const b = p.querySelector('.kld-mode'); if (b) b.click(); return !!b; };
  for (let i = 0; i < 20 && !press(); i++) await sleep(250);
  await sleep(ACTION === 'update' ? 4500 : 1500);
  const before = { job: 'kaleidoscope.job' in window.__gm, jobText: (root.querySelector('#kaleidoscope-job') || {}).textContent || '' };
  if (CLOSE) { window.__closeTab(0); await sleep(2500); }
  const st = p.isConnected ? p.querySelector('.kld-status') : null;
  return { before, opened: (window.__opened || []).length, handoff: 'kaleidoscope.handoff' in window.__gm, job: 'kaleidoscope.job' in window.__gm,
    status: st ? st.textContent : '', statusErr: !!(st && /err/.test(st.className)),
    jobText: (root.querySelector('#kaleidoscope-job') || {}).textContent || '', errs: window.__errs };
})()"""

def send(opentab, action='mode', close=False, settings=None, boards=None, script=JS):
    gm = {'kaleidoscope.settings': dict({'claudeMode': 'board'}, **(settings or {}))}
    if boards: gm['kaleidoscope.boards'] = boards
    seed = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump(gm, seed); seed.close()
    js = SEND.replace('ACTION', json.dumps(action)).replace('CLOSE', 'true' if close else 'false')
    r = subprocess.run(['node', f'{HERE}/lib/shot.js', script, ANILIST, '/dev/null', '--cmd', 'Open Kaleidoscope', '--clock', CLOCK,
                        '--seed', seed.name, '--opentab', opentab, '--eval', js, '--print'], capture_output=True, text=True, timeout=120)
    os.unlink(seed.name)
    line = next((l for l in r.stdout.splitlines() if l.startswith('EVAL ')), None)
    if not line: raise RuntimeError((r.stderr or r.stdout)[-300:])
    return json.loads(line[5:])

def run_send(script=JS):
    bad = []
    blocked = [('a new board', 'mode', {}, None), ('an update of the last board', 'update', {}, [BOARD]),
               ('Paste + send', 'mode', {'claudeMode': 'send'}, None), ('Paste only', 'mode', {'claudeMode': 'paste'}, None)]
    from par import ptry
    got = ptry([lambda how=how, a=a, s=s, b=b: send(how, a, settings=s, boards=b, script=script) for how in ('fail', 'throw') for _, a, s, b in blocked]
               + [lambda a=a, b=b, c=c: send('watch', a, close=c, boards=b, script=script) for a, b in (('mode', None), ('update', [BOARD])) for c in (False, True)])
    for how in ('fail', 'throw'):
        for name, action, settings, boards in blocked:
            label = f'{name}, the tab blocked ({"nothing back" if how == "fail" else "it throws"})'
            v = got.pop(0)
            if isinstance(v, RuntimeError): bad.append(f'{label}: could not run: {v}'); continue
            if not v['opened']: bad.append(f'{label}: nothing tried to open Claude (the test didn\'t reach the send)'); continue
            if v['handoff']: bad.append(f'{label}: the prompt was left waiting in storage')
            if v['job']: bad.append(f'{label}: a board job was left running')
            if not v['statusErr'] or not any(w in v['status'] for w in ("couldn't be opened", 'blocked from opening')):
                bad.append(f'{label}: the status line says {v["status"]!r}, not that Claude couldn\'t be opened')
            bad += [f'{label}: uncaught: {e[:120]}' for e in v['errs']]
    for name, action, boards in (('a new board', 'mode', None), ('an update of the last board', 'update', [BOARD])):
        open_, shut = got.pop(0), got.pop(0)
        e = next((x for x in (open_, shut) if isinstance(x, RuntimeError)), None)
        if e: bad.append(f'{name}, the tab closed: could not run: {e}'); continue
        if not open_['job'] or not open_['handoff']: bad.append(f'{name}, the tab still open: the job or the waiting prompt went away ({open_})')
        if not shut['before']['job']: bad.append(f'{name}, the tab closed: no job had started (the test didn\'t reach the send)'); continue
        if shut['job']: bad.append(f'{name}, the tab closed: the job kept running')
        if shut['handoff']: bad.append(f'{name}, the tab closed: the prompt was left waiting in storage')
        if 'closed' not in shut['jobText']: bad.append(f'{name}, the tab closed: the job box says {shut["jobText"]!r}, not that the tab was closed')
        bad += [f'{name}, the tab closed: uncaught: {e[:120]}' for e in open_['errs'] + shut['errs']]
    return bad

GOOD = dict(BOARD, id='b2', snap={'at': NOW - 3600 * 1000, 'e': {'1': ['C', 8, 12, 'Old pick']}})
JUNK_BOARDS = [None, 7, 'x', {'id': 'nohtml'}, {'id': '../../x', 'html': '<p>bad id</p>'},
               dict(GOOD, id='b0', ts='yesterday', label=42, snap={'e': 'gone'}, conv='javascript:alert(1)', type=['MANGA']), GOOD]
BAD = '(undefined|NaN|\\[object)'
PANEL = """(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  await sleep(2500);
  const host = document.querySelector('kaleidoscope-root'), root = host && host.shadowRoot, p = root && root.querySelector('#kaleidoscope-panel');
  const text = root ? root.textContent : '';
  let job = '';
  if (ACTION === 'mode' && p) { p.querySelector('.kld-mode').click(); await sleep(1800); job = (root.querySelector('#kaleidoscope-job') || {}).textContent || ''; }
  if (ACTION === 'result' && p) {
    p.querySelector('.kld-mode').click(); await sleep(1800);
    GM_setValue('kaleidoscope.result', Object.assign({ job: window.__gm['kaleidoscope.job'].id }, RESULT)); await sleep(600);
    const box = root.querySelector('#kaleidoscope-job');
    job = box ? box.textContent : ''; window.__buttons = box ? [...box.querySelectorAll('button')].map(b => b.textContent) : [];
  }
  return { panel: !!p, text, job, buttons: window.__buttons || [], jobKey: 'kaleidoscope.job' in window.__gm,
           follow: !!p && [...p.querySelectorAll('button')].some(b => b.textContent.trim() === 'Follow-up'), errs: window.__errs };
})()"""
CLAUDE = "(async () => { for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 250)); if (i >= 5 && (!('kaleidoscope.handoff' in window.__gm)) && (i >= 20 || /couldn't read/.test(document.body.innerText))) break; } return { left: 'kaleidoscope.handoff' in window.__gm, text: document.body.innerText, errs: window.__errs }; })()"
PAGE = "(async () => { await new Promise(r => setTimeout(r, 2500)); return { frame: !!document.querySelector('iframe'), text: document.body ? document.body.innerText : '', errs: window.__errs }; })()"

def shot(url, gm, js, extra=(), script=JS):
    seed = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump(gm, seed); seed.close()
    r = subprocess.run(['node', f'{HERE}/lib/shot.js', script, url, '/dev/null', '--clock', CLOCK, '--seed', seed.name, '--eval', js, '--print', *extra],
                       capture_output=True, text=True, timeout=120)
    os.unlink(seed.name)
    line = next((l for l in r.stdout.splitlines() if l.startswith('EVAL ')), None)
    if not line: raise RuntimeError((r.stderr or r.stdout)[-300:])
    return json.loads(line[5:])

def run_malformed(script=JS):
    import re
    bad = []
    def look(name, v, *texts):
        for e in v.get('errs', []): bad.append(f'{name}: uncaught: {e[:120]}')
        for t in texts:
            m = re.search(BAD, t or '')
            if m: bad.append(f'{name}: shows {m.group(0)!r}: ...{t[max(0, m.start() - 50):m.end() + 30]!r}')
    tabbed = 'https://claude.ai/new#kaleidoscope-tab=abc123'
    h = lambda **k: dict({'text': 'a prompt', 'ts': NOW, 'tab': 'abc123', 'autoSend': True, 'label': 'Test'}, **k)
    broken = [('not an object', 'garbage'), ('a list', [h()]), ('text that isn\'t text', h(text={'a': 1})),
              ('no time', {k: v for k, v in h().items() if k != 'ts'}), ('a time that isn\'t a number', h(ts=str(NOW))),
              ('a tab id that isn\'t one', h(tab={'id': 'abc123'})), ('a board job without its id', h(capture=True)),
              ('an update without its page', h(capture=True, job='j1', update=True, convId=''))]
    open_ = ['--cmd', 'Open Kaleidoscope', '--opentab', 'watch']
    panel = lambda gm, action='none', result=None: shot(ANILIST, dict({'kaleidoscope.settings': {'claudeMode': 'board'}}, **gm),
        PANEL.replace('ACTION', json.dumps(action)).replace('RESULT', json.dumps(result or {})), open_, script)
    cases = [
        ('saved boards with junk in them', {'kaleidoscope.boards': JUNK_BOARDS}, 'none', None),
        ('saved boards, a bad one last', {'kaleidoscope.boards': JUNK_BOARDS[:-1]}, 'none', None),
        ('saved boards that aren\'t a list', {'kaleidoscope.boards': {'b1': BOARD}}, 'mode', None),
        ('a running job that\'s junk', {'kaleidoscope.job': 'building'}, 'none', None),
        ('a running job with a bad start', {'kaleidoscope.job': {'id': 'j1', 'start': 'now', 'label': 3}}, 'none', None),
        ('past board times that aren\'t an object', {'kaleidoscope.times': [5, 6]}, 'mode', None),
        ('past board times with junk in them', {'kaleidoscope.times': {'recent': [1, 'x', None, -4], 'airing': 'slow'}}, 'mode', None),
        ('a result with fields of the wrong kind', {}, 'result', {'ok': 'yes', 'error': {'msg': 1}, 'conv': 'javascript:alert(1)', 'ms': 'fast'}),
        ('a good result with a bad time', {}, 'result', {'ok': True, 'ms': 'fast', 'conv': 'https://claude.ai/chat/0b7f3c2e-1d4a-4c55-9e1f-6a2b8c9d0e11'}),
    ]
    pages = (('board page, junk around the board', JUNK_BOARDS, True), ('board page, boards that aren\'t a list', 'junk', False))
    from par import ptry
    res = ptry([lambda v=v: shot(tabbed, {'kaleidoscope.handoff': v}, CLAUDE, script=script) for _, v in broken]
               + [lambda: shot(tabbed, {'kaleidoscope.handoff': {k: v for k, v in h().items() if k != 'label'}}, CLAUDE, script=script)]
               + [lambda gm=gm, a=a, r=r: panel(gm, a, r) for _, gm, a, r in cases]
               + [lambda b=b: shot('https://anilist.co/home#kaleidoscope-board=b2', {'kaleidoscope.boards': b}, PAGE, ['--commit'], script) for _, b, _w in pages])
    for name, v in broken:
        label = f'waiting prompt, {name}'
        got = res.pop(0)
        if isinstance(got, RuntimeError): bad.append(f'{label}: could not run: {got}'); continue
        if got['left']: bad.append(f'{label}: it was left in storage')
        if "couldn't read" not in got['text']: bad.append(f'{label}: the tab doesn\'t say the prompt couldn\'t be read')
        look(label, got, got['text'])
    got = res.pop(0)
    if isinstance(got, RuntimeError): bad.append(f'waiting prompt without a label: could not run: {got}')
    else:
        if got['left']: bad.append('waiting prompt without a label: it wasn\'t taken')
        look('waiting prompt without a label', got, got['text'])

    for name, gm, action, result in cases:
        v = res.pop(0)
        if isinstance(v, RuntimeError): bad.append(f'{name}: could not run: {v}'); continue
        if not v['panel']: bad.append(f'{name}: the panel didn\'t open'); continue
        look(name, v, v['text'], v['job'])
        if name.startswith('saved boards with junk') or name.startswith('saved boards, a bad'):
            if 'Last board' not in v['text']: bad.append(f'{name}: the good board isn\'t shown')
        if name == 'saved boards, a bad one last' and v['follow']: bad.append(f'{name}: a chat link that isn\'t on claude.ai got a Follow-up button')
        if name.startswith('a running job') and (v['jobKey'] or 'Building' in v['text']): bad.append(f'{name}: the junk job was kept')
        if action == 'mode' and 'Building your board' not in v['job']: bad.append(f'{name}: no board was started (job box: {v["job"]!r})')
        if name.startswith('a result with fields'):
            if "didn't come back" not in v['job']: bad.append(f'{name}: the job box says {v["job"]!r}')
            if [b for b in v['buttons'] if b.strip() != '×']: bad.append(f'{name}: a chat link that isn\'t on claude.ai got a button ({v["buttons"]})')
    for name, boards, want in pages:
        v = res.pop(0)
        if isinstance(v, RuntimeError): bad.append(f'{name}: could not run: {v}'); continue
        look(name, v, v['text'])
        if v['frame'] != want: bad.append(f'{name}: the board was {"not " if want else ""}shown')
        if not want and "isn't saved" not in v['text']: bad.append(f'{name}: the page doesn\'t say the board isn\'t saved')
    return bad

def run(script=JS):
    h = lambda **k: dict({'text': 'a prompt', 'ts': NOW, 'autoSend': True, 'label': 'Test'}, **k)
    cases = [
        ('the tab opened for it', 'https://claude.ai/new#kaleidoscope-tab=abc123', h(tab='abc123'), True),
        ('a claude.ai/new tab you opened yourself', 'https://claude.ai/new', h(tab='abc123'), False),
        ('a tab opened for another prompt', 'https://claude.ai/new#kaleidoscope-tab=zzz999', h(tab='abc123'), False),
        ('a prompt saved without a tab id', 'https://claude.ai/new', h(), False),
        ('an expired prompt', 'https://claude.ai/new#kaleidoscope-tab=abc123', h(tab='abc123', ts=NOW - 11 * 60 * 1000), False),
    ]
    bad = []
    from par import ptry
    res = ptry([lambda u=u, hh=hh: taken(u, hh, script) for _, u, hh, _w in cases])
    for name, url, handoff, want in cases:
        r = res.pop(0)
        if isinstance(r, RuntimeError): bad.append(f'{name}: could not run: {r}'); continue
        got, after = r
        if got != want: bad.append(f'{name}: the prompt was {"taken" if got else "left waiting"}, it should be {"taken" if want else "left alone"}')
        if want and 'kaleidoscope-tab' in after: bad.append(f'{name}: the one-time id stayed in the address ({after})')
    return bad

# ------------------------------------------------------------------ follow-up
CONV = '0b7f3c2e-1d4a-4c55-9e1f-6a2b8c9d0e11'
# claude.ai's answers, faked before the script starts: your account, and the chat as the test writes it
FAKE_API = """(() => {
  window.__msgs = [{ sender: 'human', text: 'make me a board' }, { sender: 'assistant', text: 'Here is your board.' }];
  const real = window.fetch, json = v => Promise.resolve(new Response(JSON.stringify(v), { status: 200, headers: { 'content-type': 'application/json' } }));
  window.fetch = function (u) {
    const s = String(u && u.url || u);
    if (/\\/api\\/organizations$/.test(s)) return json([{ uuid: '11111111-2222-3333-4444-555555555555', capabilities: ['chat'] }]);
    if (/\\/chat_conversations\\//.test(s)) return json({ chat_messages: window.__msgs });
    return real.apply(this, arguments);
  };
})();"""
FOLLOW_BOARD = dict(BOARD, html='<!DOCTYPE html><html><head><title>Board</title></head><body><p>PICK-ONE</p><p>PICK-TWO</p></body></html>')
EDITS = lambda find, rep: '```json\n' + json.dumps({'edits': [{'find': find, 'replace': rep}]}) + '\n```'
FOLLOW = """(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const html = () => ((window.__gm['kaleidoscope.boards'] || [])[0] || {}).html || '';
  const said = () => (document.getElementById('kaleidoscope-toast') || {}).textContent || '';
  const until = async (fn, ms) => { for (let t = 0; t < ms; t += 300) { if (fn()) return true; await sleep(300); } return false; }; // the page's clock is fixed: count instead
  const say = (human, reply) => { window.__msgs = window.__msgs.concat([{ sender: 'human', text: human }, { sender: 'assistant', text: reply }]); };
  const out = {};
  await sleep(1500);
  say('what is the second pick about?', 'It follows a chef who time travels.');
  await sleep(10000); out.plain = html();
  say('swap the first pick', EDITS1);
  out.editsCame = await until(() => html().includes('PICK-NEW'), 14000); out.editsSaid = said(); out.updated = ((window.__gm['kaleidoscope.boards'] || [])[0] || {}).updated === true;
  say('UPDATE THE BOARD YOU MADE ABOVE (don\\'t rebuild it)', EDITS2);
  await sleep(10000); out.fromUpdate = html();
  say('change it again', EDITS3);
  out.missSaid = await until(() => /didn't fit/.test(said()), 14000); out.miss = html();
  out.errs = window.__errs;
  return out;
})()"""

def run_follow(script=JS):
    bad = []
    init = tempfile.NamedTemporaryFile('w', suffix='.js', delete=False); init.write(FAKE_API); init.close()
    gm = lambda tab: {'kaleidoscope.boards': [FOLLOW_BOARD], 'kaleidoscope.follow': {'tab': 'fol123', 'board': 'b1', 'convId': CONV, 'ts': NOW}}
    js = (FOLLOW.replace('EDITS1', json.dumps(EDITS('PICK-ONE', 'PICK-NEW'))).replace('EDITS2', json.dumps(EDITS('PICK-TWO', 'FROM-UPDATE')))
          .replace('EDITS3', json.dumps(EDITS('NOT-ON-THE-PAGE', 'X'))))
    plain_tab = """(async () => { await new Promise(r => setTimeout(r, 1500));
      window.__msgs = window.__msgs.concat([{ sender: 'human', text: 'swap it' }, { sender: 'assistant', text: EDITS1 }]);
      await new Promise(r => setTimeout(r, 10000)); return { html: ((window.__gm['kaleidoscope.boards'] || [])[0] || {}).html || '', errs: window.__errs }; })()""".replace('EDITS1', json.dumps(EDITS('PICK-ONE', 'PICK-NEW')))
    from par import ptry
    def go(url, js_):
        try: return shot(url, gm('fol123'), js_, ['--init', init.name], script)
        except subprocess.TimeoutExpired: raise RuntimeError('the page took over 2 minutes')
    a, b = ptry([lambda: go(f'https://claude.ai/chat/{CONV}#kaleidoscope-tab=fol123', js), lambda: go(f'https://claude.ai/chat/{CONV}', plain_tab)])
    os.unlink(init.name)
    if isinstance(a, RuntimeError): bad.append(f'follow-up tab: could not run: {a}')
    else:
        if a['plain'] != FOLLOW_BOARD['html']: bad.append('follow-up tab: a plain answer changed the board')
        if not a['editsCame']: bad.append('follow-up tab: a reply with edits didn\'t update the saved board')
        elif not a['updated']: bad.append('follow-up tab: the board was changed but isn\'t marked updated')
        if a['editsCame'] and 'Board updated' not in a['editsSaid']: bad.append(f'follow-up tab: nothing said the board was updated ({a["editsSaid"]!r})')
        if 'FROM-UPDATE' in a['fromUpdate']: bad.append('follow-up tab: it applied a reply to "Update board" too (the update does that)')
        if not a['missSaid']: bad.append('follow-up tab: edits that didn\'t fit weren\'t mentioned')
        if 'X' in a['miss'].replace('<!DOCTYPE', '').replace('html>', ''): bad.append('follow-up tab: edits that didn\'t fit changed the board')
        bad += [f'follow-up tab: uncaught: {e[:120]}' for e in a['errs']]
    if isinstance(b, RuntimeError): bad.append(f'the same chat without the follow-up\'s id: could not run: {b}')
    else:
        if 'PICK-NEW' in b['html']: bad.append('the same chat without the follow-up\'s id: it changed the board')
        bad += [f'the same chat without the follow-up\'s id: uncaught: {e[:120]}' for e in b['errs']]
    return bad

# ---------------------------------------------------------------------------------------------------------- Etch
# Etch syncs through a Claude tab when there's no API key: it saves the sync (its words and frame sheets) and opens
# claude.ai/new with a one-time id, and only that tab sends it and hands the captions back. The real claude.ai can't be
# reached from here, so its page is a stand-in (fixtures/claude-standin.js), and Etch's side runs on a Discord stand-in
# with a real clip (seeds/etch-clip.mp4).
ETCH = f'{R}/desktop/etch/etch.user.js'
STANDIN = f'{HERE}/tests/fixtures/claude-standin.js'
ETCH_READ = """(async () => { const sleep = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < WAIT / 250 && !window.__gm.result; i++) await sleep(250);
  await sleep(500);
  return { result: window.__gm.result || null, left: 'handoff' in window.__gm, told: !!(window.__gm.handoff && window.__gm.handoff.told), url: location.href,
    sent: window.__sent ? { files: window.__sent.files.map(f => f.name), text: window.__sent.text } : null, errs: window.__errs }; })()"""

def etch_sheet():
    import base64, io
    from PIL import Image
    b = io.BytesIO(); Image.new('RGB', (1280, 360), (200, 60, 120)).save(b, 'JPEG', quality=70)
    return base64.b64encode(b.getvalue()).decode()

def etch_claude(url, handoff, mode='ok', wait=40000):
    init = tempfile.NamedTemporaryFile('w', suffix='.js', delete=False)
    init.write(f'window.__CLAUDE_MODE = {json.dumps(mode)};\n' + open(STANDIN, encoding='utf-8').read()); init.close()
    try: return shot(url, {} if handoff is None else {'handoff': handoff}, ETCH_READ.replace('WAIT', str(wait)), ['--init', init.name], ETCH)
    finally: os.unlink(init.name)

TIDY_READ = """(async () => { const sleep = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 160 && !(window.__gm.chats || []).some(c => c.conv === CONV); i++) await sleep(250);
  return { result: window.__gm.result || null, api: window.__api || [], chats: (window.__gm.chats || []).map(c => c.conv), errs: window.__errs }; })()"""

def run_etch_tidy():
    """The chat gets its name, and only Etch's older chats for the same clip are deleted (never the newest, never another
    clip's, never with the setting off)."""
    bad = []
    ORG, NEW = '5d0c1b2a-3e4f-4a5b-8c6d-7e8f9a0b1c2d', '0b7f3c2e-1d4a-4c55-9e1f-6a2b8c9d0e11'
    OLD, OTHER, ELSE = '11111111-2222-4333-8444-555555555555', '66666666-7777-4888-9999-aaaaaaaaaaaa', '77777777-7777-4777-8777-777777777777'
    sheet = etch_sheet()
    hand = {'tab': 'abc123', 'job': 'j1', 'ts': NOW, 'sheets': [sheet], 'text': 'Caption lines:\n1. US WATCHING IN HORROR\n2. USER2',
            'clip': {'name': 'carter.mp4', 'size': 1234}, 'title': 'Etch · carter.mp4 · sync 2'}
    chats = [{'conv': OLD, 'org': ORG, 'name': 'carter.mp4', 'size': 1234, 'ts': NOW - 9e5}, {'conv': OTHER, 'org': ORG, 'name': 'other.mp4', 'size': 99, 'ts': NOW - 9e5},
             {'conv': ELSE, 'org': '99999999-9999-4999-8999-999999999999', 'name': 'carter.mp4', 'size': 1234, 'ts': NOW - 9e5}]
    def go(settings):
        init = tempfile.NamedTemporaryFile('w', suffix='.js', delete=False)
        init.write("window.__CLAUDE_MODE = 'ok';\n" + open(STANDIN, encoding='utf-8').read()); init.close()
        gm = {'handoff': hand, 'chats': chats}
        if settings: gm['settings'] = settings
        try: return shot('https://claude.ai/new#etch-tab=abc123', gm, TIDY_READ.replace('CONV', json.dumps(NEW)), ['--init', init.name], ETCH)
        finally: os.unlink(init.name)
    from par import ptry
    on, off = ptry([lambda: go(None), lambda: go({'tidy': False})])
    for name, v, deletes in (('deleting older chats on', on, [OLD]), ('deleting older chats off', off, [])):
        if isinstance(v, RuntimeError): bad.append(f'{name}: could not run: {v}'); continue
        puts = [a for a in v['api'] if a[0] == 'PUT']
        if not puts or puts[0][1] != NEW or (puts[0][2] or {}).get('name') != hand['title']: bad.append(f'{name}: the chat wasn\'t named {hand["title"]!r} ({puts})')
        dels = [a[1] for a in v['api'] if a[0] == 'DELETE']
        if dels != deletes: bad.append(f'{name}: deleted {dels}, expected {deletes} (only Etch\'s older chats for this clip, in this account)')
        if NEW not in v['chats']: bad.append(f'{name}: the new chat wasn\'t recorded')
        left = [c for c in [OLD, OTHER, ELSE] if c not in deletes]
        if any(c not in v['chats'] for c in left): bad.append(f'{name}: a chat that wasn\'t deleted dropped out of the record ({v["chats"]})')
        bad += [f'{name}: uncaught: {e[:120]}' for e in v['errs']]
    return bad

def run_etch_button():
    """Etch's button opens the panel on Reddit's top bar, clicked with the real mouse where it sits, in line with Reddit's
    icons; alone, and next to Molten for Reddit's button (which wants the same spot)."""
    bad = []
    for name, url in (('alone', 'https://www.reddit.com/'), ('next to Molten for Reddit', 'https://www.reddit.com/#molten')):
        r = subprocess.run(['node', f'{HERE}/lib/shot.js', ETCH, url, '/dev/null', '--cmd', 'none', '--clock', CLOCK,
                            '--init', f'{HERE}/tests/fixtures/reddit-header.js', '--drive', f'{HERE}/tests/etch_button_drive.js'], capture_output=True, text=True, timeout=120)
        line = next((l for l in r.stdout.splitlines() if l.startswith('EVAL ')), None)
        if not line: bad.append(f'the button on Reddit ({name}): could not run: ' + (r.stderr or r.stdout)[-200:]); continue
        v = json.loads(line[5:])
        if not v.get('shown'): bad.append(f'the button on Reddit ({name}): it never showed in the top bar'); continue
        if not v.get('opened'): bad.append(f'the button on Reddit ({name}): a click on it landed on {v.get("top")!r}, and the panel didn\'t open')
        if abs(v.get('off', 0)) > 1: bad.append(f'the button on Reddit ({name}): its middle sits {v["off"]}px off the chat button\'s')
    return bad

def run_etch_claude():
    bad = []
    sheet = etch_sheet()
    good = lambda **k: dict({'tab': 'abc123', 'job': 'j1', 'ts': NOW, 'sheets': [sheet, sheet],
                             'text': 'Caption lines:\n1. Girl in the brown shirt: US WATCHING IN HORROR\n2. Girl in green: USER2'}, **k)
    tagged, plain = 'https://claude.ai/new#etch-tab=abc123', 'https://claude.ai/new'
    taken = [('the tab opened for it', tagged, good(), 'ok'), ('the tab opened for it, with no upload button (images pasted)', tagged, good(), 'noinput')]
    left = [('a claude.ai tab Etch didn\'t open', plain, good()), ('a tab opened for another sync', 'https://claude.ai/new#etch-tab=zzz999', good()),
            ('a sync that waited over 10 minutes', tagged, good(ts=NOW - 11 * 60 * 1000))]
    broken = [('not an object', 'garbage'), ('a list', [good()]), ('frame sheets that aren\'t images', good(sheets=['not base64!'])),
              ('no frame sheets', good(sheets=[])), ('no job id', {k: v for k, v in good().items() if k != 'job'}),
              ('words that aren\'t text', good(text={'a': 1})), ('a time that isn\'t a number', good(ts=str(NOW))), ('a bad tab id', good(tab={'id': 'abc123'}))]
    from par import ptry
    res = ptry([lambda u=u, h=h, m=m: etch_claude(u, h, m) for _, u, h, m in taken]
               + [lambda u=u, h=h: etch_claude(u, h, 'ok', 5000) for _, u, h in left]
               + [lambda: etch_claude(tagged, good(), 'limit', 15000), lambda: etch_claude(tagged, good(), 'signedout', 30000)]
               + [lambda h=h: etch_claude(tagged, h, 'ok', 5000) for _, h in broken])
    def errs(name, v): return [f'{name}: uncaught: {e[:120]}' for e in v['errs']]
    for name, *_ in taken:
        v = res.pop(0)
        if isinstance(v, RuntimeError): bad.append(f'{name}: could not run: {v}'); continue
        r = v['result'] or {}
        if not v['sent']: bad.append(f'{name}: nothing was sent'); continue
        if v['sent']['files'] != ['sheet-1.jpg', 'sheet-2.jpg']: bad.append(f'{name}: the frame sheets went in as {v["sent"]["files"]}, not once each')
        if 'US WATCHING IN HORROR' not in v['sent']['text']: bad.append(f'{name}: the caption lines weren\'t in the message')
        if r.get('ok') is not True or len(r.get('captions') or []) != 2: bad.append(f'{name}: the captions didn\'t come back ({json.dumps(r)[:160]})')
        elif any(c.get('text') == 'DRAFT' for c in r['captions']): bad.append(f'{name}: it took the draft from Claude\'s thinking, not the answer')
        if v['left']: bad.append(f'{name}: the sync was left waiting in storage (a refresh would send it again)')
        if 'etch-tab' in v['url']: bad.append(f'{name}: the one-time id stayed in the address')
        bad += errs(name, v)
    for name, *_ in left:
        v = res.pop(0)
        if isinstance(v, RuntimeError): bad.append(f'{name}: could not run: {v}'); continue
        if v['sent']: bad.append(f'{name}: it sent the sync')
        if v['result']: bad.append(f'{name}: it answered Etch')
        if not v['left']: bad.append(f'{name}: it took the waiting sync')
        bad += errs(name, v)
    lim, out = res.pop(0), res.pop(0)
    if isinstance(lim, RuntimeError): bad.append(f'the usage limit: could not run: {lim}')
    else:
        r = lim['result'] or {}
        if lim['sent']: bad.append('the usage limit: it sent anyway')
        if not (r.get('ok') is False and r.get('limit') is True and 'out of free messages' in (r.get('error') or '')):
            bad.append(f'the usage limit: Etch wasn\'t told, with Claude\'s own words ({json.dumps(r)[:160]})')
        bad += errs('the usage limit', lim)
    if isinstance(out, RuntimeError): bad.append(f'signed out: could not run: {out}')
    else:
        if out['sent']: bad.append('signed out: it sent something')
        if (out['result'] or {}).get('signin') is not True: bad.append('signed out: Etch wasn\'t told to wait for a sign-in')
        if not out['left'] or not out['told']: bad.append('signed out: the sync didn\'t stay waiting for after the sign-in')
        bad += errs('signed out', out)
    for name, h in broken:
        v = res.pop(0); name = 'a waiting sync with ' + name
        if isinstance(v, RuntimeError): bad.append(f'{name}: could not run: {v}'); continue
        if v['sent']: bad.append(f'{name}: it sent something')
        if v['left']: bad.append(f'{name}: it was left in storage, not cleared')
        r = v['result']
        if r and (r.get('ok') is not False or r.get('job') != 'j1'): bad.append(f'{name}: Etch was told something wrong ({json.dumps(r)[:160]})')
        bad += errs(name, v)
    return bad

def etch_side(case, opentab):
    r = subprocess.run(['node', f'{HERE}/lib/shot.js', ETCH, 'https://discord.com/channels/@me', '/dev/null', '--clock', CLOCK, '--opentab', opentab,
                        '--drive', f'{HERE}/tests/etch_handoff_drive.js'], capture_output=True, text=True, timeout=180, env=dict(os.environ, ETCH_CASE=case))
    line = next((l for l in r.stdout.splitlines() if l.startswith('EVAL ')), None)
    if not line: raise RuntimeError((r.stderr or r.stdout)[-300:])
    return json.loads(line[5:])

def run_etch_side():
    bad = []
    cases = [('captions come back', 'result', 'watch'), ('the Claude tab closed first', 'close', 'watch'), ('signed out of Claude', 'signin', 'watch'),
             ('Claude\'s usage limit', 'limit', 'watch'), ('the tab blocked (nothing back)', 'blocked', 'fail'), ('the tab blocked (it throws)', 'blocked', 'throw')]
    from par import ptry
    for (name, case, how), v in zip(cases, ptry([lambda c=c, h=h: etch_side(c, h) for _, c, h in cases])):
        if isinstance(v, RuntimeError): bad.append(f'{name}: could not run: {v}'); continue
        a = v['after']
        bad += [f'{name}: uncaught: {e[:120]}' for e in v['errs']]
        if case == 'blocked':
            if not v['opened']: bad.append(f'{name}: nothing tried to open Claude (the test didn\'t reach Sync)')
            if v['handoff'] or a['handoff'] or a['waiting']: bad.append(f'{name}: the sync was left waiting in storage')
            if a['busy'] or 'couldn\'t be opened' not in a['err']: bad.append(f'{name}: the panel says {a["err"]!r}, not that Claude couldn\'t be opened')
            continue
        if not v['opened'] or not v['opened'][0].startswith('https://claude.ai/new#etch-tab='): bad.append(f'{name}: Claude wasn\'t opened with a one-time id ({v["opened"]})'); continue
        if v['sheets'] < 1 or len(v['lines']) != 3: bad.append(f'{name}: the waiting sync has {v["sheets"]} frame sheets and {len(v["lines"])} of 3 lines')
        if case == 'result':
            if a['captions'] != 2 or a['busy'] or (a['err'] and 'Answer the question' not in a['err']): bad.append(f'{name}: the captions weren\'t kept ({a["captions"]} kept, error {a["err"]!r})')
            if a['handoff'] or a['waiting']: bad.append(f'{name}: the finished sync was left in storage')
            q = v.get('asked') or {}
            if 'Show USER2 as a caption?' not in (q.get('card') or ''): bad.append(f'{name}: the question didn\'t show on its card ({q.get("card")!r})')
            if '3 (description)' not in (q.get('skipped') or ''): bad.append(f'{name}: the line used as context isn\'t listed ({q.get("skipped")!r})')
            if 'Answer the question' not in (q.get('renderErr') or ''): bad.append(f'{name}: Render didn\'t wait for the question ({q.get("renderErr")!r})')
            if not q.get('show') or (q.get('after') or {}).get('asks') != 0 or 'ask' in (q.get('after') or {}).get('statuses', ['ask']):
                bad.append(f'{name}: Show it didn\'t answer the question ({q.get("after")})')
        if case == 'close':
            if a['busy'] or 'closed' not in a['err']: bad.append(f'{name}: the sync didn\'t end with a sentence saying the tab was closed ({a["err"]!r})')
            if a['handoff'] or a['waiting']: bad.append(f'{name}: the sync was left waiting in storage')
        if case == 'signin' and (not a['busy'] or 'Sign in' not in a['stage'] or not a['handoff']):
            bad.append(f'{name}: the sync should keep waiting and say to sign in ({a["stage"]!r})')
        if case == 'limit':
            if a['busy'] or 'usage limit' not in a['err'] or 'out of free messages' not in a['err']: bad.append(f'{name}: the panel says {a["err"]!r}')
            if a['handoff'] or a['waiting']: bad.append(f'{name}: the sync was left waiting in storage')
    return bad

if __name__ == '__main__':
    if '--etch' in sys.argv:
        for title, fn in (('etch hand-off, the claude.ai side', run_etch_claude), ('etch hand-off, the chat site\'s side', run_etch_side), ('etch chat names and tidying', run_etch_tidy), ('etch button on reddit', run_etch_button)):
            bad = fn()
            print(f'== {title}: ' + ('clean' if not bad else f'{len(bad)} problem' + 's' * (len(bad) > 1)))
            for b in bad: print('  ' + b)
        sys.exit(0)
    for title, fn in (('kaleidoscope hand-off', run), ('kaleidoscope hand-off, the Claude tab blocked or closed', run_send),
                      ('kaleidoscope hand-off, damaged storage', run_malformed), ('kaleidoscope follow-up', run_follow)):
        bad = fn(*sys.argv[1:2])
        print(f'== {title}: ' + ('clean' if not bad else f'{len(bad)} problem' + 's' * (len(bad) > 1)))
        for b in bad: print('  ' + b)
