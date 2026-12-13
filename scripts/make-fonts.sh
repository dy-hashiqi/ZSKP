#!/usr/bin/env bash
# 按工程里实际出现的文字重新子集化中文字体（避免豆腐块）
# 用法：bash make-fonts.sh /path/to/project
# 依赖：pyftsubset（fonttools）、系统 Noto Sans CJK（fonts-noto-cjk）
set -euo pipefail
DEST="${1:?用法: make-fonts.sh <项目目录>}"
FONT_DIR="$DEST/fonts"
mkdir -p "$FONT_DIR"
BASE=/usr/share/fonts/opentype/noto

if [ ! -f "$BASE/NotoSansCJK-Regular.ttc" ]; then
  echo "✗ 找不到 Noto Sans CJK（apt install fonts-noto-cjk）" >&2
  exit 1
fi

CHARS="$FONT_DIR/text.txt"
cat > "$CHARS" <<'EXTRA'
ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789
°·÷×±≈≤≥‰℃—–…“”‘’《》「」【】()（）[]［］{}｛｝:：;；,，.。!！?？/／\|｜+＋-－*＊#＃%％&＆@＠_＿<＜>＞=＝
→←↑↓⇄⟶⇆─│┌┐└┘　
EXTRA
for f in "$DEST/index.html" "$DEST/timeline.js" "$DEST"/script/*.txt; do
  [ -f "$f" ] || continue
  cat "$f" >> "$CHARS"
done

python3 - "$CHARS" <<'PY'
import sys
p = sys.argv[1]
raw = open(p, encoding='utf-8', errors='ignore').read()
ascii_keep = sorted({c for c in raw if 0x20 <= ord(c) < 0x7f})
keep = sorted({c for c in raw if ord(c) > 0x7f and not c.isspace()})
open(p, 'w', encoding='utf-8').write(''.join(ascii_keep) + '\n' + ''.join(keep))
print(f'  字符清单：ASCII {len(ascii_keep)} + 非 ASCII {len(keep)}')
PY

subset() {  # $1=weight  $2=ttc file  $3=font-number
  local weight="$1" ttc="$2" idx="$3"
  pyftsubset "$BASE/$ttc" \
    --font-number="$idx" \
    --text-file="$CHARS" \
    --flavor=woff2 \
    --layout-features='*' \
    --no-hinting --desubroutinize \
    --output-file="$FONT_DIR/NotoSansSC-${weight}.woff2"
  echo "  ✓ NotoSansSC-${weight}.woff2  $(du -h "$FONT_DIR/NotoSansSC-${weight}.woff2" | cut -f1)"
}

# TTC 内顺序一般是 JP/KR/SC/TC/HK，SC = 2
subset 400 NotoSansCJK-Regular.ttc 2
subset 700 NotoSansCJK-Bold.ttc    2
subset 900 NotoSansCJK-Black.ttc   2

echo "✓ 字体子集完成：$FONT_DIR/text.txt"
echo "  等宽字体（IBMPlexMono-*.woff2）只覆盖 ASCII/数字；新符号用中文字体写，别加 mono:true。"
