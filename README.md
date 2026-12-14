# Button Pop

**Button Pop** is the open-source English edition of the WeChat mini-game 纽扣消消消 — a portrait physics puzzle built with **Cocos Creator 2.4.15**.

Drag to aim, release to launch a volley of balls, and bounce them into numbered buttons to chip the numbers down to zero. Every shot drops the stack one row: clear all falling buttons before a numbered one crosses the red line.

<p align="center">
  <img src="docs/screenshots/hall.png" width="240" alt="Button Pop level select" />
  <img src="docs/screenshots/aim.png" width="240" alt="Aiming a volley" />
  <img src="docs/screenshots/action.png" width="240" alt="Balls breaking numbered buttons" />
</p>

## Features

- 100 playable levels (`assets/resources/map/mapdata1.txt` … `mapdata100.txt`)
- Touch aiming with a live trajectory line and physics ricochets
- Numbered buttons, multi-hit and fixed obstacles, line-clear and splitter power-ups
- Star ratings and best-shot records stored locally (level 1 is pre-tuned; tune the rest in `LevelStars.js`)
- First-run tutorial in English
- Optional rewarded-video revive, disabled until you plug in your own WeChat ad-unit ID

## Screenshots

| How to play | Pause menu |
| :-: | :-: |
| <img src="docs/screenshots/tutorial.png" width="300" alt="How to play" /> | <img src="docs/screenshots/pause.png" width="300" alt="Pause menu" /> |

## Run it

1. Install **Cocos Creator 2.4.15** (the project is not compatible with Creator 3.x).
2. Open this folder as a project in Cocos Creator.
3. Build with the **wechatgame** platform.
4. Open the generated `build/wechatgame` folder in WeChat DevTools.

The repository ships with the WeChat tourist AppID (`touristappid`) so the project opens without an account. Replace it with your own AppID in `project.config.json` (and in `settings/builder.json` for Cocos builds) before publishing.

To enable the revive offer, set `REVIVE_AD_UNIT_ID` in `assets/scripts/game/RewardedRevive.js` to your approved WeChat rewarded-video ad unit.

## Project layout

| Path | What it is |
| --- | --- |
| `assets/scene/` | Hall (level select) and game scenes |
| `assets/scripts/game/` | Game flow, levels, stars, revive |
| `assets/scripts/` | Ball physics, button rendering, audio |
| `assets/resources/map/` | Level data, one file per level |
| `assets/resources/pfx/` | Sound effects and music |
| `settings/builder.json` | Cocos build settings |

## License

[MIT](LICENSE) © 2026 KatyKKK-c

---

中文：**Button Pop** 是微信小游戏《纽扣消消消》的英文开源版，使用 Cocos Creator 2.4.15 开发，含 100 关。用 Cocos Creator 2.4.15 打开、构建 wechatgame 平台，再用微信开发者工具导入 `build/wechatgame` 即可运行。源码以 MIT 许可证开源。
