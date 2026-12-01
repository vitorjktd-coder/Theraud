# RING BELLES — Pixel Prize Fight

A complete, playable neon pixel-art boxing game. Pick your fists, guard your chin, and
fight through three stylized rivals to become the Belle of the Brawl.

![RING BELLES title screen](screenshots/final-fight.png)

## Play

The game is a static site with no build step and no external assets. Serve the folder and
open it in a browser:

```sh
python3 -m http.server 8080
# then visit http://localhost:8080
```

Or use the included helper:

```sh
./start.sh
```

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | `A` / `D` or `←` / `→` | ◀ / ▶ |
| Jab (fast, light) | `J` | JAB |
| Hook (heavy, wide) | `K` | HOOK |
| Uppercut (heavy, high) | `L` | UPPER |
| Guard | `S` or `↓` | GUARD |
| Star Super (when meter is gold) | `Space` | ★ |
| Pause | `P` | — |
| Confirm / continue | `Enter` | on-screen button |

## The card

- **ROXY RIOT** — The Pink Comet (you).
- **MIMI MAYHEM** — The Blue Bomb. Fast and scrappy.
- **VELVET VEX** — The Night Queen. Technical and punishing.
- **BIANCA BLITZ** — The Golden Glove. Heavy hands, high aggression.

Each bout is best of three rounds. Win two rounds — by KO or on the judges' cards — to
advance. Beat all three challengers to take the crown. Rounds run 60 seconds; a tied
score after three rounds goes to sudden death.

Landing hits charges the **Star** meter. At 100 it turns gold: hit `Space` / ★ for a
34-damage super with a guard break. Guarding drains stamina, and low stamina slows your
recovery, so pick your moments.

## Features

- 480×300 pixel-art canvas, CSS-upscaled with nearest-neighbour rendering.
- Fully procedural fighters, portraits, arena, logo, and particle effects — zero image assets.
- Synthesized WebAudio sound kit (bell, punches, blocks, KO, crowd).
- HUD with health, stamina, star meter, round pips, timer, and combo counter.
- Title, fight, pause, victory, defeat, and champion screens.
- Responsive layout with dedicated mobile portrait card and touch controls.
- Screen shake, hit-stop, impact popups, confetti, and reduced-motion support.

## Notes and assumptions

- Built as a self-contained HTML5 Canvas game using ES modules; no framework or bundler.
- The fighters are fictional, adult, and presented in a playful arcade style.
- Best experienced in landscape on phones and on desktop. Sound starts after the first input
  because browsers require a user gesture before playing audio.
- Tested in Chromium at 1440×900 and 390×844.

## OMGithub

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Remixed using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/vitorjktd-coder/Theraud)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/vitorjktd-coder/Theraud)

- 🎮 [Open the project](https://go.ondev.store/vitorjktd-coder/Theraud).
- ✨ [Remix this project](https://go.ondev.store/vitorjktd-coder/Theraud?remix=1).
- 💻 [Explore the source](https://github.com/vitorjktd-coder/Theraud).
- 🛠️ [Check build runs](https://github.com/vitorjktd-coder/Theraud/actions).
- 🐛 [Report an issue](https://github.com/vitorjktd-coder/Theraud/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/vitorjktd-coder).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
- 🧬 [Explore the remix source](https://github.com/vitorjktd-coder/Theraud).
<!-- omgithub:readme:end -->
