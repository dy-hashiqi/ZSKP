# 视觉资产：这套图纸机的基座 API

`template/index.html` 的第 1–205 行是**可复用的基座**。重写新主题时不要动它们，只写 206 行之后的部件与文字层。

## 舞台与世界坐标

```js
const { W, H } = stageSize();              // 画布尺寸（?w=&h= 可覆盖）
const ctx = setupCanvas(document.getElementById('c'), W, H);  // 高分屏适配
const U = Math.min(W, H) / 1080;           // 1080 基准下的比例系数，字号一律乘它
const G = { /* 世界坐标：一个部件一个矩形，例如 indoor: {x0:640,y0:330,x1:1124,y1:552} */ };
```

**世界坐标是图纸尺寸（例如 0–3000 × 0–1200），不是像素**。相机把世界映射到画面：

```js
camera(ctx, W, H, { x: cx, y: cy, zoom: z });   // 内部就是 translate → scale → translate
```

写图时永远按世界坐标算，不要写像素。

## 相机

```js
const { camAt } = await import('./timeline.js');
const c = camAt(t);        // { x, y, z }
camera(ctx, W, H, c);
```

`camAt` 在关键帧之间做 inOutQuad 缓动、对 zoom 取对数插值（视觉上均匀）。关键帧表 `CAM` 见 `camera.md`。

## 绘制基座

| 函数 | 签名 | 用途 |
|---|---|---|
| `txt` | `txt(s,x,y,{size,weight,color,alpha,align,base,mono,ls})` | 所有文字；`mono:true` 走等宽，`ls` 是字距 |
| `measure` | `measure(s,size,weight,mono)` | 预量宽度，排版/右对齐前必用 |
| `line` | `line(x1,y1,x2,y2,w,color,alpha,dash)` | 直线 |
| `poly` | `poly(pts,w,color,alpha,close,dash)` | 折线/多边形 |
| `rrect` | `rrect(x,y,w,h,r,fill,alpha,strokeW,stroke,dash)` | 圆角框；`fill` 传 `'rgba(0,0,0,0)'` 即只描边 |
| `hatch` | `hatch(x,y,w,h,{gap,angle,color,alpha,lineW})` | 剖面斜线，剖面/材质必需 |
| `arrow` | `arrow(x1,y1,x2,y2,{size,color,alpha,w,dash})` | 带箭头的线（流向） |
| `arrowHead` | `arrowHead(x,y,ang,size,color,alpha)` | 只画箭头 |
| `leader` | `leader(text,lx,ly,tx,ty,{size,color,alpha,align,weight})` | 引线标注：从文字点位拉到实体点位 |
| `readout` | `readout(x,y,label,value,unit,{color,alpha,size,labelSize,align})` | 工程读数：小标签 + 大数字 + 单位 |
| `dial` | `dial(cx,cy,r,value,max,{label,color,alpha,size})` | 仪表盘 |
| `dimLine` | `dimLine(x1,y1,x2,y2,label,{alpha,size,off})` | 尺寸线（带两端箭头） |
| `strokePartial` | `strokePartial(pts,k,{w,color,alpha,dash})` | 按比例画出整条路径（装配/流动的"生长"） |
| `flowMarks` | `flowMarks(pts,t,{gap,speed,color,alpha,size,reverse})` | 路径上的流动小箭头，`reverse` 用于反向循环 |

**readout 的坑**：`align:'center'` 时先算 `(vw+8+uw)/2` 得到左边缘，别再 `+vw`；`align:'right'` 时先减单位宽度。写错就是数字和单位叠在一起（这个 bug 我在成片里真的出现过，返工重渲了 18 分钟）。

## 时间与出现/消失

```js
const A = (t, t0, d = 0.6) => ease.outCubic(seg(t, t0, t0 + d));        // 0→1 出现
const vis = (t, a, b, fin = 0.5, fout = 0.4) => Math.min(A(t, a, fin), 1 - ease.inCubic(seg(t, b - fout, b)));
```

- 出现用 `A`，进出用 `vis`。
- **永远不要用 ping-pong 式的 opacity 眨眼**：出现要快（0.4–0.6 s），消失要更慢（0.5–0.8 s），符合"东西被擦掉"的物理感。
- 弹簧只给"打击类"元素：`spring(t - 87.2, {freq:2.0, damp:0.5})`，别给所有东西都加弹簧。

## 纸面质感

- `makePaper()` 生成固定种子的纸纹 pattern，`makeVignette()` 生成暗角；两者都在初始化时跑一次，不要每帧重算。
- 网格：`rgba(PAPER.grid, 0.12)` 的 40 单位方格，画在世界层，随相机缩放——这是"图纸"的关键线索之一。
- 不要深蓝发光。这套风格的全部力度来自**浅纸 + 单墨 + 两个语义色**。

## 字与色

```js
const PAPER = { base:'#E9EEE7', warm:'#F4F6EF', ink:'#1B3345', ink2:'#5A7282',
                hair:'#A9BBB3', grid:'#C6D2CA', heat:'#BE552F', heat2:'#93401F',
                cold:'#2E7C8C', cold2:'#1B5561', elec:'#C0952C' };
```

颜色只承担语义：**热=橙褐、冷=青、电=赭、结构=墨**。同一个对象换状态时只换语义色，形状不动——这就是"可追踪"。

字体栈：`"NotoSC"`（中文，400/700/900）+ `"PlexMono"`（数字与英文，400/600）。等宽栈里已经加了 `"NotoSC"` 作为缺字回退，新符号（×、±、≈）优先用中文字体写，别指望等宽子集里一定有。
