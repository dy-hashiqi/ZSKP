#!/usr/bin/env bash
# 从 template 建一个新工程（图纸体科普片）
# 用法：bash new-project.sh /path/to/project [宽 高]
set -euo pipefail
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:?用法: new-project.sh <项目目录> [宽 高]}"
W="${2:-1440}"; H="${3:-1080}"

if [ -e "$DEST/index.html" ]; then
  echo "✗ $DEST/index.html 已存在，不覆盖" >&2
  exit 1
fi

mkdir -p "$DEST"/{script,audio,qa/stills,out,fonts}
cp "$SKILL"/template/index.html "$SKILL"/template/motion.js "$SKILL"/template/preview.js \
   "$SKILL"/template/timeline.js "$SKILL"/template/score.mjs "$DEST"/
cp "$SKILL"/template/fonts/*.woff2 "$DEST"/fonts/ 2>/dev/null || true
cp "$SKILL"/assets/bgm/bgm.mp3 "$DEST"/audio/bgm.mp3
cp "$SKILL"/template/fonts/text.txt "$DEST"/fonts/ 2>/dev/null || true
printf '{ "type": "module" }\n' > "$DEST/package.json"

echo "✓ 工程已建：$DEST"
echo "  画幅：${W}x${H}（在 index.html 里通过 ?w=&h= 或直接改 stageSize 回退值）"
echo "  下一步："
echo "    1) 写稿 script/narration-script.txt（15 段左右）"
echo "    2) 合成口播 → audio/narration.wav + audio/narration.json（见 references/sound.md）"
echo "       BGM 已放进 audio/bgm.mp3，混音时按 DUR 裁剪，不循环"
echo "    3) 改 timeline.js 的 DUR/NARR/SHOTS/CAM/CUES"
echo "    4) 改 index.html：保留 1-205 行基座，重写部件与文字层"
echo "    5) 字体子集：bash $SKILL/scripts/make-fonts.sh $DEST"
echo "    6) 静帧自查：node $SKILL/scripts/render.mjs $DEST --still 8,25,43,64,96 --size ${W}x${H} --sheet"
