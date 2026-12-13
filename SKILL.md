---
name: ZSKP
description: 输入一个科普主题，直接产出一支 4:3 / 约两分钟 / 第一人称口播 + 音效 + 指定 BGM（画面定长、BGM 裁到片长）、图纸体代码动画的高信息密度科普短视频（MP4 + 可编辑源码）。画面全部由 Canvas 代码逐帧渲染，靠连续的相机运动、剖面、读数、尺寸线、能量流把物理/机制讲清楚，专门用来避开「PPT 感」。适用于原理科普、机制拆解、产品原理、生活常识、科技解释类主题。不用于实拍、写实人物、影视剪辑，也不做纯文字卡片的排版视频。
---

# 科普视频・图纸体代码动画

**一句话**：给我一个主题，我把它拍成一张会动、会剖开、会读数的工程图纸，配冷静笃定的口播，两分钟内讲完，全程不用一句动画特效去凑。

**这不是文生视频**。画面是我用 Canvas 2D 代码画出来的矢量图纸，`render(t)` 逐帧确定性渲染，3594 帧交给 ffmpeg 合成。创作发生在代码和时间轴里，不在提示词里。这条路线唯一的意义就是：**它不像 PPT**，因为镜头是连续的、对象是同一个、信息是可标注的。

---

## 安装即自检 · 环境自补（硬规则，优先于本文其余全部内容）

**把本包装进个人技能库之后，第一件事不是写稿，不是建工程，是验环境、补环境。**缺什么自己装，不把「请先安装 XXX」这种活推回给用户，也不因为少一个工具就停工。

### 安装动作（自己动手，不走用户）

1. 解压后把整个 `ZSKP/` 放进技能库（`skills/ZSKP/` 或 `.user_skills/zskp/`），确认 `SKILL.md` 就在技能根目录，`scripts/ template/ assets/ references/` 一个都不能少（只拷 SKILL.md 等于没装）。
2. 装完立刻跑：`node <技能根>/scripts/check-env.mjs`。
3. 逐行读输出：`[missing]` 必须清零，`[warn]` 尽量修，`[optional]` 收尾时再处理。

### 自检清单（缺一项补一项）

| 缺失项 | 判定 | 自己补的办法 |
|---|---|---|
| Node 18+ | `node -v` < v18 | Windows `winget install OpenJS.NodeJS.LTS`；macOS `brew install node`；Linux 用 nvm 装 LTS |
| ffmpeg / ffprobe | 命令不存在，或 `-filters` 里缺 `tmix`/`loudnorm`/`ebur128`/`freezedetect` | Windows `winget install Gyan.FFmpeg`；macOS `brew install ffmpeg`；Linux `apt install ffmpeg`。装完重开一个 shell 让 PATH 生效 |
| Playwright | `scripts/node_modules/playwright` 不存在 | 进 `scripts/` 跑 `npm install`（`package.json` 已声明 playwright ^1.55 与 tone 15.1.22） |
| 无头浏览器 | check-env 报 `No usable headless browser` | 按顺序来，别一上来就下载：① 复用本机已有浏览器——`%LOCALAPPDATA%\ms-playwright\chromium-*\chrome-win64\chrome.exe`（macOS/Linux 是 `chromium-*/chrome-mac/…`、`chrome-linux64/chrome`），或系统的 Chrome / Edge，把 `CHROME_PATH` 直接指过去，通常一次就过；② 本机确实没有，才 `npx playwright install chromium`，下载慢（国内常见几百 KB/s）就设 `PLAYWRIGHT_DOWNLOAD_HOST=https://cdn.npmmirror.com/binaries/playwright` 走镜像 |
| pyftsubset（fonttools + brotli） | `pyftsubset --help` 报错，或子集化时缺 brotli | `pip install fonttools brotli` |
| Noto Sans CJK 源字体 | `make-fonts.sh` 找不到源字体 | 先用包内 `template/fonts/*.woff2`（已带 400/700/900 三档子集）直接开工；必须重做子集再装 `fonts-noto-cjk`（Linux）/ `brew install --cask font-noto-sans-cjk`（macOS）/ Windows 从 Google Fonts 下 Noto Sans SC |
| tone.js（tier-2 音效） | check-env 显示 `[optional] tone.js` | 跟 Playwright 一次 `npm install` 装齐；实在装不上就走纯 ffmpeg 音效路径，不阻塞出片 |

### 补齐后的硬要求（缺一不算就绪）

1. 再跑一次 `check-env.mjs`，输出 `ready`，或只剩 `[optional]`。
2. **亲自渲一帧静帧**确认浏览器、WebGL、字体真能出图：`node <技能根>/scripts/render.mjs <项目目录> --still 8`。只靠 check-env 的文字结论不算数。
3. 装完只用一句话交代「环境已就绪（补了什么）」，不逐条直播安装过程，然后直接进下面的工作流。
4. 同一项连补两次仍失败，换等价路径继续（系统浏览器兜底、包内字体子集、纯 ffmpeg 音效），把缺项如实写进最终交付说明。**永远不允许因为环境缺失而停工，或反过来要求用户先装环境再让我干活。**

---

## 0. 触发与默认值（不要问，直接干）

用户说「用这个主题：XXXX」「做个科普视频，主题是 XXXX」，或直接给出触发句（见 `assets/trigger.md`），即进入本流程。

**默认规格，除非用户另说，一律照此执行**：

| 项 | 值 |
|---|---|
| 画幅 | 1440×1080（4:3）、30 fps |
| 时长 | 115–125 s，按口播实际长度定，不硬凑 |
| 声音 | 口播 + 音效 + **用户指定 BGM**（`assets/bgm/bgm.mp3`）；片长由画面/口播决定，BGM 裁到片长 |
| 口播 | 第一人称、15 段左右、每段 5–12 s |
| 风格 | 浅纸底工程图（blueprint）+ 同物变色可追踪（concept-morph） |
| 节奏 | 一句口播 = 一个画面动作，连续镜头，无硬切 |
| 确认 | 全程自主，不中途问，只交成品 |

**唯一允许停下来的情况**：主题本身有事实歧义、涉及真实人物/医疗用药结论、或用户要求与上面任意一条硬性规格冲突。其余一律先做完再交付。

---

## 1. 片子结构（七拍，抖音科普的骨架）

1. **反直觉钩子（0–5 s）**：一句否定常识的断言。「你家里的空调，从来没有制造过一丝冷气。」
2. **纠正常识（5–13 s）**：它没有那个本事；它真正干的是什么。给出一个**动词**（搬、借、换、骗、偷），全片围绕这个动词讲。
3. **机制拆解（13–75 s）**：按物理过程的顺序走一遍，3–4 个部件，每个部件有一次「进去是什么、出来是什么」的明确变化。这一段是全片的主体，必须能看见状态改变。
4. **反常识二次打击（即「注意…」）**：指出观众以为自己看懂、其实看错的地方。「空气没有变成冷，它只是少了热。」
5. **数字（75–85 s）**：一个可验证的量。耗电 vs 搬走的热，3.4 倍。数字必须能算，别用形容词。
6. **概念命名（85–95 s）**：给它一个名字（热泵 / 熵 / 阻尼 / 杠杆）。名字就是记忆点。
7. **反转 + 收束（95–120 s）**：把机制倒过来用一次（冬天、反向、另一种场景），落到一句可以复述的金句，最好带画面图章。

**口播写法硬规则**：
- 每句不超过 30 字，一句话一个信息。
- 不用「其实」「众所周知」「让我们」这类废话开头。
- 每 3–4 句必须出现一个具体名词或数字，否则删掉重写。
- 最后一句必须能在评论区被单独引用。

---

## 2. 画面语法：六条反 PPT 硬规则

1. **一个世界，不是一页页幻灯片**。全片共用一套世界坐标（图纸尺寸，例如 0–3000 × 0–1200），所有部件一次性摆在图纸上，靠相机推拉摇移去「看」。禁止每个分镜重新排版。
2. **同一个对象必须可追踪**。观众要能看见「刚才那个蓝色的管子，现在变橙了」。用颜色换语义（冷=青、热=橙褐、电=赭），而不是换掉整个画面。
3. **每 3 秒必须有一次状态变化**：液体→气体、低压→高压、蓝→橙、静止→流动、纸面→剖面。变化发生在对象身上，不是文字上。
4. **文字只是标注，不是页面**。标题、读数、引线要像工程师手写在图纸上：小、贴边、有引线指向实体。禁止居中大标题 + 副标题 + 淡入的组合。
5. **镜头要连续**。相机在两次停顿之间做缓入缓出（inOutQuad），关键帧间距 2–8 s；不要 0.3 s 内瞬移。
6. **每 10 秒有一个「记忆物」**：一面仪表、一枚图章、一束热风、一个 0 产量铭牌。它负责让观众记住，不是每帧都塞东西。

**构图与裁切的八个坑（我全踩过）**：
- 宽景（zoom 0.90–0.98）时，主体离画框边至少留 40 世界单位；室内机、外机这种长条物件最容易贴边被切。
- 靠边放置的读数（`readout`）右对齐时，先把文字宽度算进去，否则整行出框。
- 机组顶边与标题基线至少留 30 单位，中文标题的升部会顶上去。
- 细节镜头（zoom 2.1–2.6）很容易把上一级部件切一半在画面上沿，宁可在取景时把上级部件完全推出去，也不要留半截。
- 说明文字不能压在流线/箭头上：先放箭头，再把文字放到箭头够不到的空区。
- 图例、尺寸线这类"图纸附件"放在世界坐标的固定角落，并保证每个用到它的镜头都框得住。
- 中英混排时，英文一律 mono、字号小一档、字距 +3，否则中文旁边会显得脏。
- 末帧别让所有元素同时消失：让部件淡出到 DUR，最后 0.5 s 只留纸面和图章。

---

## 3. 工作流程（命令级）

```bash
# 0. 环境（本机 Playwright 不在默认路径时必须设）
#    出现 [missing] 一律按「安装即自检」自己补齐后重跑，绝不跳过
export PLAYWRIGHT_BROWSERS_PATH=$HOME/.cache/ms-playwright
export CHROME_PATH=$HOME/.cache/ms-playwright/chromium-XXXX/chrome-linux64/chrome   # 版本号按实际目录
node $SKILL/scripts/check-env.mjs

# 1. 建工程：从 template 复制一套可跑的图纸机
bash $SKILL/scripts/new-project.sh <项目目录>

# 2. 写口播稿（先写稿，再画图；稿子决定画面节拍）
#    15 段，写进 script/narration-script.txt

# 3. 合成口播（见 §4），产出 audio/narration.wav + audio/narration.json

# 4. 画图：改 index.html（保留 1–205 行的绘图基座，重写部件与分镜）
#    改 timeline.js（DUR / NARR / SHOTS / CAM / CUES）

# 5. 静帧自查（每一轮都要看图，不许闭眼渲）
node $SKILL/scripts/render.mjs <项目目录> --still 8,17,25,36,43,50,64,70,97,116 --size 1440x1080 --sheet
#    看 qa/stills/sheet.png，按 §2 的坑逐条修

# 6. 音效（score.mjs 只写音效，不写 BGM）
node $SKILL/scripts/audio.mjs build score.mjs --out audio/sfx.wav

# 7. 混音（口播 + 音效 + 指定 BGM；先按片长裁 BGM）
ffmpeg -y -i $SKILL/assets/bgm/bgm.mp3 -t <DUR> -ar 48000 -ac 2 audio/bgm.wav
node $SKILL/scripts/narration.mjs mix . --bgm audio/bgm.wav --bgm-source user \
  --sfx audio/sfx.wav --sfx-source ai --duration <DUR> --bgm-gain 0.32 --duck-db -8 --sfx-gain 0.55

# 8. 终渲（dpr 2 出更干净的发丝线；3594 帧约 18 分钟）
node $SKILL/scripts/render.mjs <项目目录> --out out/video.mp4 \
  --size 1440x1080 --fps 30 --dpr 2 --workers 3 --audio audio/final.wav --crf 16

# 9. 验收（见 §6），然后交付
```

**必须先静帧、后整片**。整片渲染是唯一的慢步骤（18 分钟），前面每一轮都应该用 `--still` 或 `--range` 把问题杀干净。看图时不要只看缩略拼图下结论，怀疑哪一帧就单独渲全尺寸。

---

## 4. 声音：口播怎么做出来

本机常常没有 GEMINI/MINIMAX key，`narration.mjs tts` 会用不了。走这条替代路径，效果稳定且音色一致：

1. **写稿**：15 段，落在 `script/narration-script.txt`，一行一段。
2. **逐段合成**：用 `text_to_audio_plus` 工具生成每段音频（不要一次生成整篇，分段才能拿到真实时间轴）。
3. **锁音色**：拿**第一段**的产物 URL 作为 `audio_to_audio_plus` 的音色参考，其余 14 段都带这个参考，音色才不会漂。
4. **语速校准**：中文稳定在 **4.4–4.6 字/秒**。第一次试音如果明显偏快（例如 24 字只出 3.1 s），说明语速参数不对，把句子改写成「每秒约四个字」的节奏重录；此后每段用字数÷实际时长核对，偏差超过 8% 就重录。
5. **修静音 + 拼接**：每段先 `silenceremove` 掐头尾，段间留 0.09 s 空白，拼接成 `audio/narration.wav`（48 kHz 立体声）。
6. **写时间轴**：把**真实**段起止时间写进 `audio/narration.json`（`alignment: "tts-segments"`），后面所有画面关键帧都以它为准，不要用字数估算。

详细字段与命令见 `references/sound.md`。

**BGM（用户指定，唯一允许的背景音乐）**：

- 音源固定为 `assets/bgm/bgm.mp3`（用户上传的「Vibe 科普指定音频」，169.5 s，44.1 kHz 立体声）。
- **画面定长，BGM 服从画面**：先定 `DUR`（由口播真实时长决定），再把 BGM 裁到 `DUR`。绝不为迁就 BGM 加长/缩短画面，也不让画面去卡 BGM 的段落。
- 裁剪方式：`ffmpeg -i assets/bgm/bgm.mp3 -t $DUR -ar 48000 -ac 2 audio/bgm.wav`。**不循环**；只有片长超过 169.5 s 时才 `-stream_loop` 接一次，并在接点做 0.3 s 交叉淡化。
- 混音参数：`--bgm audio/bgm.wav --bgm-source user --bgm-gain 0.32 --duck-db -8`，让 BGM 垫在口播下面；`--sfx-gain 0.55`。默认 duck -16 对满篇口播太狠，BGM 会只在停顿处冒出来，所以用 -8。若某段口播后空白超过 1.5 s，靠 BGM 过渡，不要用音效硬填。
- 交付时说明：BGM 为用户指定素材，已按片长裁剪。

**音效**：`score.mjs` 里只写音效，不写任何配乐。音色配方（笔尖刮纸、气流、金属闷响、风扇现场声、阀门嘶声、盖章、反向吸气）见 `references/sound.md`。原则：
- 全片 30–45 个触发点，平均 3 s 一个，别铺满。
- 音效永远是**事件的回声**，不是背景：先有画面动作，再有声音。
- 只在必要时用「现场声」（例如风扇段 8–10 s 的真实噪声），其余用短促的机械音。
- 混音 `--sfx-gain 0.55`，让口播始终压得住。

---

## 5. 视觉资产：这套图纸机里已经有什么

`template/` 是一支**已经验收通过的成片**（主题：空调不制造冷气），它的价值是那套绘图基座，不是那个主题。复制过来后：

- **保留**（约 1–205 行）：画布/舞台、世界坐标、纸纹与暗角、`txt / measure / rrect / line / poly / hatch / arrow / arrowHead / leader / readout / dial / dimLine / strokePartial / flowMarks / spring / A / vis` 这些基座函数。
- **重写**（206 行以后）：具体部件（`drawIndoorUnit` 这类）、空气/热流、文字层 `AN.*`、结尾图章。
- **不动**：`render(t)` 的契约、`loadFonts` + `READY` 的收尾、相机 `camAt` 的调用方式。

基座 API 速查见 `references/visual-kit.md`；相机关键帧写法与经验值见 `references/camera.md`。

**字体**：中文字体是本地 Noto Sans CJK SC 的子集，只包含片子里出现过的字。新主题必须重新生成，否则会出现豆腐块：

```bash
bash $SKILL/scripts/make-fonts.sh <项目目录>
```

---

## 6. 验收（不过不交付）

```bash
node $SKILL/scripts/inspect.mjs <项目目录> --video out/video.mp4     # 尺寸/帧率/时长/音轨/响度/黑帧
node $SKILL/scripts/narration.mjs check . --duration <DUR> --audio audio/final.wav
```

必过项：
- 1440×1080、30.000 fps、时长 = DUR ±0.2 s；
- 有 AAC 音轨、48 kHz、立体声；
- 无 ≥0.3 s 的黑帧；
- peak ≤ -1 dBFS，mean 在 -20 ~ -14 dB 之间；
- 口播段与画面事件对得上（抽查 3 个转场点）。

**已知假阳性**：`narration.mjs check` 的 `source` 一项会 FAIL，因为稿子是 agent 写的（`provenance: ai-written`）。**不要伪造 provenance**。其余 9 项必须 PASS；交付说明里如实写一句「口播稿由我撰写，非用户原稿」。

另外自查一遍：
- 每隔 10 s 抽一帧，问自己「这一帧有没有信息？」没有就补标注或换取景。
- 结尾 1 s 有没有留下金句和图章。
- 全片有没有任何 2 s 以上的画面静止且无信息变化——有就删掉那段。

---

## 7. 交付

1. 成片 MP4 放进项目目录，文件名用主题（不要用 ID）。
2. 同时交付：`brief.md`（需求与口径）、`script/narration-script.txt`（稿子）、`qa/review_log.md`（改了什么、还差什么）。
3. 交付话术：先说片子多长、什么规格，再说内容脉络（七拍），再说视听处理（图纸体、连续相机、指定 BGM 压低垫底、音效是什么味），最后如实写口播来源。
4. 用户若说要「放到桌面」，把 MP4 拷到本地电脑桌面并核对字节数与时长。

---

## 8. 文件地图

```
ZSKP/
├── SKILL.md                     ← 你正在读的
├── assets/
│   ├── trigger.md               ← 用户的固定触发句
│   └── brief-fixed.md           ← 这份 brief 的原文（执行时照抄）
├── scripts/
│   ├── new-project.sh           ← 复制 template 成新工程
│   ├── make-fonts.sh            ← 按工程文本重新子集化中文字体
│   ├── render.mjs / audio.mjs / narration.mjs / inspect.mjs / check-env.mjs
│   └── lib/                     ← 渲染、合成、音频、惰性浏览器启动
├── template/                    ← 一支已验收成片的完整代码（参考实现）
│   ├── index.html               ← 图纸机主体（1–205 行是基座）
│   ├── timeline.js              ← DUR / NARR / SHOTS / CAM / CUES
│   ├── score.mjs                ← 纯音效配乐
│   ├── motion.js / preview.js   ← 舞台、缓动、弹簧、字体加载、预览壳
│   └── fonts/                   ← 子集中文字体 + text.txt（字符清单）
└── references/
    ├── visual-kit.md            ← 基座 API 速查
    ├── camera.md                ← 相机与构图经验值
    ├── sound.md                 ← TTS 流程 + 音效配方 + 混音
    └── qa.md                    ← 验收脚本、常见故障与假阳性
```

## 9. 常见故障

| 现象 | 原因 | 处理 |
|---|---|---|
| `No usable headless browser` | Playwright 版本与已装 chromium 的版本号对不上（本机常有旧版 `chromium-1243` 而新 playwright 找 `1259`） | 先设 `CHROME_PATH` 指向本机已有 `chrome.exe` 复用，别去下载；确实没有才 `npx playwright install chromium`，慢就设 `PLAYWRIGHT_DOWNLOAD_HOST` 镜像 |
| 文字变豆腐块 | 字体子集不含新字 | 跑 `make-fonts.sh` |
| 渲出来一片空白 | `render(t)` 抛错或 `READY` 没置位 | 打开 `preview` 看控制台 |
| 读数单位画两遍/重叠 | `readout` 的 align 分支算错宽度 | 见 `references/visual-kit.md` 的 readout 说明 |
| 整片渲染 18 分钟太慢 | 正常 | 先用 `--range 0:6:2` 抽段验，别反复整片渲 |
