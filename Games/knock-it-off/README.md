# Knock It Off!

Open `../knock_it_off.html` in a browser, or serve the Games directory with any static web server. Keep the HTML and its sibling `knock-it-off` directory together. The browser loads classic scripts directly. The solver and tests run separately in Node.

## Adding a puzzle

Add a definition to a room in `levels.js`. The campaign visits the kitchen, living room, bedroom, study, and attic. Room order and the order within each room determine play order. Give each puzzle a permanent `id`. Reusing an ID retains players’ best scores, so assign a new ID when replacing a board. The 27 retired layouts live in `practice.js` with their original IDs. Practice scores count toward the original board and house completion counts the 30 campaign boards.

```js
{
  id: "example-shelf", name: "Example Shelf", par: 2,
  hint: "Step onto the table before pushing.",
  furniture: ["counter", "table"],
  heights: ["0220"],
  objects: ["@.$x"],
}
```

Use one row of objects for every row of terrain. Short rows are padded on the right. Coordinates in authoring diagnostics and `expected` start at zero in the upper left.

| Grid | Symbols |
| --- | --- |
| Heights | Digits `0`–`9` give elevation. A space is void. `#` is a wall in either grid. |
| Objects | `@` cat, `$` item, `x` paw, `*` item on a paw, `+` cat on a paw. Dots and spaces are empty. |

Each board needs exactly one cat, at least one paw, and enough items to cover all paws. The cat jumps freely between adjacent tiles. It pushes one item at a time from the same height onto a tile of equal or lower height. Any item can cover any paw. Item identity follows reading order for artwork and achievements. The optional `expected` array lists one distinct paw coordinate per item, such as `["5,1", "5,3"]`, to enable the Switcheroo achievement.

The lowest walkable elevation is normally the floor. Set `floorHeight: 0` on a wholly elevated board to show the cat playing on the furniture. A room supplies its floor material, pushable objects, and default furniture. An optional `furniture` array selects the surfaces for elevations one, two, and three above the floor. Higher elevations reuse its last entry. Adjacent squares at the same elevation form a single piece of furniture. Separate islands produce separate pieces. The art follows the puzzle geometry, so a visible step down is also a legal drop when the cat has the right stance.

From the Games directory, calculate a new puzzle’s shortest solution with:

```sh
node knock-it-off/check.cjs --solve example-shelf
```

Use the reported minimum moves for `par` and copy the route to `tests/solutions.json` under the level ID. Each letter is one cat move, including pushes. The minimum push count is calculated independently. Run both checks before adding the board to the campaign.

```sh
node knock-it-off/check.cjs
node --test knock-it-off/tests/rules.test.cjs
```

The browser regression suite uses Playwright and Chromium. It replays the campaign and practice puzzles through the keyboard, checks mobile input, resumes an older save, and checks that Grand Buffet’s foreground paw is visible. Run `node knock-it-off/tests/browser.cjs` in an environment with Playwright installed. Set `KNOCK_CHANNEL=chrome` to use installed Chrome or `KNOCK_URL` to check an HTTP deployment.

## Designing for harder choices

Run the difficulty report for the whole campaign or append one puzzle ID.

```sh
node knock-it-off/check.cjs --difficulty
node knock-it-off/check.cjs --difficulty sink-or-swim
```

The report evaluates each push on the saved shortest route. Between pushes it lets the cat walk to any reachable side of any object. The opening column counts how many legal first pushes leave no possible solution. The next column adds those counts across the route. “Only safe” counts decision points with exactly one winning choice and at least one losing alternative. “Misleading forks” counts decision points with a losing push that still leaves each goal individually reachable by a distinct object, with the total estimated pushes to the goals holding steady or decreasing. This flags problems caused by access, object order, or a poorly chosen drop.

For a new level, try the apparently helpful pushes yourself and check the cat’s return route after each drop. The reverse search distinguishes permanent dead ends from detours that can still recover. Route totals describe the saved solution and can differ on another solution of the same length.

## Code and customization

- `rules.js` parses maps, applies moves, and owns undo. A move returns its new state and a walk, push, or blocked result. The push result identifies the item, landing, drop distance, and target status.
- `solver.cjs` searches legal pushes using the same movement constraints. Each search edge includes the shortest walk to the pushing square.
- `difficulty.cjs` indexes all winning object arrangements and cat walking regions by working backward from completed boards. It runs in the authoring tools.
- `game.js` connects controls, level transitions, scoring, and dialogs. `progress.js` saves cleared boards, best moves, earned achievements, and preferences when browser storage is available.
- `interiors.js` groups the height map into furniture and draws each row from back to front. `furniture-art.js` supplies the illustrated fronts, trim, and surface materials. `projection.js` keeps the furniture fronts upright and leaves enough space to see a landing behind a taller surface.
- `view.js` uses the same projection to place the cat, objects, paw prints, and drop animations on the cached terrain. It fits the puzzle to the available floor and sizes the backdrop so even the farthest floor squares sit below the painted baseboards. `style.css` anchors both to the bottom of the scene.
- `achievements.js` defines the badges and tracks their conditions. `audio.js` plays the synthesized effects or custom samples.

The `options` object in `levels.js` accepts a transparent `catSprite` image, a looping `music` file, and a `sounds` object with per-effect file paths. Supported effects are `step`, `jump`, `land`, `push`, `crash`, `ding`, `blocked`, `win`, and `chirp`. Asset paths resolve from the HTML. Setting `sameHeight` to false relaxes the pushing stance and changes puzzle solutions. Recheck the campaign pars when changing this option.

## Furniture artwork

The built-in image generator supplied three sheets for the playable furniture. The renderer combines an upright front and trim with a separately projected top so a single piece can span several puzzle squares.

| Asset | Used for |
| --- | --- |
| [fronts.webp](furniture/fronts.webp) | Table aprons and legs, cabinet doors, desk drawers, sofa bases, bed footboards, bookcases, trunks, and shelves. |
| [materials.webp](furniture/materials.webp) | Continuous wood, stone, leather, upholstery, quilt, and floor finishes. |
| [details.webp](furniture/details.webp) | Sofa backs, headboards, pillows, ottomans, crates, lamps, plants, and small household objects. |

<details>
<summary>Furniture art prompts</summary>

**Fronts**

> A single production sprite atlas for a cozy hand-painted storybook puzzle game. Square sheet, exactly THREE columns and THREE rows of equally sized cells. Transparent background with actual alpha including the openings under tables. Center ONE isolated WIDE horizontal front elevation of a piece of antique cottage furniture in each cell, separate generous transparent gutters. All fronts face the viewer square on, as in architectural elevation drawings; all tops are empty and seen edge-on, no visible top surfaces, no side faces. Consistent warm gouache and delicate colored-pencil contours, softly weathered wood, light from upper left, readable forms at small size. Row 1 left to right: honey oak kitchen table with turned legs, shaped apron, open space below; sage green kitchen island base with two paneled doors and small brass handles; forest green upholstered sofa FRONT BASE with curved skirt, piping and turned feet, excluding its back and arms. Row 2: dark walnut writing desk front with two drawer banks and open central kneehole; dusty rose bed FOOTBOARD with carved wooden posts, quilt edge and short feet; warm mahogany two-drawer dresser front with brass pulls. Row 3: low oak bookcase front filled with irregular muted red, green, ochre and blue book spines; antique russet leather steamer trunk front with leather straps, reinforced corners and brass catches; long carved wood mantel shelf with two ornate supporting corbels and open space beneath. No labels, text, numbers, frames, cell lines, ground plane or cast shadows. Each sprite stays completely inside its own cell and has clean transparent margins.

**Materials**

> Create one square seamless-material sample atlas: a mathematically even 3 by 3 array of nine square material paintings, edge to edge with absolutely NO whitespace, gutters, text, trim or borders. Each cell is a straight overhead view of a DIFFERENT flat furniture material, filling the cell completely as if photographed very close. Warm hand-painted gouache and colored pencil for a softly sunlit English cottage interior. Medium-low contrast, sophisticated subtle variations; game pieces will sit on these materials. Row one left-to-right: golden honey oak tabletop boards with visible horizontal flowing grain, rich dark walnut boards with horizontal figuring, ivory warm butcher's marble with a few thin warm grey-green veins. Row two: sage forest-green velvet weave without seams, antique dusty-rose quilt cloth with small alternating hand-sewn floral and cream calico fabric patches, deep russet brown weathered leather with fine patina and no straps. Row three: muted golden oak parquet floor planks, terracotta and cream kitchen tile with softly mottled glazed pigment, woven neutral flax linen with a subtle herringbone weave. Each square is a continuous close-up of the MATERIAL ONLY without objects. Soft diffuse light across the entire sheet; no apparent drop shadows. The boundaries between all nine swatches lie exactly at one third and two thirds of image width and height. No lettering.

**Details**

> One transparent sprite atlas for a cozy hand-painted cottage game, a square sheet with exactly THREE columns and THREE rows of equally sized cells. Isolate a single, fully visible sprite in each cell, with clean alpha and generous transparent gutters. Warm traditional gouache and colored pencil, detailed worn materials, golden light from the upper left. Faces look squarely toward the viewer from a shallow angle above the floor; verticals stay upright. TOP LEFT: just the long button-tufted moss-green velvet BACKREST of an antique sofa, gently curved top with rolled corners, flat bottom edge; no seat, arms or feet. TOP MIDDLE: just a warm carved walnut bed HEADBOARD with subtle arched crest and two turned finials, flat lower edge; no bedding or bed body. TOP RIGHT: wide FRONT skirt of a dusty rose upholstered ottoman with piped trim, a scalloped apron and two little turned feet, no visible top. MIDDLE LEFT: a single plump ivory down sleeping pillow with fine embroidered blush edging, seen from a shallow angle above, long and horizontal. MIDDLE MIDDLE: a golden pleated table lamp standing on a small turned walnut round end table, both the lamp and the full table with feet visible. MIDDLE RIGHT: a feathery fern in a terracotta pot standing on a small honey oak stool, both plant and stool including feet visible. BOTTOM LEFT: front face of a weathered honey wood packing crate, X brace and iron nailheads, front elevation only. BOTTOM MIDDLE: a small stack of folded faded-rose and cream linen towels seen obliquely from above. BOTTOM RIGHT: two stacked antique closed hardback books with green and burgundy covers, seen from a shallow angle above. Each asset stays completely inside its own cell. No letters, numbers, labels, frames, tile lines, ground plane or cast shadow.

</details>

## Room artwork

The built-in image generator produced the five room interiors. The game loads the local WebP files from `rooms/`. Each image used the following prompt followed by its room description.

> Wide panoramic landscape illustration for a cat puzzle game, a cutaway room in a lived-in old house. High three-quarter view facing the rear wall square on, floorboards horizontal, no diagonal camera rotation. Warm hand-painted gouache and colored-pencil storybook art, simplified silhouettes, late afternoon light. Place recognizable furniture along the rear wall and at the outer left and right. Keep the center and front of the floor open for the playable furniture. Show a complete room, no floating platform, no text, no characters, no paw prints.

| Room asset | Room description |
| --- | --- |
| [kitchen.webp](rooms/kitchen.webp) | A country kitchen with sage cabinets, a deep farmhouse sink, a cream enamel range, dangling copper pans and soft terracotta-and-cream floor tiles. |
| [living.webp](rooms/living.webp) | A living room with a deep green sofa at the far left, a stone fireplace and a brass reading lamp at the right, a large window, understated honey oak floorboards and a wool rug at the periphery. |
| [bedroom.webp](rooms/bedroom.webp) | A bedroom with dusty rose wallpaper, a quilted bed and curved headboard cropped at the left, a wardrobe, bedside lamp and slippers on the right, soft warm ash floorboards. |
| [study.webp](rooms/study.webp) | A home study with forest-blue walls, tall bookcases and a globe at left, a writing bureau and green banker’s lamp at right, brown parquet flooring and golden window light. |
| [attic.webp](rooms/attic.webp) | A cozy attic under sloping timber rafters, a dormer window at the back, stacked leather trunks at left, a sewing machine and a wicker basket at right, warm weathered pine floorboards. |
