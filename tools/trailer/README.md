# The trailer

`assets/trailer/glassware-trailer.mp4`, the video on the landing page. This folder rebuilds it and holds what's
known about how it's put together, so the next change starts here instead of from the video.

```
python3 tools/trailer/build.py              # rebuild it in the work folder (prints where)
python3 tools/trailer/build.py --install    # ...and put it in assets/trailer/, then run python3 tools/pages.py
```

It needs the trailer tools' lock (`pip install --require-hashes -r tools/requirements-trailer.txt`: the usual tools
plus OpenCV), ffmpeg and the test browser (`cd tools && npm ci`). A full build takes about 10 minutes; every step
keeps its output in the work folder and is skipped next time, so changing one scene only redoes that scene.

## What's here

| file | what it does |
|---|---|
| `build.py` | fetches the base trailer from git, runs each added script's steps, splices, encodes. `INSERTS` lists the scripts added and where |
| `scenes.json` | every scene of the current trailer: first and last frame, room or close-up, which script, the music under it |
| `footage.py` | exact frames in and out (OpenCV's own seeking lands on the wrong frame), cut finding, the recolour |
| `room.py` | a room shot for a script, from another script's room footage |
| `close.py` | a close-up for a script, from another script's close-up footage, the monitor tracked through the fly-in |
| `splice.py` | puts the new scenes in, repeats the music on the beat, turns the next scene's first frames to its own colour |
| `etch/clip.py` | Etch's stand-in clip: a dance show with people where the demo captions expect them |
| `etch/drive.js` | drives Etch's real panel in the test browser (`shot.js --drive`), one exact frame at a time |

## The three trailers

All three are in git; pull any of them out with `git show <commit>:assets/trailer/glassware-trailer.mp4 > old.mp4`.

| commit | trailer |
|---|---|
| `8704403` | the first one |
| `902f3da` | the room, each script's real panel, the groovier soundtrack (2:50). **The base `build.py` starts from** |
| `55adfea` | with Etch (3:09): the base plus `INSERTS` |

The tools that made the first two (the room render, the camera moves, the soundtrack) weren't kept. Everything
since is made from the base trailer's own footage, so a new scene can be anything the footage already has: a room,
a close-up, a colour, a panel, a page on the monitor. A new camera move or a different room can't be made here.

## How it's put together

- 1280 × 720, 30 fps. The soundtrack is 104 BPM. Every script scene is **277 frames: 16 beats**, and every cut
  lands on the same beat of the bar. Most scripts get a room shot, then a close-up (Molten for Discord is the other
  way round). `scenes.json` has every frame number.
- **Every room and close-up is lit by one coloured light**, so a scene can take another script's colour by keeping
  each pixel's lightness and colourfulness and turning only its hue (`footage.recolor`). That's how Etch's scenes
  come from Looking-Glass's room and Kaleidoscope's close-up.
- **Room to room:** a cut. The new room opens in the last room's colour and settles into its own over about 10
  frames, while its panel fades in (frames 1 to 6) and its name card fades in (0 to 6).
- **Room to close-up, close-up to close-up:** a cut to the camera flying in. It moves for 24 frames, then holds still.
- **Close-up to room:** a cut.
- **A script's first scene carries its name card** (bottom left), which fades out over that scene's last 7 frames.
- **Rooms:** the panel sits at (805, 33) at 1.08 × its css size (432 px wide), cut off at the bottom with rounded
  corners and an accent glow; the name card's corner is at (45, 620); the poster on the wall holds the script's icon
  at (352, 208), (384, 194), (384, 230), (352, 246). Clicks show as a white ring that grows and fades over 9 frames,
  with no arrow.
- **Close-ups:** once the camera settles, the screen's corners are (112, 17), (829, 27), (825, 447), (138, 553). It
  works out to 1.70 wide for each 1 high, so a page for it is recorded at 1190 × 700. The mushroom lamp stands in
  front of the screen's bottom-left corner.
- **Music:** a full groove under the script scenes up to the end of Etch's, thinner under Hourglass's room, a breakdown under its
  close-up, a rise into the phones. Added scenes repeat the 32 beats before them, so a new insert belongs where the
  music before and after it is the same kind.

## Adding the next script

1. Pick where it goes: a cut in `scenes.json` (an `at` frame in the base trailer's numbering) where the music
   around it is the same kind, and the base room and close-up its scenes will be made from. Choose ones that don't
   sit next to it, or the same blobs drift by twice in a row.
2. Write its content step, like `etch()` in `build.py`: whatever its panel needs to show something (demo data from
   `tools/seeds/`, a stand-in clip or page), and a `drive.js` that records the panel alone for the room (the
   `room` mode, with the clicks in `events.json`) and a page for the monitor (`close`, 1190 × 700). Record by
   setting each frame's state and taking a screenshot, never in real time, so every frame is exact.
3. Add it to `INSERTS` and `CONTENT` in `build.py`. Then build, and look at frames from both scenes next to the
   scripts around them before anything else.
4. `--install`, `python3 tools/pages.py` (the "Watch the trailer" labels read the new length), update `scenes.json`
   (`tools/check.py` fails if it doesn't add up to the trailer's length), and ship as usual.

To change only Etch's scenes (say its panel changed), delete `<work>/etch/room_panel`, `close_page`, `room` and
`close`, then build again.
