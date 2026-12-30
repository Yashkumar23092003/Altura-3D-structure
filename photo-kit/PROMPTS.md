# Altura photo kit: what to generate, in order

The numbered files are exported from the 3D site. Always give the tool the exported frame as the **image to edit**, never a text prompt alone. That is what keeps the tower's shape.

## 1. Start photo
- Input: `1-start-frame.png`
- Any image model that edits an existing picture. Output 16:9, highest resolution offered.

> Turn this 3D render into a real aerial drone photograph. Keep the camera, framing and perspective exactly the same. Keep the tower's outline, position, height, number of floors, floor lines, stepped corners, recessed centre, low podium and vertical-fin crown exactly as they are. Do not add, remove or move any building, road or the elevated metro viaduct. Make the materials real: clear glass with thin dark mullions, brushed bronze floor bands and fins, warm office lighting inside. Make the surrounding blocks real mid-rise Mumbai apartment buildings with weathered painted concrete, balconies and flat roofs with water tanks. Make the trees real rain trees and the roads real asphalt with a little traffic. Dusk after a clear day, soft low sun from the left, long shadows, light haze. Natural colour, no text, no logos, no people close up.

## 2. End photo
- Inputs: `2-end-frame.png` to edit, plus your finished **start photo** as the style reference.

> Turn this 3D render into a real drone photograph of the same place as the reference photo, taken seconds later. Use the same materials, light, weather and neighbouring buildings as the reference. Keep the camera, framing and perspective of the render exactly the same. Keep the tower's outline, position, height, number of floors, floor lines, stepped corners, recessed centre, podium and vertical-fin crown exactly as they are. Keep the metro viaduct and road where they are. Distant hazy Mumbai skyline, peach horizon fading to blue. No text, no logos.

**Check before going on.** Lay the photo over `2-end-frame.png`. If the roof line or a floor line has moved, generate again. The floors that light up on the site are drawn from the 3D model, so a shifted tower will look wrong.

## 3. The flight
- Inputs: start photo as **first frame**, end photo as **last frame**, and `3-flight-guide.mp4` as the **motion reference** where the tool accepts one.
- 16:9, about 7 seconds, 1080p, no sound. If the tool only offers 5 or 10 seconds, choose 5.

> One continuous smooth drone shot. The camera starts high above the tower, looking down, and descends in a gentle arc to a level view of its front. Follow the camera path of the reference video. The buildings stay rigid and unchanged. Only cars move, slowly. No cuts, no zoom jumps, no warping.

## 4. Rooms (optional)
- Input: one `room-…png` at a time.

> Turn this 3D render into a real interior photograph. Keep the camera, room shape, windows, columns and the position of every piece of furniture exactly the same. Real walnut panelling, honed stone floor, wool rug, upholstered seating, brushed bronze pendants, a backlit onyx wall panel, warm evening light, dusk outside the windows. Architectural interior photography, natural colour, no text, no people.

## 5. Put them in the site
Save them in `src/photos/` inside the project folder with exactly these names:

| Finished file | Name |
|---|---|
| End photo | `tower.jpg` |
| Flight video | `flight.mp4` |
| Entrance lobby | `room-G-1.jpg` |
| Banquet hall | `room-02-1.jpg` |
| Office on floor 9 | `room-09-1.jpg` |

The start photo is only needed to make the video. If `npm run dev` is already running, restart it. Rooms without a photo stay in live 3D.

These pictures will show an **assumed** facade and finishes. Replace them once the architect's elevation is available.
