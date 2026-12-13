# 科普视频·图纸体代码动画（ZSKP）

一个可以「给主题就出片」的技能包：4:3、约两分钟、第一人称口播 + 音效 + 指定 BGM（画面定长、BGM 裁到片长）、图纸体代码动画、高信息密度，专门用来避开 PPT 感。

**完整使用说明见 [USAGE.md](USAGE.md)**：安装与自检、一句话触发、九步流水线、选题方法、参数改哪里、常见故障，全在里面。

## 安装

1. 解压 `ZSKP.zip`。
2. 把整个 `ZSKP/` 目录放进你的 Skills 目录（豆包/Claude 的 `skills/` 或 `.user_skills/`）。
3. 目录结构应是 `…/skills/ZSKP/SKILL.md`（SKILL.md 必须在技能根目录，不要多套一层）。
4. 装完先自检：`node scripts/check-env.mjs`。**缺什么自己补，补到 `ready` 再开工**——补法见 `SKILL.md`「安装即自检 · 环境自补」，不要停下来让用户装环境。

## 依赖

| 依赖 | 用途 | 检查 |
|---|---|---|
| Node 20+ | 跑渲染/合成脚本 | `node -v` |
| ffmpeg / ffprobe | 截帧合成、音频处理、验收 | `ffmpeg -version` |
| Playwright + chromium | 逐帧截图 | `node scripts/check-env.mjs` |
| pyftsubset（fonttools） | 中文字体子集化 | `pyftsubset --help` |
| fonts-noto-cjk | 中文字体源 | `fc-list \| grep "Noto Sans CJK"` |

本机 Playwright 若不在默认路径：

```bash
export PLAYWRIGHT_BROWSERS_PATH=$HOME/.cache/ms-playwright
export CHROME_PATH=$HOME/.cache/ms-playwright/chromium-<版本>/chrome-linux64/chrome
```

## 用法

在对话里说：

> 用这个主题：XXXX

或直接甩固定触发句（见 `assets/trigger.md`，把 XXXX 换成你的主题）。技能会自动按 SKILL.md 的流程走完，中途不打扰你。

## 包里有什么

- `SKILL.md`：七拍结构、六条反 PPT 硬规则、命令级工作流、验收门槛。
- `template/`：一支**已验收成片**的完整源码（主题：空调不制造冷气）。它的价值是那套绘图基座（纸纹、世界坐标、相机、引线、读数、剖面、仪表、流动标注），不是那个主题。
- `scripts/`：`new-project.sh`（一键建工程）、`make-fonts.sh`（按文本重做字体子集）、`render.mjs` / `audio.mjs` / `narration.mjs` / `inspect.mjs`。
- `references/`：`visual-kit.md`（基座 API）、`camera.md`（取景经验值）、`sound.md`（TTS 流程 + 音效配方）、`qa.md`（验收与故障）。
- `assets/`：固定触发句、固定 brief。

## 一句话原则

画面发生在代码和时间轴里，不在提示词里。所有「不像 PPT」的效果，都来自同一套世界坐标 + 连续的相机 + 对象自身可追踪的状态变化。
