# 声音：口播 + 音效 + 指定 BGM

## 一、口播（没有 TTS key 时的可靠路径）

`narration.mjs tts` 依赖 GEMINI_API_KEY / MINIMAX_API_KEY。大多数环境没有，于是走下面这条：

### 1. 写稿

`script/narration-script.txt`，一行一段，约 15 段。每段 5–12 秒（按 4.5 字/秒算，22–55 字）。

### 2. 逐段合成（用工具，不用 CLI）

- 第 1 段用 `text_to_audio_plus` 生成；
- 第 2–15 段用 `audio_to_audio_plus`，把**第 1 段的产物 URL 作为音色参考**（voice reference），保证 15 段是同一个人；
- 每次只合成一段，拿到 wav 立刻落盘到 `audio/tts-raw/sN.wav`。

### 3. 语速校准（这一步决定成片节奏）

- 中文稳定区间 **4.4–4.6 字/秒**。
- 每段拿到后立刻算：`字数 / 时长`。超出 4.0–5.0 就重录（把句子改写成"每秒约四个字"的节奏再合成一次）。
- 典型故障：24 字只出 3.1 s（≈7.7 字/秒）——那是漏读或倍速，必须重来，不要将就。

### 4. 修静音 + 拼接

```bash
# 每段掐头尾（阈值按实际噪声调，一般 -45dB / 0.15s）
ffmpeg -i audio/tts-raw/s1.wav -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05:stop_periods=1:stop_threshold=-45dB:stop_silence=0.08" audio/narration-cache/s1.wav

# 0.09 s 间隔文件
ffmpeg -f lavfi -i anullsrc=r=48000:cl=stereo -t 0.09 -c:a pcm_s16le audio/gap.wav

# 拼接（concat.txt 按 s1,gap,s2,gap... 顺序写）
ffmpeg -f concat -safe 0 -i audio/concat.txt -ar 48000 -ac 2 audio/narration.wav
```

### 5. 写真实时间轴

`audio/narration.json` 必须记录**实测**起止（不是字数估算）：

```json
{
  "version": 1,
  "source": { "type": "agent-script", "provenance": "ai-written",
              "file": "script/narration-script.txt",
              "note": "用户要求自主创作；稿由 AI 撰写，语音由 TTS 生成" },
  "alignment": "tts-segments",
  "duration": 119.301,
  "file": "audio/narration.wav",
  "audioSha256": "<sha256 of narration.wav>",
  "segments": [ { "id": "s1", "text": "...", "start": 0.0, "end": 4.528,
                  "file": "audio/narration-cache/s1.wav" }, ... ]
}
```

`timeline.js` 的 `NARR` 与 `SHOTS` 全部以这份 json 为准。**画面跟语音走，不是语音跟画面走。**

## 二、音效（score.mjs 只写音效）

`score.mjs` 的默认导出接收合成器 `S`，签名 `score(S)`，用 `S.bus('sfx', {gain, reverb})` 建一条总线，然后按 `CUES` 逐条 `sfx.add(buf, t - lead, {gain})`。

### 音色配方（都在 `template/score.mjs` 里，可直接改参）

| 名字 | 配方 | 用在哪 |
|---|---|---|
| `pen` | 白噪 → 去低频 → 幅度调制（`sin(t*34)`）+ 指数衰减 | 标题、图纸标注出现 |
| `air` | 白噪 → 低通包络 → bandpass 620 Hz | 空气流动、抽风 |
| `swipe` | `S.whoosh(0.5)`，提前 0.35 s 触发 | 转场、镜头推近 |
| `pop` | 320 Hz 正弦 + 噪声，45/95 衰减 | 小零件出现 |
| `tick` | 1900 Hz 正弦 + 噪声爆发 | 读数跳字 |
| `drip` | 1350→530 Hz 扫频正弦，指数衰减 | 冷凝水滴、液体闪发 |
| `thump` | `S.kick({tone:46, start:150, decay:0.3, click:0.35})` | 压缩、撞击、盖章前 |
| `fan` | 9 s 底噪：带通噪声 + 98/196 Hz 正弦 + 7.5 Hz 振幅调制 | 风扇现场声（只放一段） |
| `heat` | 低通噪声 + 94 Hz 正弦，正弦窗包络 | 排热 |
| `hiss` | 噪声 → highpass 2500，指数衰减 3.4 | 阀门节流、喷雾 |
| `count` | 1250 Hz 短促点击 | 数字滚动 |
| `stamp` | `thump(38)` + 噪声拍击（指数 7） | 结尾图章、概念命名 |
| `reverse` | `S.reverse(S.whoosh(1.1))`，提前 0.95 s | 反向循环、季节翻转 |
| `blip` | 780→480 Hz 扫频正弦 | UI 式提示（克制使用） |

### 音量与密度

- 全片 30–45 个触发点，平均 3 s 一个；连续两秒内不要叠三种以上。
- `fan` 这类持续声只出现一次，时长 8–10 s，gain 0.42。
- 总增益：`audio.mjs build` 会归一化到 -14 LUFS，混音阶段再用 `--sfx-gain 0.55` 压一档。

## 三、混音

```bash
node $SKILL/scripts/narration.mjs mix . \
  --bgm audio/bgm.wav --bgm-source user \
  --sfx audio/sfx.wav --sfx-source ai \
  --duration <DUR> --sfx-gain 0.55
```

产出 `audio/final.wav` 与 `audio/mix.json`（内含 voice/sfx 两个 source 及其 sha256、duckDb）。

- **BGM 只有一首**：`assets/bgm/bgm.mp3`（用户指定素材）。先 `ffmpeg -i assets/bgm/bgm.mp3 -t $DUR -ar 48000 -ac 2 audio/bgm.wav` 裁到片长，再混音。**画面定长，BGM 服从画面**；片长超过 169.5 s 才循环接一次并做 0.3 s 交叉淡化。
- 若口播之间空白超过 1.5 s，说明稿子太稀，回稿子补一句，不要用音乐填。

## 四、需要如实说明的事

`narration.mjs check` 的 `source` 项要求"TTS 必须使用用户提供的原稿"。本流程稿子由 agent 写，因此该项必然 FAIL。**不要伪造 provenance，也不要因此中断制作**：直接跳过 `build.sh`，手动执行 render + inspect，并在交付说明里写一句实情。
