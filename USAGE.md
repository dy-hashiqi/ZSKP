# ZSKP 使用说明

> 给一个主题，出一支 4:3、约两分钟、图纸体代码动画的科普短视频。画面全部由 Canvas 逐帧渲染，不靠提示词，不靠特效，专治「PPT 感」。

---

## 一、它解决什么问题

普通 AI 视频（文生视频、模板排版）做科普，出来的东西通常是这样：一页标题、一页要点、一页配图，画面之间硬切，观众三秒就划走。

ZSKP 走的是另一条路：**把知识画成一张会动的工程图纸**。

- 全片共用一个世界坐标，所有零件一次性摆在图纸上，靠相机推拉摇移去「看」，而不是一页页换版；
- 同一个零件在片子里始终是同一个对象，可以追踪它从蓝变橙、从液态变气态、从静止到流动；
- 文字只是贴在零件上的标注和读数，不是页面标题；
- 每一句口播对应一次状态变化，镜头是连续的，没有硬切。

结果就是：画面信息密度高、物理关系看得见、不像幻灯片。

**它不适合**：实拍风、写实人物、影视剪辑、纯文字卡片排版。这类需求不要用本技能。

---

## 二、安装（一次性，约 2 分钟）

1. 把 `ZSKP/` 整个目录放进 Skills 目录，路径必须是 `…/skills/ZSKP/SKILL.md`，不要多套一层目录。
2. `scripts/ template/ assets/ references/` 一个都不能漏——**只拷 `SKILL.md` 等于没装**。
3. 进 `scripts/` 装依赖：`npm install`（装 Playwright 与 tone）。
4. 自检：

```bash
node scripts/check-env.mjs
```

输出里 `[missing]` 必须清零，`[warn]` 尽量修，`[optional]` 不影响出片。

### 依赖清单

| 依赖 | 用途 | 装法 |
|---|---|---|
| Node 18+（推荐 20） | 跑渲染、合成、验收脚本 | Windows `winget install OpenJS.NodeJS.LTS`；macOS `brew install node` |
| ffmpeg / ffprobe | 逐帧合成、音频处理、验收 | Windows `winget install Gyan.FFmpeg`；macOS `brew install ffmpeg`；Linux `apt install ffmpeg` |
| Playwright + Chromium | 逐帧截图（核心） | `npm install`，必要时 `npx playwright install chromium` |
| 无头浏览器 | 同上 | 优先复用本机已有 Chrome/Edge：设置 `CHROME_PATH` 指过去，通常一次就过 |
| pyftsubset（fonttools + brotli） | 中文字体子集化 | `pip install fonttools brotli` |
| Noto Sans CJK | 中文源字体 | 包内 `template/fonts/*.woff2` 已含 400/700/900 三档子集，可直接开工 |

Playwright 装在非默认路径时，先设两个环境变量：

```bash
export PLAYWRIGHT_BROWSERS_PATH=$HOME/.cache/ms-playwright
export CHROME_PATH=$HOME/.cache/ms-playwright/chromium-<版本>/chrome-linux64/chrome
```

装完后要**真的渲一帧**确认能出图，不能只看 check-env 的文字结论：

```bash
node scripts/render.mjs <项目目录> --still 8
```

---

## 三、怎么用：一句话触发

在对话里说：

> 用这个主题：为什么微波炉加热中间总是凉的

或者直接复制固定触发句（改掉 `XXXX` 就行）：

> 帮我生成科普视频，比例 4 比 3，有口播和音效，不要 BGM，拒绝 PPT 感，最终输出的视频要是一部高质量的第一人称科普，画面要丰富，不能太简单和只有文字，要信息量足够的。整个过程由你自主创作，无需我确认。用这个主题：XXXX

技能命中后**不再向你提问**，按默认规格一路做完再交付。只有三种情况会停下来：主题本身存在事实歧义、涉及真实人物/医疗用药结论、你的要求和默认规格硬冲突。

### 默认规格（不说就按这个来）

| 项 | 默认值 |
|---|---|
| 画幅 | 1440×1080（4:3），30 fps |
| 时长 | 115–125 s，由口播真实长度决定 |
| 声音 | 第一人称口播 + 音效 + 指定 BGM（画面定长、BGM 裁到片长） |
| 分段 | 15 段左右，每段 5–12 s |
| 视觉 | 浅纸底工程图纸 + 同一物体变色追踪 |
| 节奏 | 一句口播 = 一个画面动作，连续镜头，无硬切 |
| 确认 | 全程自主，只交成品 |

---

## 四、它内部怎么跑（九步）

你不需要懂这些，但知道顺序有利于判断进度和排查问题：

1. **验环境**：跑 `check-env.mjs`，缺什么自己补，补到 `ready`。
2. **建工程**：`new-project.sh <项目目录>`，从 `template/` 复制一套已验收的图纸机。
3. **写口播稿**：15 段，先有稿再有画面——稿子决定画面的节拍。
4. **合成口播**：分段 TTS，锁同一个音色，语速校准到 4.4–4.6 字/秒，产出 `audio/narration.wav` 与真实时间轴 `narration.json`。
5. **画图**：改 `index.html`（保留 1–205 行的绘图基座，重写零件与分镜）+ 改 `timeline.js`（`DUR / NARR / SHOTS / CAM / CUES`）。
6. **静帧自查**：`render.mjs --still ... --sheet`，把拼图拉出来逐条对照构图坑（贴边、切半截、文字压箭头等）。
7. **音效**：`score.mjs` 只写音效（30–45 个触发点），不写配乐。
8. **混音 + 终渲**：BGM 按片长裁掉 → 口播降噪混音 → 3594 帧整片渲染（dpr 2，约 15–20 分钟，这是全程唯一慢步骤）。
9. **验收**：`inspect.mjs` 查尺寸/帧率/时长/音轨/响度/黑帧，九项必须 PASS。

**_必须静帧过关再整片渲染_**。反复整片渲是最浪费时间的做法。

---

## 五、你会拿到什么

- 一支 MP4 成片，文件名用主题命名，1440×1080 / 30 fps / 约两分钟 / 带音轨。
- `brief.md`：需求与口径。
- `script/narration-script.txt`：完整口播稿。
- `qa/review_log.md`：改了什么、还差什么。
- 可编辑源码：整套 Canvas 图纸代码 + 时间轴，随时能改一句话、一个零件、一个镜头。

口播稿是 AI 写的，交付说明里会如实标注，不会伪造成「用户原稿」。

---

## 六、选题：什么样的主题能出片

**好选题** = 有一个「大家都以为对、其实反了」的常识点，而且这个点能被一台机器或一个过程演出来。

- 空调不制造冷气，它只是把热搬走
- 微波炉不是从里往外热，而是外层先热、内部靠传导
- 保温杯不保温，它只是让热三样渠道都走不快

**差选题** = 只是名词解释（「什么是熵」）。遇到这种，把它改写成「熵到底在干什么」，并找一个物理载体：一张图、一台设备、一个日常场景。

纯概念主题（熵、概率、阻尼）必须落到具体载体上，否则画面无从下手。

### 片子骨架（七拍）

1. 反直觉钩子（0–5 s）：一句否定常识的断言。
2. 纠正常识（5–13 s）：给出一个动词——搬、借、换、骗、偷，全片围绕它讲。
3. 机制拆解（13–75 s）：按物理顺序走 3–4 个部件，每个部件都有「进去是什么、出来是什么」的可见变化。
4. 二次打击：指出观众以为看懂、其实看错的地方。
5. 数字（75–85 s）：一个能算的量，不用形容词。
6. 概念命名（85–95 s）：给它一个名字，那就是记忆点。
7. 反转收束（95–120 s）：把机制倒过来用一次，落一句能被单独引用的金句。

---

## 七、想改东西，改哪里

| 想改 | 改这里 |
|---|---|
| 时长 | `timeline.js` 的 `DUR`，并同步重裁 BGM |
| 画幅 / 帧率 | `render.mjs` 的 `--size` 与 `--fps`（默认 1440x1080 / 30） |
| 口播文案 | `script/narration-script.txt`，改完必须重新合成音频并更新 `narration.json` 时间轴 |
| 零件长什么样 | `index.html` 206 行以后的具体绘制函数 |
| 镜头怎么走 | `timeline.js` 的 `CAM` 关键帧（缓入缓出，关键帧间距 2–8 s） |
| 音效 | `score.mjs`，只写音效，别往里塞配乐 |
| BGM | `assets/bgm/bgm.mp3`；换文件后同样按 `DUR` 裁剪，不循环 |
| 字体出现豆腐块 | 跑 `bash scripts/make-fonts.sh <项目目录>` 重新子集化 |

**不要动**的部分：`render(t)` 的契约、`loadFonts` + `READY` 的收尾、`camAt` 的调用方式。这三样一动，整条渲染链就断。

---

## 八、常见问题

| 现象 | 原因 | 处理 |
|---|---|---|
| `No usable headless browser` | Playwright 版本与已装 Chromium 版本号对不上 | 先设 `CHROME_PATH` 复用本机 Chrome/Edge；确实没有再 `npx playwright install chromium` |
| 下载浏览器极慢 | 国内直连慢 | 设 `PLAYWRIGHT_DOWNLOAD_HOST=https://cdn.npmmirror.com/binaries/playwright` 走镜像 |
| 文字变豆腐块 | 字体子集不含新字 | `make-fonts.sh` |
| 渲出来一片空白 | `render(t)` 抛错或 `READY` 没置位 | 打开 `preview` 看控制台报错 |
| 读数单位重叠 | `readout` 的 align 分支宽度算错 | 见 `references/visual-kit.md` |
| 整片渲染太慢 | 正常，3594 帧 | 先用 `--range 0:6:2` 抽段验，别反复整片渲 |
| 验收 `source` 一项 FAIL | 稿子是 AI 写的，`provenance: ai-written` | **这是已知假阳性，不要伪造 provenance**；其余九项 PASS 即可 |

更多细节见 `references/`：`visual-kit.md`（基座 API）、`camera.md`（取景经验值）、`sound.md`（TTS 与音效配方）、`qa.md`（验收与故障）。

---

## 九、一句话原则

> 画面发生在代码和时间轴里，不在提示词里。

所有「不像 PPT」的效果，都来自同一件事：**一套世界坐标 + 连续的相机 + 对象自身可追踪的状态变化**。理解了这句，其余都是工程细节。
