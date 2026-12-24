# Photo-real files

Put finished pictures and video here, with these exact names. The site finds them by itself when it starts or is built.

| File | What it is | Shown |
|---|---|---|
| `tower.jpg` | end frame, made real | the page where visitors pick a floor |
| `flight.mp4` | video from the start frame to the end frame | once, as the opening. Needs `tower.jpg` too |
| `room-09-1.jpg` | floor 09, first room of its tour in `src/data/tour.js` | when that room is entered |

`.png` and `.webp` also work for pictures. Everything must be 16:9 and keep the camera of the exported frame, because the
floors that light up are drawn from the 3D model on top of the picture. Anything missing falls back to live 3D.

To export frames, run the site and open `/?clean=0` (start), `/?clean=1` (end), any value between, `/?clean=play` (the whole flight)
or `/?clean=1&room=09-1` (a room).
Size the browser window to 16:9 first.
