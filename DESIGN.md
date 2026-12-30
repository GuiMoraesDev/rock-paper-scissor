---
name: Rock Paper Scissors
description: A funny card game in a painted 16-bit world
colors:
  ink: "#241838"
  night: "#1a1c40"
  indigo: "#222858"
  indigo-light: "#38447a"
  indigo-hover: "#455490"
  indigo-faded: "#2a3058"
  cream: "#fff4d8"
  parchment: "#fcf6e4"
  soft: "#ccd8ec"
  soft-faded: "#b4bcd8"
  gold: "#fcdc80"
  peach: "#ffc0a0"
  teal: "#2c7070"
  mint: "#acdcac"
  lilac: "#dcc8f0"
typography:
  body:
    fontFamily: "Jersey 15, monospace"
    fontSize: "1.875rem"
    fontWeight: 400
    lineHeight: "1.75rem"
  title:
    fontFamily: "Jersey 15, monospace"
    fontSize: "3.75rem"
    fontWeight: 400
    lineHeight: "2.875rem"
rounded:
  none: "0"
spacing:
  edge: "0.5rem"
  stack: "0.625rem"
  gap: "0.75rem"
components:
  button-plain:
    backgroundColor: "{colors.indigo-light}"
    textColor: "{colors.cream}"
    padding: "0.5rem 0.875rem 0.625rem"
    height: "3.25rem"
  button-plain-hover:
    backgroundColor: "{colors.indigo-hover}"
  button-main:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
    height: "3.25rem"
  button-selected:
    backgroundColor: "{colors.teal}"
  button-disabled:
    backgroundColor: "{colors.indigo-faded}"
    textColor: "{colors.soft-faded}"
  input:
    backgroundColor: "{colors.parchment}"
    textColor: "{colors.ink}"
    height: "3.5rem"
  window:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.cream}"
    padding: "0.75rem"
---
# Design System: Rock Paper Scissors

## Overview
**Creative North Star: "The Painted Clearing"**

Every screen is the same forest clearing, painted in 16-bit pixels. Rock, Paper and Scissors are card characters with faces, and Tick is a small alarm clock with no patience. The tone is playful and teasing. The world is one canvas. The controls are ordinary page elements placed on top of it. All art is original and drawn by the scripts in `art/`. Run `npm run art:build` after a change there.

**Key Characteristics:**
- One painted place, with day, dusk and night versions.
- Indigo windows in brass frames.
- One pixel font and hard edges.
- Motion in 12 steps a second.

## Colors
Dusky indigo and violet shadows, warm cream and gold light.

### Primary
- **Gold** (`gold`): headings, scores and the game code. The main button uses three flat gold bands, `#fce69c`, `#f8d46c` and `#eebc58`.
- **Indigo** (`indigo`, `indigo-light`, `indigo-hover`): windows, plain buttons and their hover state.

### Secondary
- **Teal** (`teal`): the selected choice, always with a gold ring.
- **Mint and Lilac** (`mint`, `lilac`): your marker and your rival's marker. Name and side say the same thing.
- **Peach** (`peach`): errors, a loss and the last seconds.

### Neutral
- **Cream** (`cream`): text on dark, and the focus ring.
- **Soft** (`soft`): secondary text.
- **Parchment** (`parchment`): fields and speech bubbles, with ink text.
- **Ink and Night** (`ink`, `night`): outlines, text shadow and tags; page background and modal backdrop.

**The Quiet Red Rule.** Hot red (`#dc4c3c`) appears only in Tick's temper and in bars that are running out. Nothing else shouts.

## Typography
**Font:** Jersey 15 at weight 400, with a monospace fallback. It is drawn on a 15 px grid, so sizes are multiples of 15 art pixels.

- **Title** (`title`): win, lose and draw titles, round numbers and code boxes.
- **Body** (`body`): everything else, including headings, buttons and labels. Headings stand out by gold, not by size.

**The Two Sizes Rule.** Interface text is 1.875rem or 3.75rem. The lobby's game code is the one exception, at 5.625rem, because friends read it aloud. Text on dark has a hard ink shadow (0.125rem, no blur). Text on parchment or gold has none. The logo, hit words and damage numbers are sprites, not type.

## Layout
**The Eight Pixel Rule.** `1rem` is always 8 art pixels. A position on the canvas divided by 8 is its position in rem.

- **Phone (default):** the scene is 195 art pixels wide. Up to 480 px it fills the screen, or shrinks to keep 336 art pixels of height on short phones. Above that it is centred. You are at the bottom and the rival is at the top.
- **`wide:` layout:** needs 960 x 600 or more and a 5:4 shape or wider. The scene fills the window and shows at least 480 x 300 art pixels. You are on the left and the rival is on the right. Art pixels snap to whole pixels, or half pixels on dense screens. Wider windows show more forest, not stretched art.
- The `wide:` query lives in both `tailwind.config.js` and `globals.css`. Change them together.
- `arrangeStage` in `src/lib/stage/` holds every scene position. Scores and seats stay in place from the choice to the fight.
- Windows sit 0.5rem from the edge. On phones, name and code windows sit at the top, clear of the keyboard. In `wide:` they sit at the bottom centre.

## Elevation & Depth
Depth is drawn with hard pixel bevels: a light edge at the top left, a dark edge at the bottom right and an ink outline. There is no blur. On the canvas, cards and characters stand on a flat oval shadow. Exact shadows are in `tailwind.config.js`.

## Shapes
Corners are square. Windows use the nine-slice brass frame `frame.png` over the woven `weave.png`. Icons are drawn on a 16 x 16 pixel grid with crisp edges.

## Components
### Scene and controls
- **Canvas:** `Stage` paints the scene, cards, characters, Tick and bars with the `paint*` functions. It is hidden from screen readers and never smooths pixels.
- **DOM:** text, buttons, fields, windows and bubbles are real elements. A painted thing that can be pressed gets a real button over it (`HotSpot`, `MoveButtons`).
- What matters on the canvas is also announced as text.
- The game has hidden styles. Their data lives in `src/constants/art-styles.constants.ts`.

### Buttons, fields and windows
Buttons are chunky and bevelled. Use one gold `main` button per choice and `plain` for the rest. Icon buttons are 2.75rem square. Pressing darkens the button. Disabled buttons lose the bevel. Focus is a 0.25rem cream outline.

Fields are parchment with an ink and brass edge. The outer ring turns gold on focus and peach on error. The error text sits below the field. Windows, modals and toasts share `windowVariants`. Status tags are plain ink boxes with a brass edge.

### Cards
- A card is 56 x 80 art pixels. Empty seats are drawn with a dashed gold line.
- The four backs are Lucky the coin, Sunny the egg, Dozy the moon and Boo the ghost. If both players choose the same back, the second player gets the `-alt` colours. The lobby and match screens use `getCardBackSprite` for this.

### Tick
- **Small:** about 60 art pixels tall, three quarters of a card. Tick stands beside the cards and never covers them while you choose.
- **Bubble close:** the bubble sits right above Tick's head and stays inside the screen.
- **Mood:** Tick goes from calm to impatient to angry as time runs out. The face marks, bar and number show the same time. Without a timer Tick stays calm. It is loud, never insulting.

### Motion
The canvas moves in 12 steps a second, and CSS motion uses `steps()`. A fight lasts 3.9 seconds, or 4.4 for a draw. It only acts out the result, and players can skip it. With reduced motion the canvas is still, the fight goes straight to its result and the logo does not drop in. On the final results the match winner cheers and the loser sees stars. Poses, text and scores still change.

### Sound
Sounds are short notes made in the browser, with no audio files. Every sound comes with something visible. The mute button is on every screen and is remembered. Reduced motion skips the fight sounds.

## Do's and Don'ts
### Do:
- **Do** size and place things in `rem`, so they line up with the art.
- **Do** use `Stage`, `Window` and `Button` for new screens.
- **Do** pair every sound and colour signal with text or a visible change.
- **Do** check `isStill` in every new `paint*` function that moves something.
- **Do** keep flashes at three a second or fewer.

### Don't:
- **Don't** show the moves as human hands. The owner rejected them; the moves are characters.
- **Don't** use aggressive colours. The owner rejected them.
- **Don't** make Tick big or move its bubble away from its head. The owner rejected a big Tick.
- **Don't** copy art or characters from other games. The owner wants original art only.
- **Don't** add new text sizes, rounded corners, blurred shadows or smooth gradients.
