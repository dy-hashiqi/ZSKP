# 验收与故障

## 一、技术验收

```bash
export PLAYWRIGHT_BROWSERS_PATH=$HOME/.cache/ms-playwright
node $SKILL/scripts/inspect.mjs <项目> --video out/video.mp4
node $SKILL/scripts/narration.mjs check . --duration <DUR> --audio audio/final.wav
```

| 项 | 门槛 |
|---|---|
| 尺寸 | 1440×1080 |
| 帧率 | 30.000 |
| 时长 | DUR ± 0.2 s |
| 音轨 | AAC、48 kHz、stereo |
| 黑帧 | 无 ≥ 0.3 s |
| 响度 | peak ≤ -1 dBFS；mean -20 ~ -14 dB |

`narration.mjs check` 的 10 项里，除 `source` 外全必须 PASS。`source` FAIL 是流程固有（稿子是 agent 写的），在交付说明里如实标注即可，**不要改 json 去骗检查**。

## 二、观感验收（自己看，不看就交等于没做）

- 每 10 s 抽一帧：这一帧有没有信息？（读数/引线/尺寸线/状态色），没有就补。
- 全片不允许出现「2 s 以上画面静止且无信息变化」。
- 转场点抽查 3 处：画面事件是否与口播的动词对上（说"压缩"，画面必须正在压缩）。
- 末帧：金句 + 图章，留 0.5 s。
- 手机上看：把片子缩到 720 宽，字号 < 26（世界单位）的标注会糊，能删就删。

## 三、常见故障

| 现象 | 原因 | 处理 |
|---|---|---|
| `No usable headless browser` | playwright 版本要求 1228，本机是 1243 | `export CHROME_PATH=<实际 chrome 二进制>`；browser.mjs 优先用它 |
| 渲出来全白/全黑 | `render(t)` 抛异常 / `READY` 未置 | 浏览器打开 index.html 看 console |
| 文字是豆腐块 | 字体子集不含新字 | `bash scripts/make-fonts.sh <项目>` |
| 数字和单位重叠 | `readout` 的 align 分支宽度算错 | 见 visual-kit.md |
| 整片渲染 18 分钟太久 | 正常（dpr 2、3594 帧、软件渲染） | 先用 `--still` / `--range 0:8:1` 验，最后才整片 |
| 音画不同步 | 用了字数估算的时间轴 | 回 `narration.json` 用实测段起止 |
| 口播速率忽快忽慢 | 某段 TTS 漏读 | 逐段算字/秒，超 5.0 重录 |

## 四、渲染耗时参考（4 核、软件渲染）

- 静帧：每帧 1–2 s
- `--range`：约 3 fps
- 整片 3594 帧 @ dpr 2：约 18 分钟（workers 3）

计划时把整片渲放在最后一步，前面全部用静帧迭代。
