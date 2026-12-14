# Button Pop

**Button Pop** is the open-source English edition of the WeChat mini-game 纽扣消消消 — a portrait physics puzzle built with **Cocos Creator 2.4.15**.

Drag to aim, release to launch a volley of balls, and bounce them into numbered buttons to chip the numbers down to zero. Every shot drops the stack one row: clear all falling buttons before a numbered one crosses the red line.

<p align="center">
  <img src="docs/screenshots/hall.png" width="240" alt="Button Pop level select" />
  <img src="docs/screenshots/aim.png" width="240" alt="Aiming a volley" />
  <img src="docs/screenshots/action.png" width="240" alt="Balls breaking numbered buttons" />
</p>

## Play on Android

<p align="center">
  <a href="https://github.com/KatyKKK-c/button-pop/releases/latest/download/ButtonPop.apk"><b>⬇ Download Button Pop.apk (3.5 MB)</b></a><br/>
  Android 6.0+ · offline · no account needed
</p>

1. Tap the download button on your Android phone.
2. If the browser asks, allow it to install apps from this source.
3. Open the downloaded file and tap **Install**.
4. Launch **Button Pop** and play.

The APK is this same game, wrapped in a WebView. It is self-signed and not listed in an app store, so Android may show an “unknown app” warning — tap *Install anyway*. The wrapper source is in `android/`.

## How to play

- **Drag to aim and release to shoot** a volley of balls. One volley = one shot.
- Bounce the balls into numbered buttons to bring the numbers down to zero.
- Each shot drops the whole stack one row — **don’t let a numbered button cross the red line**.
- Grab bonus buttons before they fall off the bottom.
- Clear all falling buttons to finish a level. There are 100 levels.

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
| `android/` | Minimal WebView wrapper and build script for the APK |

## License

[MIT](LICENSE) © 2026 KatyKKK-c

---

**中文速览**

**下载安装**：在安卓手机上点上方 “Download Button Pop.apk” → 浏览器提示“允许安装未知应用”时选允许 → 打开下载好的 APK → 安装 → 打开 **Button Pop** 就能玩。单机离线，不用登录，约 3.5 MB。

**怎么玩**：按住屏幕拖动瞄准，松手发射一串小球（算一回）；撞击带数字的纽扣，把数字打到 0 就消除；每发射一次整排纽扣下落一行，数字纽扣碰到红线就失败；奖励道具掉出底部会消失；清空所有下落中的纽扣即过关，共 100 关。

**开发者**：源码是 Cocos Creator 2.4.15 项目，用 Cocos Creator 打开、构建 wechatgame / web-mobile 平台即可；安卓壳源码在 `android/`。MIT 许可证开源。
