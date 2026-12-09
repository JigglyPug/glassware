"""Rebuild the trailer: the base trailer from git, with every script scene listed in INSERTS added to it.

    python3 tools/trailer/build.py                  build it in the work folder (glassware-trailer.mp4 there)
    python3 tools/trailer/build.py --install        ...and copy it to assets/trailer/ (then run tools/pages.py)
    python3 tools/trailer/build.py --fresh          redo every step instead of reusing what the work folder has
    python3 tools/trailer/build.py --work DIR       use DIR as the work folder (default: glassware-trailer in the temp folder)

Needs the trailer tools' lock (tools/requirements-trailer.txt: the usual tools plus OpenCV), ffmpeg, and the
test browser (cd tools && npm ci). Each step keeps its output in the work folder and is skipped when it's there,
so changing one scene redoes only that scene: delete <work>/<script>/room or close (or pass --fresh).
How the trailer is put together, scene by scene: tools/trailer/README.md and tools/trailer/scenes.json."""
import json, os, shutil, subprocess, sys, tempfile
from multiprocessing import Pool
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE)); sys.path.insert(0, str(HERE.parent))
from footage import REPO, SCENE
import room, close, splice

# The trailer before any scene was added this way: the room-and-panels version, made by tools that weren't kept.
BASE = '902f3da'

# Each script added since. at: the base-trailer frame it goes in before (a scene cut); prev_frame: a frame of the
# scene before it, whose colour its room opens in; room_from / close_from: the base-trailer room and close-up its
# scenes are made from (choose ones that don't sit next to it, so the same blobs don't drift by twice in a row).
INSERTS = [
    dict(script='etch', userscript='desktop/etch/etch.user.js', url='https://discord.com/channels/@me', cmd='Open Etch',
         name='Etch', card="Captions timed to who's on screen", accent='#e8457f', icon='assets/icons/etch.png',
         at=3531, prev_frame=3529, room_from=762, close_from=2700),
]

def say(*a): print('trailer:', *a, flush=True)

def base(work, fresh):
    out = work / 'base.mp4'
    if out.exists() and not fresh: return
    say(f'the base trailer, from {BASE}')
    data = subprocess.run(['git', 'show', f'{BASE}:assets/trailer/glassware-trailer.mp4'], cwd=REPO, capture_output=True, check=True).stdout
    out.write_bytes(data)

def etch(cfg, work, fresh):
    """Etch's clip, then its real panel recorded twice: alone for the room, on a Discord page for the close-up."""
    d = work / 'etch'; pick = d / 'pick' / 'group_dance.mp4'; pick.parent.mkdir(parents=True, exist_ok=True)
    if fresh or not pick.exists():
        say('etch: drawing the clip')
        subprocess.run([sys.executable, str(HERE / 'etch/clip.py'), str(pick)], check=True)
    seed = json.loads((REPO / 'tools/seeds/etch.json').read_text())
    seed['job']['size'] = pick.stat().st_size          # Etch keeps a synced job only for the same file (name and size)
    (d / 'seed.json').write_text(json.dumps(seed))
    sys.path.insert(0, str(REPO / 'tools')); from screens import CLOCK
    env = dict(os.environ, ETCH_SCRIPT=str(REPO / cfg['userscript']), ETCH_SEED=str(d / 'seed.json'), ETCH_CLIP=str(pick))
    for mode, size in (('room', ['--vh', '3000']), ('close', ['--vw', '1190', '--vh', '700'])):
        out = d / f'{mode}_panel' if mode == 'room' else d / 'close_page'
        if not fresh and (out / f'f_{SCENE - 1:03d}.png').exists(): continue
        say(f'etch: recording the panel for the {mode}')
        shutil.rmtree(out, ignore_errors=True)
        r = subprocess.run(['node', 'tools/lib/shot.js', cfg['userscript'], cfg['url'], os.devnull, '--cmd', cfg['cmd'], '--clock', CLOCK,
                            '--theme', 'dark', *size, '--seed', str(d / 'seed.json'), '--pick', str(pick), '--drive', str(HERE / 'etch/drive.js')],
                           cwd=REPO, env=dict(env, ETCH_MODE=mode, ETCH_OUT=str(out)), capture_output=True, text=True)
        if not (out / f'f_{SCENE - 1:03d}.png').exists():
            raise SystemExit(f'the {mode} recording stopped early:\n' + (r.stderr or r.stdout)[-2000:])

CONTENT = {'etch': etch}

def _work(job):
    kind, cfg, work, frames = job
    (room if kind == 'room' else close).render(cfg, work, frames)

def scenes(cfg, work, fresh, jobs):
    for kind in ('room', 'close'):
        out = work / cfg['script'] / kind; pre = kind[0]
        if fresh: shutil.rmtree(out, ignore_errors=True)
        todo = [f for f in range(SCENE) if not (out / f'{pre}_{f:03d}.png').exists()]
        if not todo: continue
        say(f"{cfg['script']}: the {kind} ({len(todo)} frames)")
        if kind == 'close': close.Close(cfg, work)       # tracks the fly-in once, before the workers start
        with Pool(jobs) as p: p.map(_work, [(kind, cfg, work, todo[k::jobs]) for k in range(jobs)])

def main(args):
    work = Path(args[args.index('--work') + 1]) if '--work' in args else Path(tempfile.gettempdir()) / 'glassware-trailer'
    work.mkdir(parents=True, exist_ok=True); fresh = '--fresh' in args
    jobs = int(os.environ.get('GLASSWARE_JOBS', max(1, min(4, (os.cpu_count() or 2) - 1))))
    base(work, fresh)
    for cfg in INSERTS:
        CONTENT[cfg['script']](cfg, work, fresh)
        scenes(cfg, work, fresh, jobs)
    out = work / 'glassware-trailer.mp4'
    say('splicing and encoding')
    splice.splice(work / 'base.mp4', out, [dict(at=c['at'], accent=c['accent'],
                  scenes=[work / c['script'] / 'room', work / c['script'] / 'close']) for c in INSERTS])
    say(f'wrote {out}')
    if '--install' in args:
        shutil.copyfile(out, REPO / 'assets/trailer/glassware-trailer.mp4')
        say('copied to assets/trailer/glassware-trailer.mp4: run python3 tools/pages.py next')

if __name__ == '__main__':
    main(sys.argv[1:])
