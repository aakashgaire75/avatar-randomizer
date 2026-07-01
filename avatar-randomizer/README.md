# Avatar Forge — Random Avatar Generator

A polished, portfolio-ready avatar randomizer built with **plain HTML, CSS, and JavaScript** — no frameworks, no image assets, no backend. Every avatar is assembled live as layered SVG shapes.

## How to run it

1. Unzip the folder.
2. Open it in VS Code: `File → Open Folder…`
3. Easiest way to preview: install the **Live Server** extension, right-click `index.html` → **Open with Live Server**.
   - You *can* also just double-click `index.html` to open it directly in a browser — everything works, since there are no server-side dependencies.
4. That's it. No `npm install`, no build step.

## Files

```
avatar-randomizer/
├── index.html   → page structure (stage, controls, tabs, gallery)
├── style.css    → design tokens, dark/light themes, accent colors, animations
├── script.js    → all logic: layers, rendering, randomization, rarity, storage
└── README.md
```

## Features implemented

- **11-layer system**: Background, Skin Tone, Hair Style, Hair Color, Eyebrows, Eyes, Eye Color, Mouth, Hat, Accessory, Special Effect → **4,000,752,000** possible combinations (see the stats panel).
- **Smart randomization rules**: full-coverage hats (helmet / wizard hat / crown-adjacent) automatically hide the hair layer underneath instead of clipping through it.
- **Rarity system**: Common → Rare → Epic → Legendary → Mythic, weighted 60/25/10/4/1. An avatar's overall rarity is the rarest single trait it rolled. Legendary/Mythic rolls get a glowing frame, a badge animation, and a toast.
- **9 presets** (Random, Cute, Cool, Professional, Fantasy, Sci-Fi, Monster, Gamer, Royal) that bias the odds toward tagged traits instead of just filtering — everything stays a true random roll.
- **Per-layer locks**: 🔒 a layer, hit Randomize, and only the unlocked layers re-roll.
- **History**: every roll is kept in memory; ← Prev / Next → walk back and forth.
- **Favorites gallery**: saved to `localStorage`, survives page reloads, nothing leaves the browser.
- **Seeds**: every avatar has a numeric seed. Punch a seed into the "Recreate a seed" box (or share the URL — the seed lives in `?seed=`) and you get the *exact* same avatar back, deterministically.
- **Random name + personality generator**: name, mood, "power", weakness, favorite food, job, power level, IQ, magic %, and luck stars — all derived from the same seed, so they're reproducible too.
- **Download**: export the current avatar as PNG or raw SVG.
- **Dice-roll animation**: a short slot-machine-style sequence plays before each reveal.
- **Sound effects**: tiny synthesized beeps (Web Audio oscillators) for clicks, rolls, and legendary reveals — no audio files to ship. Toggle with the speaker icon.
- **Themes**: light/dark mode toggle + 5 accent colors.
- **Achievements**: 11 unlockable milestones tracked in `localStorage`, shown as toasts and in the Achievements tab.
- **Responsive & accessible**: single column on mobile, visible keyboard focus states, `aria-*` labels on interactive controls, `prefers-reduced-motion` respected, alt text/title on the generated SVG.

## Extending it

- Add more options to any layer in `script.js` → the `LAYERS` array — the rarity system, presets, and stats panel all update automatically since they read from that single source of truth.
- Add a new preset by adding an entry to `PRESETS` with a `boost` map of `{ tag: multiplier }`, then tag relevant options with that tag.
- Want real art instead of geometric SVG shapes? Swap each option's `render()` function to return an `<image>` tag pointing at your own asset — the layering/locking/history/rarity logic doesn't care how a layer is drawn.
