# Building Slideshows with SlideDown

A practical guide to writing decks in the **Portable Slide Language (PSL)** — the plain-text
format that drives `slidedown.html`. A deck is just a `.psl` text file (or text typed into the
editor). This guide takes you from a one-line deck to animated diagrams, loops, and published
links.

---

## 1. Getting started

There are three ways to run a deck:

- **Editor:** open `slidedown.html` in a browser and type/paste PSL into the left pane. The
  preview updates live; moving the caret selects the slide you're editing and shows it through
  the current `...` section. Clicking a thumbnail moves the caret to the slide's end and shows
  the fully advanced slide.
- **Load a file:** use **File → Open File…** to open a `.psl` file, or **File → Load Sample Deck**
  to load the built-in tour. `.psl` is the canonical extension; legacy `.sd` files are also
  accepted.
- **Published link:** host `slidedown.html` and your script together, then open
  `slidedown.html?present=my_talk.psl` to land straight in the slideshow (see §13).

For local authoring with syntax colors, completion, color swatches, and VS Code's native
multiple cursors and line numbers, install the companion extension and run **SlideDown:
Open Preview**. The preview follows unsaved edits and the primary cursor's reveal section.
See [the VS Code guide](vscode/README.md) for installation, local images/imports, offline
preview, and presenting saved decks from a local server.

Templates can be included with `!import(theme.psl)` or
`!import("shared files/theme.psl")`. Nested imports resolve relative to the importing file;
images, media, posters, and backgrounds inside an imported template use that template's
folder. Imports cannot introduce new slides. Missing files, import cycles, and excessive
nesting produce warnings. Palette definitions in templates join the document-wide palette.
The VS Code extension provides imported-definition navigation, context-aware completion,
color swatches, and Problems-panel warnings at the original file and line. In the browser, templates must be reachable by URL (normally
through a local server or static host); the VS Code extension reads local files directly.

Press `?` in the app at any time for the built-in syntax reference. The logical slide is
**1280 × 720**; any coordinate **≤ 1 is a fraction** of the slide, anything **> 1 is pixels**.

Use **Wrap text** above the editor to fit long source lines to the pane. The button stays
highlighted while wrapping is on, and SlideDown remembers the preference in this browser.
Wrapping changes only the editor display: it never inserts line breaks, changes the deck,
or alters slide layout. Selected text uses a bright gold background and dark lettering,
including when focus moves to an editor control. Native browser find and editing shortcuts
remain available.

A minimal deck:

```
# My Talk
## An optional subtitle
---
### First real slide
- A point
- Another point
```

`---` on its own line starts a new slide. Everything else is content.

---

## 2. Slide structure

| Marker | Meaning |
|:--|:--|
| `---` | Start a new slide (a line that is *exactly* three dashes). |
| `!---` | Start a **pocket slide**: shown in the editor/overview and reachable by direct navigation, but **skipped** when advancing with space/`n`. It still *executes*, so `!set` and `${…}` there affect later slides. |
| `# Title` | Big centered title (title-slide style). |
| `## Subtitle` | Centered subtitle under a `#` title. |
| `### Heading` | Heading at the top of a normal content slide. |
| `- item` | Bullet. Indent **2 spaces per level** for sub-bullets. |
| `% comment` | Ignored. |

A `---` inside a fenced code block does **not** split the slide, so you can show code containing
dashes safely.

---

## 3. Text content

**Inline markup** works in any text (titles, bullets, cells, shape labels):

- `**bold**`, `*italic*`, `~~strikethrough~~`, `` `code` ``
- `first line{{br}}second line` forces a line break without creating a new text item or bullet.
- Other safe inline controls are `{{wbr}}` (optional word-break opportunity), `{{nbsp}}`, and
  paired `{{sub|text}}`, `{{sup|text}}`, `{{mark|text}}`, `{{u|text}}`, `{{s|text}}`,
  `{{small|text}}`, and `{{nobr|text}}`. Raw HTML remains escaped.
- `Normal {{size=44px|large text}} normal` changes font size within a line. Supported units are
  `px`, `pt`, `em`, `rem`, and `%`; a unitless number means pixels. Other inline markup may appear
  inside the resized text.
- `[shown text](https://example.com)` creates a link. Parentheses inside the URL are matched in
  balanced pairs; use `[](https://example.com)` to display the URL itself as the linked text.
- HTML entities such as `&mdash;`, `&rarr;`, `&nbsp;`, `&#x1F600;` render as characters. Raw
  tags do **not** — markup always stays escaped, so you can't inject HTML.
- Emoji can be pasted directly. `${nbsp}` is a non-breaking space; `${chr(8594)}` yields any code
  point.

**Code blocks** are fenced and syntax-highlighted (`cpp`, `python`, `javascript`, `bash`, and
other common languages; omit the language for plain code). Size them with a `{w=…, size=…}`
prefix on the opening fence:

```
{w=0.56} ```cpp
#include <print>
int main() { std::println("hi"); }
```   ← closing fence
```

**Tables** use markdown pipes. A `|---|` separator row promotes the first row to a header;
`:--` / `--:` / `:-:` set column alignment. Cells accept inline markup and `${…}`:

```
| Feature | Syntax  | Align |
|:--------|:-------:|------:|
| Bullet  | `- x`   | left  |
| Bold    | `**b**` | center|
```

Table styles go before the **first** pipe row and may use a named style:

```text
[results] {w=900px, outer=2px, thick=1px, stroke=#789, pad=12px, headerfill=#1f6f6b, headertext=white, stripe=#e8f1ef, colwidths=(40%,60%)} | Group | Result |
|:--|--:|
| Control | 12 |
| Treatment | 42 |
...
!anim results headerfill #4a6fb3 0.5s
!anim results rules rows
```

| Table option | Meaning |
|:--|:--|
| `outer`, `thick`, `stroke` | Outer border width, interior rule width, shared line color. Bare border widths are pixels; zero removes them. |
| `rules=all` / `rows` / `columns` / `none` | Choose interior lines independently of the outer border. |
| `pad`, `valign` | Cell padding and top/middle/bottom alignment. |
| `headerfill`, `headertext` | Header background and text colors. |
| `bodyfill`, `bodytext`, `stripe` | Body background/text and alternating even-row fill. Use transparent to remove stripes. |
| `colwidths=(40%,60%)` | One positive width per column: percent, px, bare pixels, or auto. Uses explicit table w or available width. |
| `colalign=(left,right)` | One alignment per column. Overrides table align, then Markdown markers. |
| `cells=visible` / `hidden` / `body-hidden` | Initial cell contents. The default is visible. Use `hidden` for a blank grid or `body-hidden` to show just the header. |

Unstyled tables already include a 2px outer border, 1px interior rules, 10px/15px
padding, a tinted header, and subtle alternating rows. Automatic column sizing preserves whole-word minimum widths, so a short header such as Symbol is not squeezed into several lines. For a narrow symbol column and a wide description, use `{w=1100px, colwidths=(15%,85%)}` before the first pipe row. `w`, `size`, `font`, `fill`,
and `textcolor` style the table as a whole; specific header/body colors and explicit
inline colors take precedence. Column widths wrap long cell text.

For a table spanning 90% of the slide, position it with 5% margins and use an
explicit width (the logical slide is 1280 × 720):

```text
@(64,144) {w=1152px} | Group | Result |
|---|---|
| Control | 12 |
| Treatment | 42 |
```

Explicit widths override the default 760px cap on positioned items. Unpositioned
tables stay within the normal flow margins (1112px of available width). In the
default `coords fraction` mode, `w=0.9` also means 90% of slide width; with
`!set coords absolute`, it means 90% of slide height, so use `w=1152px` instead.

Table colors and lengths accept matching animation verbs. `font`, `align`, `valign`,
`rules`, `colwidths`, and `colalign` change immediately: omit duration or use `0s`.
**Insert → Table…** provides common styling options.

**Reveal individual cells.** Write the complete table, then target a cell with
`!anim label[row,col] show` or `hide`. Rows and columns start at 1. A header
counts as row 1, and numbering skips the Markdown separator. Hidden contents
reserve their full space, including wrapped lines. Column widths and row heights
stay fixed as cells appear, and the grid and background fills stay visible.

```text
[terms] {cells=hidden} | Concept | Meaning |
|---|---|
| Feedback | Information about the result of an action |
...
!anim terms[1,1] show 0s
!anim terms[1,2] show 0s
...
!anim terms[2,1] show
...
!anim terms[2,2] show
```

The first click shows both headings instantly. The next two clicks reveal the
concept and its meaning separately. To open with the headings visible, use
`cells=body-hidden` and omit the first pause and its two commands.

---

## 4. Revealing content step by step

Two operators control pacing within a slide:

- `...` — a **pause**. Everything after it waits for the next spacebar/click.
- `>>>` — a **chain**. What follows runs *automatically* when the previous animations finish.
- `>>> 1.5s` — a **timed chain**. After the previous animations finish, wait 1.5 seconds before continuing automatically.

```
### Build-up
- Shown immediately
...
- Revealed on the next keypress
  - This sub-bullet rides along (no ... of its own)
...
  - This one waits for its own keypress
```

Consecutive `!anim` lines run **simultaneously**; separate them with `...` (wait for input),
`>>>` (auto-sequence), or `>>> 1.5s` (delayed auto-sequence) to stage them.

---

## 5. Placement, labels, tags & styling

Any line can start with up to three prefixes, in **any order**, before its content:

| Prefix | Purpose |
|:--|:--|
| `@(x, y)` | Absolute position. Top-left anchor at that point; add `{anchor=center}` to center on it. |
| `[label]` | Give the element a unique name so animations and `${label.member}` can target it. |
| `[label:tag1,tag2]` | Give the element a label plus reusable tags. Use `[:tag1,tag2]` when no unique label is needed. |
| `{key=val, …}` | Style overrides. |

```
[pic] @(0.55, 0.18) {w=0.34} ![caption](image.png)
```

**Style keys** (all elements): `size`, `color`, `font`, `fill`, `stroke`, `w`, `h`, `thick`,
`align`, `valign`, `anchor`, `opacity`, `rotate`, `z`. **Shapes and boxes** additionally take:
`textcolor`, `pad`, `round`, `tint`, `dim`.

Define a named style once and include it with `$name`. Entries compose from left to right, so
later named styles and explicit properties override earlier values:

```
!style block {
  thick=1, fill=#0097eb, round=20,
  textcolor=black, size=30
}

[lex:phase,front_end] {$block} !rect (470,120) (340,55) **Lexical Analyzer**
[parser:phase,front_end] {$block, size=48} !rect (470,210) (340,55) **Parser**
```

Named styles must be declared before use. Declarations may occupy one line or several lines.

Without `@()`, text and bullets **flow** down the left of the slide as usual; positioned
elements are lifted out of that flow.

---

## 6. The coordinate system

Values **≤ 1** are fractions; values **> 1** are pixels in the 1280 × 720 space. Two modes
control how fractions map:

- **`!set coords fraction`** (default): `x` scales to slide width, `y` to slide height. Convenient
  for layout, but `(0.3, 0.3)` is a *rectangle*, not a square, because the axes have different
  spans.
- **`!set coords absolute`**: fractions on **both** axes map to the slide **height** (one unit =
  720 px), so `!rect (…)(0.3,0.3)` is a **true square**. The slide is `aspect` (≈ 1.778) units
  wide. Pixels (> 1) are always undistorted. Built-ins: `slide_w`, `slide_h`, `aspect`.

Switch modes mid-deck as needed and switch back with `!set coords fraction`.

---

Explicit `textcolor` works on ordinary text, code, and tables as well as shape text.
`fill` controls HTML backgrounds or SVG fill; `stroke` controls shape strokes or
code/table borders. Existing `color`, `border`, and `color2` aliases remain compatible.
Rectangles default to 6px corners and textboxes to 12px; specify `round=0` for square
corners. The same corner-radius conversion is used at creation and during animation.

Use explicit `px` lengths for predictable styling. Bare `thick` and `outer` values are
pixels; `1em` uses PSL's existing 30px base. General percent coordinates are still
planned separately; percent **column widths** are supported now.

For the full list of supported properties and intentionally static capabilities, see
[the Phase 3 audit](PHASE3_PROPERTY_AUDIT.md). Unsupported combinations and invalid
values produce warnings. Chart data/palettes, table structure, and media URLs/playback
flags remain creation-time settings.

## 7. Images, backgrounds & embeds

```
![caption](url)                         image; size with {w=0.3} (fraction) or pixels
!bg(url)   ·   !bg(#123456)             slide background image (covers) or color
{dim=0.55, tint=#0a1a2a} !bg(url)       scrim a busy background so text stays readable
!dim 0.4                                dim on its own line (0–1)
!embed(https://your.app)                embed a live web app as an iframe
```

`!embed` is positioned with `@()` and sized with `{w=, h=}` just like an image, and can be
animated (`move`, `scale`, `size`, `hide`/`show`). Thumbnails show a lightweight placeholder;
the live iframe appears in present mode. Embedded pages run in a browser sandbox with scripts,
forms, pop-ups, presentations, downloads, fullscreen, and autoplay available; powerful device
permissions such as camera, microphone, and clipboard access are not granted by SlideDown.

---

## 8. Shapes & text boxes

All shapes take a `{…}` style prefix (`color` = stroke, `fill`, `thick`, etc.) and can be
`[label]`ed and animated.

| Shape | Syntax |
|:--|:--|
| Line | `!line (x1,y1) (x2,y2)` |
| Arrow | `!arrow (x1,y1) (x2,y2)` — head at the second point |
| Circle | `!circle (cx,cy) r` — `r` is a fraction of slide height or pixels |
| Ellipse | `!ellipse (cx,cy) (rx,ry)` |
| Rectangle | `!rect (x,y) (w,h)` — top-left at `(x,y)` |
| Text box | `!textbox (x,y) (w,h) Your text` — a rect with wrapped text inside |
| Polygon | `!polygon (x,y)(x,y)(x,y)…` — any number of vertices (closed) |
| Polyline | `!polyline (x,y)(x,y)…` — the open version |
| Triangle | `!triangle (x,y)(x,y)(x,y)` — 3-point shorthand |
| Diamond | `!diamond (cx,cy) (w,h)` — centered |
| Star | `!star (cx,cy) n r [r_in]` — n points, outer radius `r` (inner defaults to 0.45·r) |
| Curve | `!curve (x1,y1) (cx,cy) (x2,y2)` — quadratic Bézier; middle pair is the control point |

**Any closed shape** (rect, circle, ellipse, polygon, diamond, star) can carry inner text — just
type it after the geometry, e.g. `!circle (0.74,0.52) 0.2 centered label`. Text boxes support
`fill`, `textcolor`, `size`, `align`, `valign`, `pad`, `round`, and `thick` (border).

---

## 9. Animations

Target a unique label or use `@tag` to select the tag's current members. The duration suffix
(`1.2s`) is optional and defaults to **0.7 s**.

| Verb | Effect |
|:--|:--|
| `hide` / `show` | Fade an element out or in. Target `label[row,col]` to fade one table cell’s contents. |
| `move (x, y)` | Move a label to its usual anchor; move a tag selection's bounding-box top-left to `(x,y)` |
| `translate (dx, dy)` | Move relatively; a tag selection keeps all member offsets intact |
| `point n (x, y)` | Move vertex `n` of **any** multi-point shape (line/arrow/polygon/…) |
| `size value` | Animate font size on text-bearing items; legacy image/video/embed width otherwise |
| `scale f` | Scale a label to `f`; multiply a temporary tag selection by `f` around its shared center |
| `rotate deg [around (x,y)]` | Rotate a label absolutely; rotate a temporary tag selection relatively |
| `color c` | Backward-compatible text-color / shape-stroke animation |
| `fill` / `stroke` / `textcolor` | Animate the explicit color property |
| `opacity` / `thick` / `round` | Animate opacity, stroke/rule thickness, or rectangle/textbox/code corner radius |
| `w` / `h` | Animate width or height using style lengths; h supports images/video/embeds |
| `font` / `align` / `valign` | Change applicable text layout immediately; no duration |
| `pad` | Animate padding on shape text, code, or tables |
| `outer` / table colors | Animate table border width or header/body/stripe colors |
| `rules` / `colwidths` / `colalign` | Change table rules or columns immediately; no duration |
| `textsize s` | Animate font size |
| `text markdown` | Instantly replace Markdown text; the entire remainder of the line is content |
| `textstyle strike=on, bold=off` | Instantly change whole-item text styles: `bold`, `italic`, `strike`, `underline`; values `on`, `off`, `reset` |
| `z n` / `front` / `back` / `forward` / `backward` | Change stacking order instantly; tag selections retain internal source order |

```
!anim dot move (0.75, 0.30) 1.2s
!anim arr point 2 (0.80, 0.55) 1.2s   ← these two run together (one keypress)
>>>
!anim dot color #c23b22 0.5s          ← starts when the move finishes
```

Tag selections are resolved once when their animation phase begins. Transform operations treat
the selected members as one temporary unit, then retain the resulting transform on each element.
Change future membership with a discrete tag operation:

```
!tag parser remove front_end
!tag optimizer add front_end
>>>
!anim @front_end translate (80, 0) 0.5s
```

Put `>>>` or `...` between a tag change and an animation that depends on it. Simultaneous
geometric selections must be disjoint or resolve to exactly the same set. The same selection may,
for example, move, scale, and rotate simultaneously; partially overlapping sets require `>>>`.

Text replacement retains the element's label, tags, geometry, layer, and accumulated transforms:

```
!anim status text **Ready**
!anim timer text Remaining: 0.5s
```

It works on headings, paragraphs, bullets, and shapes that already contain text. A tag target
replaces every selected member with the same Markdown content. Text replacement is always
instantaneous, and everything after `text` is treated as content, so the `0.5s` above is displayed
rather than interpreted as an animation duration.

Change existing text's formatting without repeating its content:

```
[claim] This statement is out of date.
...
!anim claim textstyle strike=on
...
!anim claim textstyle strike=off, bold=on, italic=on
...
!anim claim textstyle reset
```

`textstyle` works on the same text elements as `text`, including tag selections. It changes
the entire item's text and keeps its label, tags, position, and transforms. Supported styles
are `bold`, `italic`, `strike`, and `underline`. `on` applies the style throughout the item;
`off` removes it even from existing inline markup (and overrides heading bold/italic defaults).
Unspecified styles stay as they are. Use `bold=reset` to restore that style's original inline
markup and theme default, or `textstyle reset` to restore all four. Overrides persist through
later `text` replacements; reset then uses the replacement's markup. Replaying the slide starts
fresh from the source. Inline code and math retain their internal formatting.

Style changes are instantaneous at their animation step. Omit the duration (or use `0s`);
use `...` for a click or `>>>` for an automatic chain. To restyle only part of an item, use
`text` with updated inline markup, such as `!anim claim text This is ~~out of date~~.`

**Timing model:** consecutive `!anim` lines fire simultaneously. Put `...` between groups to wait
for input, `>>>` to auto-chain immediately, or `>>> 1.5s` to wait before the next chained group.
Pressing a key during an animation or timed-chain delay finishes the sequence instantly.

---

## 10. Variables, expressions & functions

Define variables with `!set`; numeric values become numbers, anything else is a string:

```
!set test 5
```

`${…}` substitutes an expression **anywhere** in text — including labels, coordinates, and
durations. Expressions evaluate at **parse time, top to bottom**, so results are deterministic.

- Operators: `+ - * / % ( )` with normal precedence. `+` **concatenates** strings.
- Assignment: `${test = test + 1}` prints the new value *and* updates the variable.
- Comparisons `< <= > >= == !=` return `1` or `0`.
- Functions: `min max sin cos tan exp log log2 sqrt abs floor ceil round`, plus built-in `pi`.
- Built-in variables: `slide_num`, `num_slides` (pocket slides included), `slide_hidden`,
  `slide_w`, `slide_h`, `aspect`.

**Member access** — any `[label]`ed element exposes its geometry (in px, as declared):

- All elements: `x y` (plus `w h cx cy` when known)
- Lines/arrows: `x1 y1 x2 y2`
- Circles: `r` · Ellipses: `rx ry`
- Polygons/polylines/curves: `n` plus per-vertex `x1 y1 x2 y2 …`

This is ideal for attaching one element to another:

```
[sq]  !rect (120, 260) (0.32, 0.32)
[rng] !circle (${sq.x + sq.w + 330}, ${sq.cy}) 0.16
      !arrow (${sq.x + sq.w + 14}, ${sq.cy}) (${rng.x - rng.r - 14}, ${sq.cy})
```

---

## 11. Loops & conditionals

Both are nestable and work over multiple lines. `${…}` (including `${i}`) is valid throughout the
body, so a single loop can build **and** animate a whole family of elements.

**`!foreach`** — inclusive range; step may be fractional or negative:

```
!foreach i 0 5
[dot${i}] {fill=#1f6f6b} !circle (${180 + i*180}, ${560 - 80*sin(i*pi/5)}) ${14 + i*4}
!endfor
...
!foreach i 0 5
!anim dot${i} move (${180 + i*180}, 300) ${0.4 + i*0.15}s
!endfor
```

**`!if … !else … !endif`** — truthy means a non-zero number or non-empty string:

```
!if num_slides > 10
- Only shown when the deck has more than 10 slides
!else
- Shown otherwise
!endif
```

---

## 12. Deck-wide settings

**Reserved `!set` names** configure the whole deck's default look:

```
!set bg #14212b
!set color #e8e4dc
!set accent #e2a84b
!set linkcolor #69c7ff
!set visitedlinkcolor #c59cff
!set font Georgia, serif
!set headfont Helvetica, sans-serif
!set size 34px
!set size2 30px
!set size3 26px
!set headsize 54px
!set headsize1 72px
!set headsize3 48px
!set dim 0.3
!set tint #000
```

A slide's own `!bg` overrides the deck default for that slide.

`size` is the shared default for paragraphs, bullets, code, tables, chart labels, and
text-bearing shapes. `size1` overrides it for ordinary body text and top-level bullets;
`size2` and `size3` target the second and third bullet levels. Without those nested-level
overrides, nested bullets remain proportionally smaller than the effective `size1`/`size`.

`headsize` is the shared default for all three heading levels. `headsize1`, `headsize2`, and
`headsize3` override it for `#`, `##`, and `###`, respectively. An element-level `{size=…}`
always wins over every deck-wide size setting.

`linkcolor` controls links that have not been visited. `visitedlinkcolor` controls links whose
destinations the browser considers visited. These settings apply to links on every slide;
browser privacy rules determine when a destination is treated as visited.

**`!all`** — everything after `!all` (to the end of that slide) is pasted at the **top of every
slide** and re-evaluated per slide, so `${slide_num}` is always correct. Use it for footers,
page numbers, watermarks, and running counters. One `!all` block per deck:

```
!all
@(1225, 688) {size=18px, anchor=center} ${slide_num} / ${num_slides}
!if slide_hidden
@(640, 42) {color=#b03030, anchor=center} — POCKET SLIDE —
!endif
```

---

## 13. Presenting & publishing

The toolbar play button and **Present ▸ Present** start from the slide currently selected in the
editor. Choose **Present ▸ Present from Beginning** to start from the first slide. Presentation
commands enter fullscreen when the browser permits it; press `f` or use the HUD button otherwise.

**Keyboard while presenting:**

| Key | Action |
|:--|:--|
| `space` / `→` / click | Advance one step (or finish a running animation) |
| `←` | Back one step |
| `Backspace` | Back one whole slide |
| `n` / `p` | Next / previous slide (skip remaining steps) |
| `v` | Slide overview; click to jump (pocket slides shown dashed) |
| `b` | Blackout |
| `f` / `⛶` | Fullscreen |
| `home` / `end` | First / last slide |
| `esc` | Exit |

**Presenter view:** the ⧉ button opens the slides in a separate window — drag it to the projector
and press `F` there for fullscreen. The original window becomes your console (auto-scrolled
script as notes, thumbnails to click-jump). Both windows' keyboards drive the show. On Chromium
with an extended display, a "▶ 2nd screen" button presents fullscreen on the other monitor.

**Publishing:** host `slidedown.html` and your `.psl` file anywhere (e.g. GitHub Pages) and share:

```
slidedown.html?present=my_talk.psl        → opens straight into the show
slidedown.html?present=my_talk.psl&slide=5 → starts on slide 5
```

Same-site scripts always load; cross-origin URLs work if the host sends CORS headers.

---

## 14. Quick reference

```
STRUCTURE          --- new slide   !--- pocket slide   % comment
                   # Title   ## Subtitle   ### Heading   - bullet (2-sp indent)
                   ...  pause      >>> [duration]  auto-chain
PREFIXES           @(x,y)  [label:tag1,tag2]  {style}      (any order)
NAMED STYLES       !style name {key=val, ...}    {$name, local=override}
STYLE KEYS         size color font fill stroke w h thick align valign anchor opacity z
                   + shapes/boxes: textcolor pad round tint dim
IMAGES/BG          ![cap](url)   !bg(url|#hex)   !dim 0.4   !embed(url)
SHAPES             line arrow circle ellipse rect textbox polygon polyline
                   triangle diamond star curve   (closed shapes hold inner text)
ANIMATE label|@tag hide show   move (x,y)   translate (dx,dy)   point n (x,y)
                   size w   scale f   rotate deg   fill stroke textcolor opacity
                   thick round color textsize text   z/front/back/forward/backward
TAGS               !tag label|@tag add|remove tag     (then >>> or ...)
VARS/EXPR          !set name val    ${expr}    + - * / %    == != < <= > >=
                   min max sin cos tan exp log log2 sqrt abs floor ceil round, pi
                   built-ins: slide_num num_slides slide_hidden slide_w slide_h aspect
MEMBERS            label.x .y .w .h .cx .cy  ·  .x1..y2 (lines)  ·  .r  ·  .rx .ry  ·  .n
CONTROL            !foreach i a b [step] … !endfor    !if e … !else … !endif
DECK-WIDE          !set bg color accent linkcolor visitedlinkcolor font headfont
                   !set size [size1 size2 size3] headsize [headsize1 headsize2 headsize3]
                   !set dim tint
                   !set coords absolute | fraction     !all (per-slide overlay)
COORDS             ≤1 = fraction, >1 = pixels (1280×720)
PUBLISH            slidedown.html?present=deck.psl&slide=N
```

---

## 15. A complete small deck

```
# Digital Evolution
## a five-minute primer

!all
@(1225, 690) {size=16px, anchor=center} ${slide_num} / ${num_slides}
---
### What we'll cover
- Replication with variation
...
- Selection
...
- Open-ended novelty

---
!set coords absolute
### A simple feedback loop
[org]  {fill=#1f6f6b22, color=#1f6f6b, thick=4} !circle (300, 360) 0.16 organisms
[env]  {fill=#e2a84b22, color=#e2a84b, thick=4} !circle (960, 360) 0.16 environment
{thick=4} !arrow (${org.cx + org.r + 12}, ${org.cy - 40}) (${env.cx - env.r - 12}, ${env.cy - 40})
{thick=4} !arrow (${env.cx - env.r - 12}, ${env.cy + 40}) (${org.cx + org.r + 12}, ${org.cy + 40})
@(640, 250) {size=22px, anchor=center} act on
@(640, 470) {size=22px, anchor=center} selects
!set coords fraction
---
# Questions?
## press v for the overview
```

Copy any block above straight into the editor to see it render.
