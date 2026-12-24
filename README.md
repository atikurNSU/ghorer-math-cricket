# ঘরের মাঠ ক্রিকেট (Ghorer Math Cricket)

A first-person 3D cricket batting game in Bangla that runs in the browser. Stand in front of a webcam and swing a real stick: the game tracks your body and the stick, and turns the swing into a shot. No camera? Play with touch, mouse or keyboard.

**[▶ Play in your browser](https://atikurnsu.github.io/ghorer-math-cricket/)**

![Main menu in the floodlit stadium](docs/menu.jpg)

![Facing a fast bowler, with the pitch marker, scoreboard and field map](docs/bowling.jpg)

## Features

- **Your stick is the bat.** Body pose and stick tracking work out the timing, direction, power and loft of each swing.
- **Animated 3D stadium** with crowd, floodlights, big screen, bowler run-ups and fielders. The sky follows your local time: day, dusk or night.
- **Three modes:** run chase (2, 5, 10 or 20 overs), eight challenges, and net practice.
- **Six bowlers**, fast, medium and spin, over three difficulty levels.
- **Real match situations:** powerplay fields, wides, no-balls and free hits, catches, run-outs and risky extra runs.
- **Rhythm meter (ছন্দ):** good timing fills it, and a full meter powers up the bat for six balls.
- **Bangla commentary** as text, or spoken if the device has a Bangla voice.
- **Saved progress:** unfinished matches and records are kept in the browser.

## Run it locally

There is nothing to install or build, but the game needs a local web server because browsers block the camera model when `index.html` is opened directly as a file.

```bash
python3 -m http.server 8000
```

Run that in this folder, then open <http://localhost:8000>. Any static file server works.

The camera works only on `localhost` or over HTTPS. The browser must support WebGL.

## Controls

| Action | Camera | Touch or mouse | Keyboard |
| --- | --- | --- | --- |
| Straight drive | Swing down and through | Drag up | `↑` |
| Side shots | Swing across | Drag left or right | `←` `→` |
| Defend | Hold the stick down | Tap | `↓` |
| Hit harder | Swing faster | Drag faster | Hold `Shift` |
| Extra run | Jog on the spot | Red button | `Space` or `R` |
| Pause | Pause button | Pause button | `P` or `Esc` |

For camera play, put the camera at chest height and stand 1.5 to 2 metres back, so that everything from your head to your waist and the whole stick is visible. Keep people and breakable things out of reach.

## Privacy

Camera frames are processed on your device and are never uploaded. The only outside request the page makes is to Google Fonts for the Bangla typeface.

## Project structure

```
index.html            Page, menus, HUD and styles
js/
  main.js             Game flow, input, scoreboard and field map
  world.js            3D stadium, players, camera and animation
  cricket.js          Rules, bowling, ball physics, fielding and challenges
  batting.js          Swing and jogging detection from tracked motion
  tracker.js          Webcam capture and preview
  pose-worker.js      Pose and stick detection in a Web Worker
  sound.js            Sound effects
  talk.js             Bangla commentary
vendor/               Bundled third-party libraries and pose model
```

## Built with

Plain JavaScript, HTML and CSS, with [Three.js](https://threejs.org) (MIT) for 3D and [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) (Apache-2.0) for body tracking. Both are bundled in `vendor/`.

## License

The game code is under the [MIT License](LICENSE). The libraries in `vendor/` keep their own licenses, listed in [vendor/LICENSES.txt](vendor/LICENSES.txt).
