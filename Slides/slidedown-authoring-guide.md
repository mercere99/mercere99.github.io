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
**1280 × 720**. Bare coordinates from **−1 to 1** are slide fractions. Larger magnitudes are pixels.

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
- `{{color=teal,size=48|mytext}}` sets “mytext” in teal at a font size of 48 pixels. List traits in
  any order before the `|`. Spaces around commas are optional. A color can be a palette name
  or a CSS color such as `rgb(0, 128, 128)`. A size can use `px`, `pt`, `em`, `rem`, or `%`.
  A number without a unit means pixels.
- You can include paired controls in the list and use Markdown inside the text.
  For example, `{{u, color=teal, size=48|**important**}}` is underlined and bold.
  If you repeat a color or size, the last value wins.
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
!anim results {headerfill=#4a6fb3, rules=rows} 0.5s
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
| `anim=byrow` / `bycol` / `bycell` / `all` / `none` | Choose which cells appear together on each click. The default, `none`, adds no steps. |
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

**Reveal a table on click.** Put `{anim=byrow}` before the first row. The
headings appear with the grid, and each click reveals a body row.

```text
{anim=byrow} | Concept | Meaning |
|---|---|
| Feedback | Information about the result of an action |
| Adaptation | A change in response to that feedback |
```

Here the first click shows *Feedback* and its meaning together. The second shows
*Adaptation* and its meaning. Choose `bycol` to reveal one body column per click,
from left to right, or `bycell` for one body cell per click, across each row
before starting the next. Use `anim=all` to show the header at first and reveal
the entire body on one click. On a headerless table, all rows take part. Empty
cells consume no clicks, so a header-only table adds none. Each preset reserves the full table layout from
the start. You can also choose a preset under **Insert → Table… → Reveal on click**.

The preset sets the initial cell visibility. Omit `anim` or use `anim=none` to
control it with `cells`. Content immediately after the table appears with the
last reveal. Add `...` after the table to give that content its own click.

**Reveal cells in a custom order.** Write the complete table, then target a cell with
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

Placement, label, and style prefixes can appear in **any order** before an element.

| Prefix | Purpose |
|:--|:--|
| `{x=120, y=80}` or `@(120,80)` | Place text or media at slide coordinates. The default anchor is the top-left corner. Add `anchor=center` to position the center. |
| `[label]` | Give the element a unique name so animations and `${label.member}` can target it. |
| `[label:tag1,tag2]` | Give the element a label plus reusable tags. Use `[:tag1,tag2]` when no unique label is needed. |
| `{key=val, …}` | Style overrides. |

```
[pic] {x=0.55, y=0.18, w=0.34} ![caption](image.png)
```

**Style keys** include `x`, `y`, `size`, `color`, `font`, `fill`, `stroke`, `w`, `h`, `thick`,
`align`, `valign`, `anchor`, `opacity`, `rotate`, and `z`. Shapes with text accept
`textcolor` and `pad`. Rectangles and text boxes also accept `round`.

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

Text and media participate in normal slide layout until you give them a position. In a
declaration, either `x` or `y` selects absolute placement. An omitted axis uses the value
from `@()` or the shape’s geometry, or zero if neither supplies it. A property takes
precedence for its own axis in either prefix order. For example, `@(100,80) {x=240}`
places a caption at `(240,80)`.

---

## 6. The coordinate system

A bare coordinate with magnitude at most 1 is a slide fraction. Larger magnitudes are
pixels in the 1280 × 720 space. The `x` and `y` properties also accept explicit units
such as `1px` or `-20px`. The coordinate mode determines which slide dimension a fraction uses.

- With **`!set coords fraction`** (the default), `x` uses slide width and `y` uses slide height.
  A box with `w=0.3, h=0.3` covers 30% of each slide dimension.
- With **`!set coords absolute`**, fractions on both axes use the slide height (720 px).
  A box with `w=0.3, h=0.3` is a 216 px square. The slide is `aspect` (about 1.778) units wide.
  Expressions can use the built-in values `slide_w`, `slide_h`, and `aspect` in either mode.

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

`!embed` accepts `{x=, y=, w=, h=}` or an `@()` position just like an image. Animate
its position and size together with `!anim app {x=160, y=120, w=600, h=340}`. Thumbnails show a lightweight placeholder;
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

For a rectangle or text box, you can put the whole layout in its property list, as in
`[note] {x=120, y=80, w=240, h=90} !textbox Read this first`. With `x` and `y` in the
list, `!textbox (240,90) Read this first` supplies the size. Circles, ellipses, and charts
can also take their position from properties and keep their radius or size in the directive.
On a line, arrow, or other shape defined by vertices, setting `x` or `y` moves its
first vertex and shifts the remaining vertices by the same distance.

**Any closed shape** (rect, circle, ellipse, polygon, diamond, star) can carry inner text — just
type it after the geometry, e.g. `!circle (0.74,0.52) 0.2 centered label`. Text boxes support
`fill`, `textcolor`, `size`, `align`, `valign`, `pad`, `round`, and `thick` (border).

---

## 9. Animations

To change an element’s properties, write `!anim target {property=value, ...}`. Target a
label or the current members of an `@tag`. All the listed properties share one duration
and easing. The default duration is **0.7 s**. Use `0s` for an immediate change.

In the browser, **Insert → Animation** opens with **Change Properties** selected.
Enter a target and comma-separated assignments such as `x=80, y=50, w=1120, h=400, round=18`.
Expand **Available properties** beside the field for examples.

```psl
[note] {x=200, y=160, w=240, h=100, stroke=teal, thick=3, size=24px} !textbox Read this first
...
!anim note {x=420, y=240, w=360, fill=lightblue} 0.6s
...
!anim note {h=160}
...
!anim note resize (420,180) 0.6s
...
!anim note {size=32px}
```

The first click moves the box to `(420,240)` while widening it and changing its fill. The second changes only its
height. `resize (420,180)` is shorthand for `{w=420, h=180}`. A rectangle or text box
resizes from its top-left corner, with text reflowing at its current font size and the
border keeping its thickness. The final click explicitly changes the font size.

| Property or shorthand | Effect |
|:--|:--|
| `{x=420, y=240}`, `{x=420}`, `{y=240}` | Move an element’s anchor to slide coordinates. An omitted axis keeps its current position. A flowing item starts from its visible position. On a tag, `{x=420}` aligns each member’s anchor on the same vertical line. Use `move (x,y)` on a tag to move the group with its spacing intact. |
| `{w=360}`, `{h=160}`, `resize (360,160)` | Set either dimension or both on rectangles, text boxes, images, videos, and embeds. Ordinary text, code, tables, and audio also support width. Dimensions accept PSL lengths, including pixels and slide fractions. |
| `{size=32px, textcolor=teal}` | Set the font size and text color of a text-bearing element. |
| `{fill=white, stroke=teal, thick=3, round=12px}` | Set fill, stroke, border thickness, and corner radius on a box. |
| `{opacity=0.5, rotate=15}` | Set opacity and the element’s own rotation in degrees. On a tag, each member turns about its own center. |
| `{font=Georgia, align=left, valign=top, pad=8px}` | Change the layout of text in a box. Font and alignment switch at the start of the phase while padding interpolates. |
| `{headerfill=teal, outer=3px, rules=rows}` | Animate table colors and border width. Table rules, `colwidths`, and `colalign` switch at the start. Use parentheses for column lists, e.g. `{colalign=(left,right)}`. |
| `{z=5}` | Set the stacking layer immediately. |

Each selected element must support every listed property. A warning identifies an invalid
instruction and SlideDown skips that entire line. Put `{ease=linear}` before `!anim` to
set the easing for the whole list. Use separate `!anim` lines in the same phase for
different durations or easing.

Use action verbs for movement, transforms, visibility, and content changes.

| Action | Effect |
|:--|:--|
| `hide` / `show` | Fade an element out or in. Target `label[row,col]` to fade one table cell’s contents. |
| `move (x, y)` / `path (cx,cy) (x,y)` | Move to a destination directly or along a quadratic curve. For a tag, the destination positions the selection’s top-left. |
| `translate (dx, dy)` | Move by an offset, preserving the spacing within a tag selection. |
| `point n (x, y)` | Move vertex `n` of **any** multi-point shape (line/arrow/polygon/…) |
| `scale f` | Scale a whole element, including its contents and border. A tag selection scales by the factor around its shared center. |
| `rotate deg [around (x,y)]` | Turn a label to an angle or rotate a tag selection as a group by that angle. |
| `enter effect` / `exit effect` | Bring an element in or out with an effect such as `fade` or `slideleft`. |
| `text markdown` | Instantly replace Markdown text with the remainder of the line. |
| `textstyle strike=on, bold=off` | Change whole-item text styles at the start of the phase. |
| `front` / `back` / `forward` / `backward` | Change stacking order. Tag selections retain internal source order. |

```
!anim dot move (0.75, 0.30) 1.2s
!anim arr point 2 (0.80, 0.55) 1.2s   ← these two run together (one keypress)
>>>
!anim dot {stroke=#c23b22} 0.5s       ← starts when the move finishes
```

**Existing decks.** The single-property verbs keep their original meanings. For example,
`size (w,h)` resizes a rectangle or text box, `size value` sets font size on text or width
on an image, video, or embed, and `textsize value` sets font size. The legacy `color` verb
changes the text of a labeled shape containing text. In a property list, `color` follows the
creation style and sets a shape’s stroke. Use `stroke` and `textcolor` to specify each explicitly.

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

**Presenter View** opens the audience slides in a separate window. Click ⧉, drag that window
to the projector, and press `F` there for fullscreen. The preview on your laptop follows the
projected slide and its reveals.

- Click the script to correct a typo. The change appears after a short typing pause. You can
  also edit an upcoming slide while the current one stays on screen.
- Click the preview to give the keyboard back to the slideshow. That click focuses the preview.
  Press Space or an arrow to navigate, or click a thumbnail to jump directly to a slide.
- Move the mouse over the preview to point at the same spot on the projector. Move off the slide
  to hide the pointer. You can point while the script has keyboard focus.

If an edit introduces an error on the projected slide, the console keeps showing the last
working revision while you correct it. Structural changes can restart media and embedded apps.
Each window runs its own copy of an embedded web app.

On Chromium with an extended display, the separate **▶ 2nd screen** command presents fullscreen
on the other monitor.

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
PREFIXES           {x=120, y=80} or @(x,y)    [label:tag1,tag2]    {style}
NAMED STYLES       !style name {key=val, ...}    {$name, local=override}
STYLE KEYS         x y w h size color font fill stroke thick align valign anchor opacity z
                   + shapes/boxes: textcolor pad round tint dim
IMAGES/BG          ![cap](url)   !bg(url|#hex)   !dim 0.4   !embed(url)
SHAPES             line arrow circle ellipse rect textbox polygon polyline
                   triangle diamond star curve   (closed shapes hold inner text)
ANIMATE label|@tag {x=420, y=240, w=360}    {h=160}    {size=32px}    resize (w,h)
                   hide show   move (x,y)   translate (dx,dy)   point n (x,y)   scale f   rotate deg
                   text   textstyle   {z=5}   front/back/forward/backward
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
