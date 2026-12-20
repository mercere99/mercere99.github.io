# Herding Cats

Get Mochi and her friends onto the green paw rug at the same time. A cat counts when its center is on the rug. There’s no clock. The cats have their own ideas.

Open [index.html](index.html) or serve this folder with `python3 -m http.server 8071 --bind 127.0.0.1` and visit [the local game](http://127.0.0.1:8071/). The served version gives the most accurate cat colors. Browsers that restrict pixel access to local files use a simpler recoloring effect. GitHub Pages can serve this folder as-is at `/Games/HerdingCats/`. There’s no install, build step, backend, or external asset request.

## Playing

- Tap **Full screen** on a phone, use the gold corners beside Pause, or press **F**. On a tall screen the room turns so the cats can travel the length of the display. You can turn the phone mid-level. Tap the inward corners to return. If the browser keeps its own bars visible, the game fills the remaining space.
- During full-screen play, Pause opens the current hint, level picker, and help. Choose **How to play** and then **QR code** to share the game. The [PNG](assets/HerdingCats-QR.png) and [printable SVG](assets/HerdingCats-QR.svg) both open [Herding Cats](https://ofria.com/Games/HerdingCats).
- Hold the mouse button or **Shift** and steer. On a touchscreen, press and drag. The dot and the cats can move in any direction. Bring the light within one cell of an awake cat. The dotted circle shows this distance, which is two small checks on the floor. Pepper notices it from twice as far away.
- Once a cat notices the dot, it can track it across the room until a wall blocks its view. Sweep the light past several cats to collect a group. Aim deep enough into the rug for the last cat to fit.
- Release the laser before going back for the next cat. Watch for yawns. If you need more time, push a box onto the rug and let a cat settle in it.
- Click or tap a cat to meet it. The game pauses while the card is open.
- Use the arrows to aim, **Space** to shine, and **Enter** to inspect. **R** restarts, **P** pauses, **L** opens the levels, **H** opens help, and **M** toggles music.
- The first click, touch, or play key starts audio. The music and speaker buttons control music and effects separately.
- All 24 rooms are open for playtesting. The browser remembers cleared rooms, the last room selected, and sound preferences. Reloading starts the selected room over.

## Changing the art or sound

Keep your own files in [assets](assets/). Edit [assets/custom.js](assets/custom.js) to point at them, then save and reload the game. Use the exact filename, including capitals. All paths in that file start in the folder containing `index.html`.

For a first experiment, draw two transparent square PNGs of Mochi running to the right. In the `mochi` block, add these two lines.

```js
idle: "assets/mochi-resting.png",
run: ["assets/mochi-run-1.png", "assets/mochi-run-2.png"],
```

Only use the lines you have images for. Leave the rest out and the game will keep using the existing poses. A single frame stays still. A list of frames plays at eight frames per second. The game mirrors them to face left.

| Setting | What to draw |
| --- | --- |
| `cats.mochi`, `cats.pepper`, `cats.marmalade`, `cats.pip`, `cats.biscuit`, `cats.socks`, `cats.maple` | Transparent 38 × 38 or 76 × 76 poses. Use `idle`, `run`, `pounce`, `sleep`, `box`, or `ride`. Draw the box together with the cat for `box`. A `default` pose covers missing poses. |
| Extra poses for each cat | `groom`, `stretch`, `knead`, `tilt`, `watch`, `nuzzle`, and `yawn`. If you replace the idle pose, it will also cover any of these you leave out. |
| `tiles.floor`, `tiles.wall` | A 32 × 32 square that repeats. Setting either replaces its built-in detailing. |
| `tiles.rug` | One whole rug, scaled to the size of the goal. |
| `tiles.box`, `tiles.occupied`, `tiles.vacuum`, `tiles.stool`, `tiles.yarn`, `tiles.mouse`, `tiles.dog` | One 32 × 32 transparent square per object. The mouse faces right. |
| `tiles.dot`, `tiles.on`, `tiles.off` | Use the dot and pointer positions in the original sheet as guides. |
| `music`, `sounds` | A looping background track and individual effects. MP3 works well. |

The original [cat](assets/Cat%20Pixel%20Art.png) supplies the body parts used in the automatic animations. Keep its 38 × 38 layout if you edit it directly. The other cats use palette changes defined in [js/levels.js](js/levels.js). A cat’s individual replacement poses keep the colors you draw.

The original [sprite sheet](assets/Sprite%20Sheet.png) has four columns of 32 × 32 tiles, read from left to right.

| Row | First | Second | Third | Fourth |
| --- | --- | --- | --- | --- |
| 1 | Floor | Wall | Wall end | Other end |
| 2 | Corner | Partition | Box | Cat in box |
| 3 | Dot | Laser on | Laser off | Roomba |
| 4 | Target corner | | | |

The checkerboard floor, wall ends, corners and partitions come from the sheet. Edit [js/room.js](js/room.js) for scenery and [js/draw.js](js/draw.js) for the moving parts. [js/art.js](js/art.js) handles the sheet, palette changes, and night sky. The two local pixel fonts are in `assets/`.

The original MOV recordings stay local. Only the edited click, cardboard scrape, and purr in [assets/sounds](assets/sounds/) are needed for the game.

## Making a room

Open [js/levels.js](js/levels.js). The cat definitions come first. Experiment with `speed` in cells per second, `patience` and `pounce` in seconds, the `bio`, or the coat colors. The `radius` setting controls how close the laser must come to attract a cat. It defaults to 1. Pepper has `radius: 2`.

Each room has 13 columns, numbered 0–12 from the left, and six rows, numbered 0–5 from the top. Whole numbers are cell centers. Cats can start at fractional positions, such as `["mochi", 1.5, 2.25]`. Keep the walls, boxes, and wooden steps aligned to whole cells. Movable objects still shift a cell per push, apart from rolling yarn.

Copy a room into the end of the `rooms` list and give it a new name. Keep Mochi first in each cast. Appending keeps saved level numbers stable.

```js
{
  name: "The Long Way Home",
  rug: [10, 2, 2, 2],
  cats: [["mochi", 1, 2], ["marmalade", 3, 4, "sleep"]],
  boxes: [[6, 2]],
  walls: [[8, 0, 1, 2], [8, 3, 1, 3]],
  hint: "Wake Marmalade, then try pushing a box through the gap.",
},
```

| Room field | Format |
| --- | --- |
| `cats` | List of cat ID, column, row, and optional `"sleep"` |
| `rug` | Column, row, width, height. Give each cat space to land. |
| `walls` | List of rectangles in the same format as the rug |
| `boxes`, `stools`, `sun`, `yarn`, `food`, `cucumbers` | Lists of column and row pairs |
| `buttons`, `doors` | Lists of column and row pairs. All buttons must be pressed to open the doors. |
| `platforms` | List of rectangles with a fifth number giving the elevation. Leave the normal floor at zero. |
| `mouse`, `roomba` | Left column, right column, patrol row |
| `dog` | Column and row of the chain anchor |
| `flaps` | List of column, row, and permitted horizontal direction. Use 1 for right and -1 for left. |

## Checking changes

Run `node tests/game.cjs` for a solution to each room and checks of the game rules. Add a route to `solutions` when adding a room. The routes use normal laser input, so they can catch unreachable goals. These tests run without dependencies.

For the optional browser checks, start the local server above and run `node tests/browser.cjs` in an environment with Playwright and Chrome. The tests cover the tutorial, touch and keyboard input, full screen with and without browser support, phone rotation, the QR dialog, the first multi-cat rooms, level selection, and saved progress in a temporary profile.
