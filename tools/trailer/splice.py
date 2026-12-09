"""Put new scenes into the base trailer and write the finished file.

Each insert goes in before a base-trailer frame `at` (always a scene cut, a multiple of 277 frames from the
others) and brings two scenes, 554 frames. The music gets the 32 beats just before `at` once more, so it stays on
the beat: the repeat starts with a 15 ms crossfade, and ends exactly where the original carries on, so the second
seam needs none. Pick `at` where the 32 beats before it are the same kind of music as what follows them (the
soundtrack has a full groove through Molten for Discord, thins for Hourglass's room and drops to a breakdown for
its close-up). The scene after the insert opened in the colour of the scene before it; its first frames are
turned from the insert's colour back to their own."""
import os, subprocess
from pathlib import Path
import numpy as np, cv2
from footage import FPS, BPM, SCENE, W, H, stream, hex_rgb, lab_dir, recolor, smooth

SR = 48000
TINT = 10                       # frames the scene after an insert takes to go from the insert's colour to its own

def splice(base, out, inserts, crf=22):
    """inserts: [{'at': frame, 'scenes': [dir, dir], 'accent': '#rrggbb', 'beats': 32}], frames named *_###.png."""
    inserts = sorted(inserts, key=lambda i: i['at'])
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(base), '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    a = np.frombuffer(p.stdout, np.float32).reshape(-1, 2)
    parts, last = [], 0
    for ins in inserts:
        ta = round(ins['at'] / FPS * SR); L = round(ins.get('beats', 32) * 60 / BPM * SR); xf = round(.015 * SR)
        rep = a[ta - L:ta].copy(); t = np.linspace(0, np.pi / 2, xf)[:, None]
        rep[:xf] = rep[:xf] * np.sin(t) + a[ta:ta + xf] * np.cos(t)
        parts += [a[last:ta], rep]; last = ta
    parts.append(a[last:])
    out = Path(out); audio = out.with_suffix('.f32')
    np.concatenate(parts).astype(np.float32).tofile(audio)
    tmp = out.with_name(out.stem + '.part.mp4')
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', str(audio),
                            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-profile:v', 'high',
                            '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(tmp)], stdin=subprocess.PIPE)
    at = {i['at']: i for i in inserts}; tint = {}
    for i, f in enumerate(stream(base)):
        if i in at:
            for d in at[i]['scenes']:
                for k in range(SCENE): enc.stdin.write(cv2.imread(str(Path(d) / f'{Path(d).name[0]}_{k:03d}.png')).tobytes())
            tint = {'from': i, 'd': lab_dir(hex_rgb(at[i]['accent']))}
        if tint and i - tint['from'] < TINT + 1:
            k = smooth((i - tint['from']) / TINT)
            f = (f.astype(np.float32) * k + recolor(f, tint['d']).astype(np.float32) * (1 - k)).astype(np.uint8)
        enc.stdin.write(np.ascontiguousarray(f).tobytes())
    enc.stdin.close(); enc.wait(); audio.unlink()
    if enc.returncode != 0: raise SystemExit('ffmpeg could not encode the trailer')
    os.replace(tmp, out)
