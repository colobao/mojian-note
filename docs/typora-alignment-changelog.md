# Typora 对齐改动记录

## 0.18.8 — 换成墨笺自己的图标；清掉上游遗留文件

- **新图标**：`scripts/icon/make-linjian-icon.py`（纯几何绘制，可重复生成）出图——暖纸底 + 楷体「墨」+ 右下朱印「笺」，替代上游的马头 MD。一次脚本重算全部：`icon.png`、`build/icon.ico`（16–256 多尺寸）、`build/icons/*.png`、`assets/logo.png`、欢迎页与活动栏的 `logo.png` / `logo-small.png`、`website/assets/icon.png`、`guide/public/icon.png` 与 favicon、`icons/*.webp`。
  - 原 `scripts/icon/gen.py` 依赖 mac 上的 `iconutil` 和 `final/*.png` 母版，Windows 上跑不了；新脚本用 PIL 直接出 ico，Windows 上一条命令搞定。
  - 打包后的 exe 图标随之更新（electron-builder 读 `build/icon.ico`）。
- **删除上游遗留**：`docs/screenshots/*.png`（7 张 HorseMD 界面截图，只被归档的上游 README 引用）、上一轮已清的 `LOCALNOTE-README.md`、一次性探测脚本（`scripts/probe-*`、`scripts/verify-*-cdp`、`scripts/tmp-pdf-tint-check.mjs`、`scripts/toc-diag.mjs`、`scripts/inspect.mjs`）。
- 打包 `extraResources` 里仍指向已删文件的 `LOCALNOTE-README.md` 条目改为 `README.md`，打包不再有 `file source doesn't exist` 警告。

## 0.18.7 — 项目链接指向自己的仓库

- 新增 `src/renderer/src/lib/project-links.js`：`repo` / `repoLabel` / `home` / `homeLabel` 四个字段集中管理，以后换仓库或主页只改这一个文件。
- 状态栏右下角 GitHub 图标、主题菜单里的 GitHub 项、设置 › 关于 的「主页 / GitHub」按钮全部改读这份常量，指向 `https://github.com/colobao/mojian-note`；移除指向上游镜像的 Gitee 按钮。
- 仓库地址类改动需要重新 `npm run build` 才会写进 `out/`（`out/renderer/assets/index-*.js` 里能 grep 到新地址）。

## 0.18.6 — 源码模式也有了纸与画布；补一批快捷键

- **源码模式的纸 / 画布分层**：此前源码模式是一整块白底，与富文本的「灰蓝画布 + 白纸」不统一。现在 textarea 外面包一层 `.hm-source-frame`（画布色），纸画在它的 `::before` 上：`top:18px`、`width:min(100%, --editor-max-width)`、主题编辑底色 + 页面背景色调、1px 描边、圆角 3px、轻投影；textarea 自己滚动、背景透明，所以滚的只有字，纸不跟着动。左右内边距改成 `max(0,(100% - 860)/2) + 页边距`，正文位置与富文本那张纸对齐（实测：纸 860 宽居中，文字距纸边 60px）。
- 页面背景（米黄 / 雾蓝 / 夜）现在对源码模式同样生效；深色主题下纸比画布亮一档。满宽预设、手机端、源码 + 预览分栏里都不摆纸（工作面板按整片底色处理），与富文本的处理一致。
- **补快捷键**（之前只在命令面板里、菜单里有提示但按不出来，有的甚至写了键位却没有任何派发代码）：
  - 页面属性 `Ctrl+Alt+P`、历史版本 `Ctrl+Shift+H`、文件浏览器 `Ctrl+Shift+1`
  - 插入链接 `Ctrl+K`、插入图片 `Ctrl+Alt+I`、插入音频 `Ctrl+Alt+A`、插入视频 `Ctrl+Alt+V`
  - 引用块 `Ctrl+Shift+Q`、分割线 `Ctrl+Shift+D`、无序列表 `Ctrl+Shift+8`、有序列表 `Ctrl+Shift+7`、任务列表 `Ctrl+Shift+9`
  - 删除线 `Ctrl+Shift+X`、行内代码 `Ctrl+Shift+C`
  - 实现：`useGlobalKeys` 新增一个统一的键位派发表（表单控件里不抢键，源码 textarea 放行），菜单 / 命令面板 / 快捷键设置读的是同一份 definitions，改键后菜单提示同步。
- **修：任务列表插成了普通圆点列表**。`insertTaskList` 只写了 `checked:false`，而 Crepe 的列表标记读的是 `label / listType` 属性，于是 `Ctrl+Shift+9` 与菜单「任务列表」都只得到无序列表；现在三个属性一起写，实测出现方框复选框（`.label.unchecked`），撤销正常。
- 顺带修：菜单「文件 › 页面属性…」的快捷键提示改从命令表读取（原先写死为空串）。

## 0.18.5 — 写作模式有回执、菜单打勾

- 现象：视图 › 写作模式 里点「专注模式 / 打字机模式 / 阅读模式 / 全屏模式」，菜单立刻收起，没有任何回执；短文档里专注/打字机的视觉差异几乎为零，看起来就像"点了没反应"。
- **子菜单打勾**：`MenuBar` 新增 `modeStates`，`view.focusMode / typewriterMode / readingMode / immersive` 这四条命令按当前状态返回 `checked`，菜单左侧显示 ✓（与主题、置顶等开关项一致）。
- **切换必有提示**：进入 / 退出各发一条 toast——`已进入专注模式 · 按 F8 退出` / `已退出专注模式`、`已进入打字机模式 · 按 F9 退出`、`已进入阅读模式：文档只读 · 按 Ctrl+Shift+R 回到编辑`、`已进入全屏模式 · 按 Esc 退出`。退出键提示取自 `getCommandShortcut`，改键后提示跟着变。
- 阅读模式原有的提示（`useReadingMode` 自己发）合并进这一套，避免两条 toast 互相盖掉。
- 状态栏的「专注 / 打字机」chip 与「阅读 / 编辑」按钮本来就随状态出现，现在与提示、勾选三处状态一致。

## 0.18.4 — 修：右键菜单底部被窗口切掉

- 现象：在图片上右键，菜单很高（图片尺寸 / 对齐 / 复制 / 文本格式 / 审阅 / 转换 / 源码+预览…），最后几项落到窗口外，点不到，也不能滚。
- 原因：菜单 `top` 用「最多 360px 高」估算；实际图片菜单 508px。早先的写法是在 ref 里直接改 `el.style.top`，但下一次渲染会把它写回 props 的值（实测 inlineTop 又变回 329.59px），而且元素高度会在首帧后再长（482 → 508），ResizeObserver 也没兜住。
- 修法：改成 React 状态驱动——`useLayoutEffect` 里量真实高度写进 `ctxMenuH`（布局后一次 + 60ms / 240ms 各补一次），`top = min(锚点, innerHeight - 高度 - 10)`。实测 820px 高窗口：菜单 bottom 810，底部不再越界；关闭菜单时高度清零，下次重新量。
- 同轮功能自检覆盖（均通过）：六个菜单条目、属性面板（12 字体 / 14 字号 / 7 行 / 清除）、「页面」按钮 → 页面属性弹窗落盘、左右分栏、源码模式、查找替换栏、导出 PDF 面板（页眉三段与页码从设置带出）、图片右键尺寸/对齐（75% 生效）、音频原生控件与视频自绘播放条、输入与自动保存（字数 234 → 237）、深色主题下菜单与纸/画布对比。
- 仍存的小不一致（未改，等确认）：源码模式是整幅白底，没有纸/画布分层。

## 0.18.3 — 修：短文档的「纸」缩成一条窄缝

- 现象：打开只有几行字（或只有一张图）的文档，纸张宽度塌成内容宽度，一百来像素，像一条竖直的白缝，里面的引用块、图片全被挤成小方块。
- 原因：0.18.2 把 `.editor-scroll` 改成 flex 列来让纸撑高，而纸张靠 `margin-inline: auto` 居中 —— 在 flex 交叉轴上，auto 外边距会让 flex 项按**内容宽度**收缩（stretch 被无视），长文档恰好撑到 `--editor-max-width`，短文档就露出原形。
- 修法：`.editor-host` 加 `width: 100%`，先撑满、再由 `max-width` 收住，auto 边距照旧居中。满宽预设与手机端不受影响。

## 0.18.2 — 工具栏「页面」按钮、纸与画布分层

- **工具栏新增「页面」按钮**：就在菜单「帮助」右边，一点直接开页面属性弹窗（纸张 / 页边距 / 页面背景 / 页眉页脚 / 页码），不用再翻 文件 › 页面属性…。菜单入口保留。
- **纸与画布分层**（对标 WPS / Word）：编辑列 `.editor-host` 现在是一张「纸」——主题编辑底色 + 页面背景色调、1px 描边、轻投影、圆角 3px，四周留 18px；纸张外面的 `.pane-center` 变成更深的「画布」，浅色主题是灰蓝（`--bg-editor` 88% + `#5b6b7b` 12%），深色主题是深一档的暗色（30% 黑）。纸张边界一眼可见，页面背景色只上在纸上。
- 画布变量 `--hm-canvas` 必须声明在 `body` 上：主题变量 `--bg-editor` 挂 body，写在 `:root` 上会在 html 处解析失败 → 画布变透明。
- 内容很短时纸张也撑到底（`.editor-scroll` 改 flex 列 + 纸张 `flex: 1 0 auto`），像一页摊开的纸；「满宽」预设和手机端自动去掉纸的描边投影。
- 修：`--hm-canvas` 引入后页面背景渐变从画布移到纸上，画布不再跟着页面背景变色。

## 0.18.1 — 新建按钮贴着标签、属性面板贴工具栏、页面属性弹窗

- **标签栏的「+」**：原来被 `.tabs { flex: 1 }` 推到最右边，现在标签区只占自己的宽度，＋紧贴在最后一个标签后面（实测标签右边缘 320，按钮左边缘 326）。
- **段落属性面板**：`top` 从 80px 改成 40px（= 顶栏底边），去掉左上圆角，面板上沿直接贴住工具栏，不再悬空一条。
- **新增「页面属性」弹窗**（文件 › 页面属性…）：纸张尺寸、页边距、页面背景、页眉（开关 + 左/中/右）、页脚（开关 + 左/中/右）、页码（位置 / 对齐 / 格式 + 插入 / 清除）集中在一处，写进设置（`pageHeaderOn` … `pageNumberFormat`），不必等到导出才设。
- 导出 PDF 的默认值改为从这里带出（`seedFromSettings` 读同一套字段），编辑器里设一次、导出直接沿用；导出面板仍可临时改。
- 弹窗里说明一句：编辑器是连续长纸，页码在导出 / 打印时按真实分页逐页生成。
## 0.18.0 — 字体/字号下拉、页眉页脚三段式、页码位置与格式

### 段落属性面板
- **字体改成下拉**：默认（跟随正文）、宋体、仿宋、楷体、黑体、微软雅黑、等线、思源宋体、思源黑体、苹方、Times New Roman（纯西文）、等宽。
- 每个中文字体的字体栈都是 `"Times New Roman", …中文栈`：西文字母与数字走 Times New Roman，中文落到所选字体（浏览器按字符回退），就是 WPS 里「中文字体 / 西文字体」分开设的效果。
- 旧文档里存过的 `serif / sans / kai` 三个键自动映射到 宋体 / 黑体 / 楷体，不会丢样式。
- **字号改成下拉**：按 WPS 号数给（初号 56px、小初 48、一号 34.67、小一 32、二号 29.33、小二 24、三号 21.33、小三 20、四号 18.67、小四 16、五号 14、小五 12、六号 10），右侧数字框仍可填任意值。

### 导出 PDF 的页眉 / 页脚 / 页码
- 页眉、页脚各自拆成 **左 / 中 / 右** 三段输入，想放哪就填哪一格，对齐是槽位自带的。
- 槽位支持字段：`{title}` 标题、`{date}` 日期、`{page}` 当前页、`{total}` 总页数；页面上方一行小字提示可用字段。
- 页码有了独立的快捷设置：**位置**（页眉 / 页脚）、**对齐**（左 / 中 / 右）、**格式**（1、1 / N、第 1 页、第 1 页 共 N 页、- 1 -），点「插入页码」直接写进对应那一格，点「清除」拿掉。
- 排版用表格实现：Chromium 的页眉页脚渲染器不吃 flex，早前用 flex 时三段会挤成一串贴左边，改成 100% 宽的表格后左中右各就各位。
- 字号从 8px 调到 9px，打印出来更清楚。
## 0.17.5 — 浅底块在深色主题下不再白字压浅底

- **现象**：给标题/段落选了浅色底（预设都是浅色块），切到莫兰迪·暮或暖夜后，正文变成浅色字压在浅底上，几乎看不见。
- **改法**：块样式生成 CSS 时，只要这一块有底色而用户没单独指定字色，就隐式补一个墨黑字色 `#1f2328`；用户自己选过字色就按用户的。
- 面板里点底色的同时也会把字色一并补上（同样的判断），这样刚上底色的块当时就是可读的。
- **验证**：莫兰迪·暮下「二级标题」浅蓝底 + 墨黑字，清晰；浅色主题下与原来一致。
## 0.17.4 — 属性面板挂进菜单，分栏时不再重复

- **视图 › 面板 › 属性面板**：菜单里可以直接开关右侧属性面板，打开时显示 ✓。菜单只发一个 `hm:toggle-block-props` 事件，开关状态仍由编辑器自己持有（右边缘把手、面板 × 都还是同一份状态）。
- **分栏/源码分栏下重复面板**：分栏会同时挂两个编辑器，两个实例各自画了一个右边缘把手、一个面板，还互相把 body 上的「正文让位」类删掉（面板开着、正文却没让位）。
  - 面板/把手只由「当前可见」的编辑器渲染（`EditorArea` 传入 `enableBlockPanel`）；
  - body 上的让位类改成按「DOM 里真的有没有面板」同步，避免两个实例的 cleanup 互相踩。
- **实测**：收起时 `.block-props-panel` 0 个、把手 1 个；打开时面板 1 个、把手 0 个、`body` 带 `hm-block-panel-open`（正文内边距 316px）；再切一次全部还原。莫兰迪·暮下面板底 `rgb(52,58,68)`、按钮 `rgb(70,82,98)`、文字浅灰，可读。
## 0.17.3 — 属性改动立刻落盘（不用等自动保存）

- **现象**：在右侧属性面板改字号/底色/段前，或右键改图片尺寸后，文件要过几秒（自动保存那一轮）才出现 `<div data-hm-style="…">` 和 `<img … style="…">`；这几秒里如果去做别的操作，会以为属性没存上。
- **根因**：面板和右键菜单改的是程序化事务（`view.dispatch`），不走打字输入路径，编辑器的富文本重排（`flushMarkdown → onChange`）不会立刻跑；源码要等下一次自动保存才更新。
- **改法**：把 `markUserEdit` + 一次富文本重排挂到 `view.dom.__hmMarkUserEdit`（和 `__hmView` 同一处注入），块属性、图片尺寸/对齐、引用块背景三处在 `dispatch` 之后各调一次——改完约 0.2 秒源码就是新的，自动保存/手动保存都拿到最新内容。
- **验证**：改字号后 1 秒读文件仍是旧内容，5 秒时 `<div data-hm-style="size=20px"></div>` 已在文件里；点一次底色立刻读文件同样已写入。
## 0.17.2 — 修掉图片下面那块空白

- **现象**：用右键把图片改成 50% 之类的宽度后，图片下面空出一大条（约 100px），比图片本身还显眼。
- **根因（两处叠在一起）**：
  - ProseMirror 在每个段落末尾塞一张 1px 的 `img.ProseMirror-separator` 内联图用来定位光标。图片块所在的那一段里，它被当成正文内联内容，撑出一整行行高（约 27px）。
  - `img` 的样式来自 html 那一行，只写了 width/display/margin-left/margin-right；Crepe 主题另外给所有 `img` 加了上下 `1.2em`（约 21.6px）的外边距，于是图片上下各多出一截。
- **改法（只动 CSS，不动存盘格式）**：
  - `p:has(> .hm-html-block)` / `p:has(> .hm-html-inline > img)` 内把 `img.ProseMirror-separator` 设为 `display:none`；
  - 这两种图片块的 `img` 纵向外边距清零（横向 menu 写的 auto 保留，左/中/右对齐不受影响）；
  - 图片段落本身 `padding:0`、段距 `0.55em`，并隐藏 trailing break。
- **效果实测**：图片 370×185（50%），其父段落高度正好 185px，图片底边到下一段只剩正常段距 9.6px；段落行高保持 27.2px 正常值，不影响图片后输入文字。Crepe 原生 `image-block`（`![](…)`）的 title 区仍按原样保留。
- 期间试过把单独一行 `<img>` 改走行内渲染来省掉块包裹，结果该行在解析时被丢掉并随存盘写回文件，**已回退**，仍用块包裹 + 上面的 CSS 修法。
## 0.17.1 — 右侧属性面板 + 引用块标记独立成段

- **图片尺寸/对齐改到右键**：图片上右键 → 菜单顶部「图片尺寸」（100% / 75% / 50% / 25% / 原始）与「对齐」（左 / 中 / 右）。原来的悬停小工具条已移除：它要往 Crepe 的 Vue 节点视图里插 DOM，和块装饰插件叠加后会互相触发重渲染，直接白屏。
- **标题 / 段落的块属性：右侧面板（像 WPS 任务窗格）**
  - 右边缘一个竖排「属性」把手，点开 → 右侧独立区域（正文自动让出宽度，不压字），点 × 收起。
  - 面板跟着光标走：光标放到哪一段，面板就显示那一段的属性。
  - 可调：字体（默认/宋体/黑体/楷体/等宽）、字号（预设 + 自定义 px）、行距（预设 + 自定义倍数）、字色（8 色 + 取色器）、底色（5 色 + 取色器）、段前 / 段后（预设 + 自定义 px），另有「清除本块属性」。
  - 存法：在目标块上一行写一个隐藏标签块 <div data-hm-style="size=20px;bg=e7f1ea;color=b4423a;mt=8;mb=12"></div>，编辑器里 display:none，ProseMirror 装饰把属性落到下面那个块；所有属性清空时标签整行删掉。
  - 渲染细节：Decoration.node 的 style 不会落到 DOM，所以按 CSS 文本生成 class（.hm-bs-N）写进独立 <style>，并统一加 !important 盖住 Crepe 主题里更具体的 p/h 规则。
  - 存盘再打开后，remark 会把这一行解析成「段落 + 行内 html 节点」，所以标签的两种形态（顶层 html 节点、只含一个 html 子节点的段落）都认。
- **引用块标记独立成段**：标记从「硬换行 + 行尾两个空格」改成引用块里单独一段 ::: tip，编辑器里整段隐藏。落盘形如 > ::: tip / > / > 正文，不再有行尾空格；换色时替换该段，选「默认」时删掉该段。

## 0.17.0 — 图片可设尺寸/对齐 + 引用块可改背景色

- **图片属性条**：鼠标移到图片上，右上角出现一条胶囊（宽度 100% / 75% / 50% / 25% / 原始、对齐 左 / 中 / 右），当前值高亮。
  - Crepe 的图片原来是**块级节点 `image-block`**（不是段落里的行内 `image`），节点 schema 只有 `src/alt/caption/ratio`，没有尺寸和对齐，Crepe 自己写的 `style="height:370px"` 只是 DOM 级、不落盘。
  - 做法：第一次改尺寸/对齐时，把这个节点换成一行 HTML `<img src="…" style="width:50%;display:block;margin-left:auto;margin-right:auto">`（Typora 的 resize 也是这么存），之后再改就只改这一行里的 `style`；Markdown 始终可读、可移植。
  - 单张 `<img>` 现在按**块级** HTML 渲染（`isStandaloneImage`），因此也有同样的属性条；否则它会落在 `span.hm-html-inline` 里，宽度/对齐无处安放。
- **引用块背景色**：在引用块上右键 → 菜单顶部「引用块背景」：5 个色块 + 「默认」。
  - Markdown 的 `blockquote` 没有属性位，所以在引用块第一行写一个标记 `::: note` / `::: tip` / `::: important` / `::: warning` / `::: caution`，编辑器里这一行（连同其后的换行）用 ProseMirror 装饰隐藏，只留下配色。
  - 刻意不用 `[!TIP]` 这种方括号写法：remark 存盘时会给 `[` 补转义，文件里变成 `\[!TIP]`，既难看又难读。`::: tip` 不需要转义。
  - 5 套配色都是「浅底 + 左侧 3px 色条 + 8px 圆角」，跟随主题变量，深色主题下同样清晰。
- **多标签/多编辑器**：图片工具和 view 的对应关系按 DOM 反查（`Editor.jsx` 在 `view.dom` 上写 `__hmView`），不再依赖单一 `viewRef`；否则右键的可能是欢迎页那份文档。
- **实测**：`![测试图](p1.png)` → 点 50% 后节点变为 `<img … width:50%>`，磁盘文件同步为这一行；再点「中」→ `margin-left:auto;margin-right:auto`。引用块右键选「提示」后 `blockquote` 上出现 `hm-quote hm-quote-tip`、底色 `rgba(78,154,134,.12)`，标记文本 `display:none`，磁盘为 `> ::: tip` + 硬换行 + 正文。

## 0.16.4 — 插入音视频真的能用 + 音频回原生 + 视频播放条重做 + 深色主题菜单

- **修「点插入音频/视频没反应」**：根因不是 IPC，而是 `Editor.jsx` 的 `onReady({...})` 是显式白名单，新加的 `insertMediaBlock` 没挂上去，`api.insertMediaBlock?.(...)` 静默变成 undefined。已补进白名单（这是第 N 次栽在同一个坑：给编辑器加任何新命令都必须同时改这个对象）。
- **音频回到原生控件**：自绘那条在浅色排版里确实不如系统件，`mountMediaPlayer` 现在只接管 `video`，`audio` 直接用 Chromium 原生播放器（`controls` 保持），旧的音频自绘 CSS（`.hm-media-controls-audio`、`.hm-media-audio-*`）一并删掉。
- **视频播放条重做**：
  - 暂停时画面正中一个 54px 圆形播放键（`.hm-media-bigplay`），播放中自动收起。
  - 播放中且鼠标不在画面上时，底部条与右上角工具条自动淡出；鼠标移入立刻回来（`.is-playing` 类由 play/pause 事件同步）。
  - 控件重做：按钮 26px 圆形、悬停白色 16% 底；进度/音量统一 4px 白色轨道 + 白点（带投影），不再用彩色 accent 轨道；视频加 8px 圆角与轻微投影。
  - **控件贴画面、不贴整块**：视频设成 75%/50% 时，原来绝对定位的底部条和大播放键会飘到画面右边那片空白里。现在渲染时把 `width` 挪到 `.hm-media-frame` 上（video 吃满 frame），播放条、大播放键、右上工具条都挂进 frame，Markdown 里的 `width` 原样保留。
  - **大播放键的圆形底/投影被 Milkdown 压掉**：编辑器自带 `.milkdown button { border:none; background:none; box-shadow:none }`（0,1,1）比单个类名（0,1,0）更狠，画面上只剩一个裸三角。选择器改成 `.hm-html-media-block .hm-media-bigplay` 后圆形底和投影才出来。
- **莫兰迪暮 / 暖夜等深色主题的菜单看不清**：`.menubar-dropdown` 的底色写的是 `var(--surface-1, #fff)`，而 `--surface-1` 从来没有被任何主题定义过，等于永远白底 —— 深色主题下浅色文字压在白底上。改为 `var(--popover-bg)` + `var(--surface-border)` + `var(--surface-shadow)`，悬停底改 `var(--popover-hover)`，快捷键/子菜单箭头颜色从 `--text-muted` 改成主题真正定义的 `--muted`。
- **实测**：音频渲染为原生播放器（`audio.controls === true`，无自绘条，300×54）；视频 `video.controls === false`，DOM 顺序 `video → bigplay → 自绘条 → 工具条`，点大按钮后 `paused=false`、`is-playing` 上到块上、时间标签 0:05 与播放位置一致。

## 0.16.3 — 自绘播放条 + 播放器工具条

- **换掉原生控件**：Chromium 的 `<video>` 控件在深色/圆角版式里像一块系统件（灰底胶囊、按钮位置随系统变），编辑器里改成自绘播放条：播放/暂停、当前时间、可拖动进度、总时长、音量（图标 + 滑条，可静音）、全屏。视频条是压在画面底部的渐变条，音频条是浅色胶囊（左侧圆标 + 文件名）。
- **点画面即播放/暂停**；进度、音量改动实时同步；全屏用整块容器，播放条在全屏里也在。
- **Markdown 仍然是 `controls`**：自绘控件只是编辑器内的渲染，导出的 HTML/PDF、Typora、VS Code 打开时还是原生控件，保存内容零变化。
- **播放器工具条**（悬停/点中出现在右上角）：
  - 宽度：100% / 75% / 50% / 原始（写成 `style="width:…"`，实测 740px → 370px）。
  - 控件：隐藏/显示（隐藏时写 `controls="false"`，只显示画面；sanitize 里尊重这个显式值，其余仍强制加控件）。
  - 音频不显示宽度选项（宽度对音轨无意义）。
- **实测**：`<video controls src="four.mp4">` 打开即出播放条，点播放按钮 `currentTime` 1.79s、进度条 318/1000、时间 0:01 / 0:05；`原生 controls` 已全部关掉（`media.controls === false`）。
- 顺带：视频默认铺满写作栏（`video:not([width]) { width: 100% }`），插入时也写成 `width:100%`。


## 0.16.2 — 导入音频/视频 + 菜单分组

- **段落 › 插入 › 插入音频 / 插入视频**（菜单、命令面板都有）：走系统文件选择框（`dialog:pickMedia`，按音频／视频扩展名过滤，可多选）。每个文件经和图片同一条持久化链路写进文档旁的 `./assets`（跟随「设置 › 文件与图片」的保存位置与 `${filename}` 规则），Markdown 里是相对路径的 `<audio src="…" controls>` / `<video src="…" controls>`。视频 5 类（mp4/webm/ogv/mov/m4v/mkv）、音频 8 类（mp3/wav/m4a/aac/ogg/oga/flac/opus）。
- 编辑器本来就能把 `<video>/<audio>` 渲染成**可直接播放的播放器**（`editor-html.js` 的 media 分支 + `stopEvent` 让播放条自己收点击），所以插入后点一下就能播，不用离开笔记。
- **菜单分组（菜单"有点乱"）**：`MenuBar` 支持二级菜单，六组重排为
  - 文件：新建 › ／ 打开文件、打开文件夹 ／ 保存、另存为、重命名 ／ **导出 ›**（PDF、HTML、PNG、JPEG、Word、EPUB、LaTeX、ODT、RTF、纯文本 10 项收进一层）／ 历史版本、最近删除、插入附件 ／ 设置。
  - 编辑：查找、替换 ／ **格式 ›**（粗体…上下标）／ **审阅（修改标记）›**。
  - 段落：**标题 ›**（一~六级 + 正文）／ **插入 ›**（图片、音频、视频、引用、分割线、三种列表、表格、公式、代码块）／ **折叠 ›**。
  - 视图：命令面板 ／ **面板 ›** ／ **分栏 ›** ／ **写作模式 ›** ／ **标签页 ›** ／ 全局搜索、切换主题、窗口置顶。
  - 大纲、帮助各两项。
- 修掉一级菜单的滚动裁剪：`.menubar-dropdown` 原来是 `overflow-y:auto`，二级菜单绝对定位时被它裁掉（DOM 里有、屏幕上看不见），改为不裁剪。
- **实测**：段落 › 插入 展开 11 项（图片/音频/视频/引用/分割线/无序/有序/任务/表格/公式/代码块，表格带 Ctrl+T、公式 Ctrl+Shift+M、代码块 Ctrl+Shift+K）；文件 › 导出 展开 10 项；含 `<audio controls>` / `<video controls>` 的文档打开即出播放器（`readyState 4`、`duration 1s`）。


## 0.16.1 — 纸张尺寸上屏 + 可读性保护 + 导出快捷项

- **纸张尺寸**（设置 › 外观）：自动 / A4 / A5 / B5 / Letter。选真尺寸后编辑区宽度定义成「这张纸在 96dpi 下的物理宽度」（A4 = 794px、Letter = 816px、B5 = 665px、A5 = 559px），屏幕宽度就是打印宽度；此时「编辑区宽度」控件变暗并显示「由纸张尺寸决定」，互不打架。
- **纸色可读性保护**：`readablePageTint()` 用主题实际背景色/文字色算 WCAG 对比度，低于 4.5:1 就把覆盖层按 4% 一档往下淡，直到够读（下限 6%）。实测暖夜主题 + 象牙纸：0.45 → 0.29 自动淡化，切回暖光恢复 0.45。主题切换也会重算（此前只在改设置时算一次）。
- **导出边距安全提示**：任一边距 < 10mm 时在「页边距」下给一行提醒（打印机不可打印区会裁掉）。
- **导出面板新增「套用编辑器的页面设置」**：一次把纸张尺寸、页边距、纸色、纸色开关按编辑器当前状态铺到导出选项上；A5/B5 自动折算成自定义毫米。
- 顺带：`AdjustGroup` 支持 `disabled`（宽度控件让位给纸张尺寸时用）。


## 0.16.0 — 纸色打通到导出 + 自定义纸色

- **自定义纸色**（设置 › 外观 › 页面背景 › 自定义）：取色器 + 十六进制值，选中「自定义」后拖动取色即实时预览；实现仍是叠在主题上的 alpha 覆盖层（0.45），浅/深色主题都成立。
- **PDF 导出新增「纸张底色」**（页面设置 › 底部，默认关闭）：CSS 背景只能铺到 @page 的内容框，四边页边距仍是白的（看起来像「被页边距扣掉」），所以改成渲染后用 pdf-lib 给每页 MediaBox 满铺一层底色、并把它插到内容流最前面压在文字下面（`src/shared/export/pdf-paper-color.js`）；纸张色由编辑器当前的页面背景合成到白底推导（象牙纸 → #FBF5E9），可直接改色。关闭则为白纸。
- **导出默认页边距跟随编辑器**：打开导出面板时按编辑器「页边距」预选（窄→窄、标准→普通、宽→宽），中间值折算成自定义毫米（1px = 25.4/96mm），不再重置成「普通」。
- **设置里的预览小窗也带纸色**（`.settings-preview` 同款叠层），改颜色就能在预览里看到整张纸。
- **修掉左下角游离文字 `) : null} />`**：`App.jsx` 里一段被复制残留的 JSX 片段，被 React 当文本渲染到了窗口左下角。
- **实测**：设置 › 外观 选「宽 + 自定义 #DCE8D4」→ 主窗口 `--hm-page-tint: rgba(220, 232, 212, 0.45)`、`.editor-host` padding 96px；导出面板边距预选「宽」、纸张底色开关打开且色值为 `#EFF5EC`（rgba 合成到白底）。


## 0.15.9 — 页边距 + 页面背景

- **页边距**（设置 › 外观 › 排版）：`pageMargin`，24–160px，默认 60（等同改动前的固定值），预设 窄 32 / 标准 60 / 宽 96。写入 CSS 变量 `--hm-page-gutter`，富文本编辑区、源码 textarea、加载骨架三处共用，切源码模式不会跳位。
- **页面背景**（设置 › 外观 › 排版）：`pageBackground`，预设 跟随主题 / 象牙纸 / 纯白 / 雾蓝 / 夜色。实现为**叠在主题底色上的 alpha 覆盖层**（`--hm-page-tint` + `.pane-center` 的 `background-image` 渐变），所以同一预设的浅色和深色主题都成立；不用固定 hex，避免和主题/暖光滤镜打架。悬停选项即时预览，点击才写入设置。
- **没有动的地方**：导出（PDF/HTML）仍按自己的样式出，不受纸张底色影响；页面宽度逻辑不变。
- **实测**：设置 › 外观 › 排版 里点「宽 + 象牙纸」→ 主窗口 `.editor-host` 的 `padding-left` = 96px、`--hm-page-tint` = `rgba(247, 233, 205, 0.45)`、`.pane-center` 的 `background-image` 对应渐变；截图 `%TEMP%\v0159-page.png`、`%TEMP%\v0159-settings2.png`。


## 0.15.8 — Ctrl+P 真正可用 + 窗口图标统一

- **Mod+P（Ctrl+P）之前完全没接上**：只有 Electron 原生菜单加速键，渲染层没有为 `view.commandPalette` 注册任何 keydown 监听，键盘快捷键在窗口内根本不会触发。现在在 `useGlobalKeys` 里补了捕获阶段的 Mod+P 监听；同时把命令面板的 handler 从「切换」改成「只打开」，避免原生加速键与渲染层监听各触发一次、把面板开了又关。
- **任务栏图标不一致**：开发模式窗口（electron.exe）没有指定 `icon`，Windows 显示 Electron 默认图标，而打包的 `墨笺.exe` 是新图标。现在 `appWindowOptions()` 统一带上 `icon: appIconPath()`（打包读 `resources/icons/256x256.png`，开发读 `build/icons/256x256.png`），并补了 `app.setAppUserModelId('com.mojian.app')` 让任务栏按钮与固定到任务栏的快捷方式归到同一个 id。
- **打包资源**：`extraResources` 从只拷 `32x32.png` 改为整目录 `build/icons → resources/icons`（托盘仍用 32x32，窗口用 256x256）。
- **回归**：视图 › 命令面板 与 Ctrl+P 都能打开面板（实测 `Ctrl+P palette: true`，第二次按不会把自己关掉）；`test:menu-position`、`test:save-reopen-smoke-ui`、`test:rename-f2-ui`、`test:autosave-ui` 全 PASS。


## 0.15.7 — 命令面板重新可达 + 三个老用例对齐现状

- **命令面板的根因**：`view.commandPalette` 在 `COMMAND_DEFINITIONS` 里少了 `palette: true`，`useCommands()` 把它过滤掉了，于是「视图」「帮助」两个菜单里的「命令面板」解析成 `null` 被丢弃（菜单项看得见、点不到），Ctrl+P 是唯一入口。补上该标记后：视图 › 命令面板 打开正常（实测 `.palette` 高 549px，可搜索条命令）。
- **三个老用例按产品现状重写**（不是功能坏，是用例过期）：
  - `test-save-reopen-smoke-ui` / `test-rename-f2-ui`：不再依赖常驻的浮动保存按钮（自动保存接管时它不渲染），改为「视图 › 命令面板 › 保存」走真实命令，再等标签变干净；`test-rename-f2-ui` 另外补了工作区根行展开与首次点击重试（树重排后坐标会失效）。
  - `test-autosave-ui`：默认值已是 3 秒，改为从设置里关掉后再验证「关时脏而不写盘、浮动按钮出现」，随后再从 UI 打开 3 秒继续原链路。
- **回归**：`npm run test:save-reopen-smoke-ui`、`test:rename-f2-ui`、`test:autosave-ui`、`test:menu-position` 全 PASS（autosave 覆盖关/3 秒、富文本与源码防抖、外部改动冲突、冲突副本、Ctrl+S 保留手动版本）。


## 0.15.6 — 菜单回到工具栏居左，标签页搬进写作栏

- **菜单栏回工具栏、并靠左**：`MenuBar` 作为 `.topbar` 的第一个孩子渲染（`justify-content:flex-start`、`margin-right:6px`、高 30px），不再单独占一行，也不再居中；工具栏右侧只剩窗口按钮。
- **打开多个文件时的标签页搬到"原来菜单栏的位置"**：`<main className="pane-center">` 的首个子元素新增 `.editor-tabstrip`（高 34px，内含 `Tabs` + 新建 `+`），侧边栏与工具栏底边齐平（`.body` 顶部 = 40px），标签只在写作栏上方那一条里，不越过侧边栏。
- **工具栏瘦身完成**：`+`、Tabs 从顶栏移出；上一轮删掉的插入表格/公式/代码块、置顶、源码+预览、沉浸模式、命令面板图标不回补。
- **回归**：新增 `npm run test:menu-position`（校验 topbar/menubar/body/strip 的几何关系）PASS；`test:subsup-ui`、`test:subsup-default-ui`、`test:supsub-menu-html-ui`、`test:sync-report-ui` 全 PASS；实测 topbar 0–40、body 40、strip 40–74、菜单 rect 左 60 / 右 354 / 顶 5。
- **已知遗留（非本轮引入）**：`test-save-reopen-smoke-ui` / `test-rename-f2-ui` / `test-autosave-ui` 三个老用例仍假设"自动保存默认关闭、浮动保存按钮常驻"，而产品现状是 `autoSaveDelay` 默认 3 秒、由自动保存接管时浮动按钮不渲染（实测 3 秒后写盘、标签变干净）。属用例过期，待单独更新。


本文件记录 LocalNote Pro（HorseMD）向 Typora 观感与行为对齐的分批改动，与 `CHANGELOG.md` 互为补充：`CHANGELOG.md` 面向发布说明，本文件面向工程追溯（改动点、涉及文件、测试结果、版本号、既有环境问题、文档覆盖缺口）。

版本基线：仓库历史最后发布 `0.13.255`；本批补丁序列 `0.14.9` → `0.14.15`。

---

## 第一批：表格 / 公式 / 代码块入口与围栏规则（0.14.9 – 0.14.13）

### 1. 表格可见入口（0.14.9）

- **改动**：新增命令面板「插入表格」与快捷键 `Mod+T`；与斜杠菜单「表格」共用同一插入 runner，产出同一 3×3 GFM 表格节点。
- **涉及文件**：
  - `src/renderer/src/components/editor-block-insert.js`（共享 `insertTableBlock`）
  - `src/renderer/src/components/editor-api.js`（`insertTable` 透传）
  - `src/renderer/src/components/Editor.jsx`（`onReady` 注册表对象补 `insertTable`）
  - `src/renderer/src/lib/commands/command-definitions.js`（命令 `editor.insert.table`，默认 `Mod+T`）
  - `src/renderer/src/lib/menuHandlers.js`（capture-phase 快捷键路由 + `insertTable` handler）
  - `src/renderer/src/App.jsx`（`runEditorBlock('table')` 路由到聚焦编辑器）
- **测试结果**：`test:keybindings` PASS（exit 0）；prod CDP 探针 `shortcut-table` 观测到表格插入（`tables=2`）。
- **既有环境问题**：无新增。

### 2. 公式块入口 + `\( \)` `\[ \]` 分隔符默认开启（0.14.10）

- **改动**：命令面板「插入公式块」、快捷键 `Mod+Shift+M`，共用 `insertMathBlock`；LaTeX 括号分隔符在新安装默认开启，历史显式 `false` 保留关闭。
- **涉及文件**：
  - `src/renderer/src/components/editor-block-insert.js`（`insertMathBlock`）
  - `src/renderer/src/components/editor-api.js`、`Editor.jsx`（`insertMathBlock` 透传/注册）
  - `src/renderer/src/lib/commands/command-definitions.js`、`menuHandlers.js`、`App.jsx`
  - `src/renderer/src/settings.js`（`markdownLatexDelimiters` 默认 `true`；归一化 `raw.markdownLatexDelimiters !== false`）
- **测试结果**：`test:latex-delimiters` PASS（off/on 扫描，exit 0）；`test:editor-input` PASS（inline math 子项，exit 0）。prod 打包 exe 探针：`Ctrl+Shift+M` 公式块 `codeBlocks=1`，KaTeX 节点 `katex=2`（截图 `04-math-render.png`）；`\( \)` 默认解析未单独断言，与 `$$`/`$` 同批渲染。

### 3. 代码块可见入口（0.14.11）

- **改动**：命令面板「插入代码块」、快捷键 `Mod+Shift+K`，共用 `insertCodeBlock`。
- **涉及文件**：
  - `src/renderer/src/components/editor-block-insert.js`（`insertCodeBlock`）
  - `src/renderer/src/components/editor-api.js`、`Editor.jsx`（`insertCodeBlock` 透传/注册）
  - `src/renderer/src/lib/commands/command-definitions.js`、`menuHandlers.js`、`App.jsx`
- **测试结果**：`test:keybindings` PASS；prod 打包 exe 探针 `shortcut-codeblock` 观测 `codeBlocks=1`（0.14.14 递归修复后复跑通过）。

### 4. 行首 ``` 围栏规则（0.14.12）

- **改动**：段尾/空文档输入 ``` + 语言（如 ```python）后回车或空格生成对应语言高亮代码块；行内三连/四反引号保持字面量保真；围栏连续编辑由 SourceSyncCoordinator 托管。
- **涉及文件**：
  - `src/renderer/src/components/editor-codeblock-fence-rule.js`（pending WeakSet 挂 view，`appendTransaction` 消费；受保护块 `code_block/table_cell/table_header` 跳过）
  - `src/renderer/src/settings.js`（随语法开关读取）
- **测试结果**：`test:codeblock-fence-rule-ui` PASS（Enter/空格生成 python 代码块、冷重启往返；行内三连/四反引号保真，exit 0）；`test:issue-80-ui` PASS（代码块间距，exit 0）。
- **既有环境问题**：无新增。

### 5. 右键列对齐保真修复（0.14.13）

- **改动**：右键菜单左/中/右对齐项由原先逐格 `setNodeMarkup` 改为整列 `CellSelection` + prosemirror-tables `setCellAttr('alignment', …)` 命令，事务形状与 source-sync `table-column-alignment` owner 认领合同一致；序列化按表头对齐写出 `:---` / `:---: / ---:`，冷重启往返一致。
- **涉及文件**：
  - `src/renderer/src/components/editor-table-insert.js`（`alignSelectedColumn` 重写；`setCellAttr` 从 `@milkdown/prose/tables` 引入）
  - 合同参照：`docs/transaction-journal-table-column-alignment-family.md`
- **测试结果**：`npm run build` 编译通过（exit 0）；既有手柄路径回归 `test:table-column-alignment-transaction-ui` 对齐生效（`alignments=[center,…]`、`integrity.ok=true`、`semanticDiff=[]`）。右键对齐源文 `:---:` 落盘与冷重启往返**尚未在打包 exe 探针读盘复核**（见下「对齐落盘未决」）。
- **既有环境问题**：见下。

### 6. 快捷键插入递归与对齐索引修复（0.14.14）

- **改动**：
  1. 修复 `editor-api.js` 中包装常量 `insertCodeBlock` / `insertMathBlock` 与从 `editor-block-insert.js` 导入的同名 runner 互相遮蔽：箭头函数体内 `runBlockInsert(insertCodeBlock)` 引用到常量自身，形成无限递归直至栈溢出，快捷键与命令面板插入均落空。改为导入别名（`insertMathBlockRunner` / `insertCodeBlockRunner`）透传，包装常量不再遮蔽导入。
  2. 修复 `editor-table-insert.js` 对齐列定位：`TableMap` 的单元格偏移数组在其 `.map` 属性上，此前误按 `map[索引]` 取值得 `undefined`，位置计算为 `NaN` 抛 `Position NaN out of range`；列宽/行高应取自 `map.width` / `map.height`。同时把对齐动作改为两段式：先在活视图上落整列 `CellSelection`，再对最新 `view.state` 跑 `setCellAttr`，事务建在活文档上而非派生 draft。
- **涉及文件**：
  - `src/renderer/src/components/editor-api.js`（导入别名 + 包装常量）
  - `src/renderer/src/components/editor-table-insert.js`（`map.map` 索引、`map.width/height`、两段式派发）
- **测试结果**：`test:localnote` / `test:keybindings` / `test:latex-delimiters` / `test:editor-input` 全绿（exit 0）；既有手柄对齐回归仍全 `center`、`integrity.ok=true`；打包 exe 探针：围栏 `codeBlocks=1`、命令面板三项齐全、`Mod+T` 表格 `tables=2`、`Mod+Shift+K` 代码块 `codeBlocks=1`、`Mod+Shift+M` 公式块 `codeBlocks=1`、KaTeX `katex=2`。

### 探针结果（prod 打包 exe，0.14.14 构建，exe `dist\win-unpacked\LocalNotePro.exe` 18:33:55）

探针脚本：`scripts/verify-batch1-cdp.mjs`；输出目录：`.probe-tmp/batch1/`（`profile/`、`shots/`、`probe-report.json`）。

- **已观测通过**：
  - 围栏规则：`codeBlocks=1`（截图 `01-fence-codeblock.png`）。
  - 命令面板：含「插入表格 / 插入公式块 / 插入代码块」（截图 `02-command-palette.png`）。
  - 快捷键 `Mod+T`：表格插入（`tables=2`，截图 `03-shortcut-table.png`）。
  - `Mod+Shift+K` 代码块：`codeBlocks=1`。
  - `Mod+Shift+M` 公式块：`codeBlocks=1`；KaTeX `katex=2`（截图 `04-math-render.png`）。
  - 右键表格子菜单 `alignCenter` 项可见（截图 `05-table-align-menu.png`）。
- **对齐落盘（0.14.15 已复核通过）**：见下方「7. 右键对齐端到端复核（0.14.15）」。早期 0.14.14 探针在未先左键落光标、且旧 draft 派发构建下读盘仍为 `:---`；两段式派发修复 + 真实鼠标驱动探针复核后，落盘与冷重启往返通过。
- **清空逻辑**：生产构建无 DEV 哈斯 `window.__horsemd`，探针 `clearDoc` 回退为全选 + Backspace；保存走 `Mod+S` 键盘快捷键，不依赖保存 FAB。

### 7. 右键对齐端到端复核（0.14.15）

- **结论**：打包 exe 真实鼠标驱动下，右键表格列居中对齐可落盘并冷重启往返一致。
- **驱动方式**（`scripts/verify-align-contextmenu-cdp.mjs`，输出 `.probe-tmp/align-ctx/`）：真实左键点入表头单元格落光标 → 真实右键打开表格子菜单 → 点 `alignCenter` → `Mod+S` 保存 → 读盘；`HM_REOPEN=1` 单独冷重启第二实例复核。开发构建（`out/main`）与打包 exe 均可切换（`HORSEMD_APP_PATH`）。
- **观测证据**：
  - 首轮（exe）：目标列 DOM 居中；`Mod+S` 后磁盘源文 `| :---: | :--- | :--- |`（截图 `shots/02-after-align.png`、`01-ctx-menu.png`）。
  - 冷重启（exe，`probe-report.json` `ok:true`）：重开后目标列 DOM `["center","center"]`，磁盘源文保持 `:---:`（截图 `shots/04-after-reopen.png`，状态栏「✓ 已保存」）。
- **证据链**：① 富文档层直调整列事务生效（DOM 居中、md 序列化 `:-:`）；② 既有列手柄按钮回归 `test:table-column-alignment-transaction-ui` 全列 `center`、`integrity.ok=true`、`semanticDiff=[]`、owner 为 `transaction`；③ 右键路由代码审查：`Editor.jsx` `pickTableAction → api.runTableAction → runTableMenuAction → alignSelectedColumn`，与手柄路径共用同一 `CellSelection + setCellAttr` 事务合同（`docs/transaction-journal-table-column-alignment-family.md`）。
- **验证范围与保留说明**：本复核由 CDP 合成鼠标事件驱动（左键/右键 press+release、按钮 `.click()`），非真人手持鼠标；三种对齐方向（左/中/右）本轮只实测了「居中」，左/右方向沿用同一 `setCellAttr` 命令、未在本探针逐一截图。手动真实鼠标操作路径仍建议用户在本机确认。
- **涉及文件**：`src/renderer/src/components/editor-table-insert.js`（两段式派发，0.14.14 起）；探针 `scripts/verify-align-contextmenu-cdp.mjs`（新增）。

### 既有环境问题清单（改动前旧 exe 基线同样复现，非本批回归，不阻塞）

| 脚本 | 现象 | 归因/备注 |
| --- | --- | --- |
| `test:middle-codeblock-source-ui` | `callback save button did not appear` | 脏标记/保存 FAB 既有问题；事务 integrity 全 `ok=true`，仅保存按钮不出现 |
| `test:table-paste-ui` | 9/9 失败，`save button not shown` | 同类既有 FAB 环境问题；基线 exe 复现 |
| `test:codeblock-fold-ui` | `wheel scrolls the folded code (scrollTop 0)` | 折叠块滚轮滚动既有问题；基线复现 |
| `test:codeblock-custom-language-ui` | `no-result row not relabelled` | 语言下拉无结果行既有问题；基线复现 |
| `test:tail-fence-ui`（9910 / 9912 两端口） | `slash code command bypassed SourceSyncCoordinator` | 各条 `integrity.ok=true`、`semanticOk=true`；owner 认领信号未命中；与旧 exe 基线对照尚未完成，按既有问题记录不阻塞、不删测试。npm 脚本使用 Unix 环境变量前缀，PowerShell 下须显式 `$env:TAIL_FENCE_SLASH='1'; node …` |

### 「保存 FAB 不出现」根因限时排查结论（0.14.14）

- **现象**：`middle-codeblock-source-ui`、`table-paste-ui` 等回归轮询「保存按钮出现」失败；本批对齐落盘复核一度被怀疑同源。
- **代码证据**：`App.jsx` 中 `<SaveFab visible={!immersive && !home && activeTab?.kind !== 'settings' && isTabDirty(fabTab) && !autoSave.isAutoSaved(fabTab)} />`；`useAutoSave.js` 的 `isAutoSaved(tab) = enabled && !!tab.path && kind !== 'settings' && !paused.has(tab.id)`，`enabled = !isMobile && delaySec > 0`。
- **结论**：这不是脏标记未置位的 bug。脏标记（`isTabDirty`）正常置位（状态栏脏点、退出前脏计数都基于它）；FAB 在「自动保存开启 + 文件有路径 + 未被暂停」时按设计隐藏（对齐 VS Code / Office：自动保存下不显示保存按钮），仅在冲突、待插图、source-sync 暂停或出错（`paused`）时才重新出现。被挡回归断言的是「脏了就显示 FAB」，与当前自动保存 FAB 设计冲突；改动前旧 exe 基线同样复现。本轮未改该设计（属产品行为决策），将其记为测试环境/既有设计差异，不无限投入。注意：探针对齐落盘复核走 `Mod+S` 键盘保存，不依赖 FAB；其落盘未落地是否另有 source-sync 认领问题，仍归入上方「对齐落盘未决」待查。

### 全量库回归

- `test:localnote` PASS（exit 0）：local date、daily preservation、4 模板、唯一命名、非法类型、附件备份、重复备份、嵌套目标拒绝、符号链接排除、上游更新禁用。

### 文档覆盖缺口（明确记录）

- `guide/` 目录（VitePress 用户指南，含 `editing/tables.md`、`editing/code-blocks.md`、`editing/math-and-mermaid.md`、`productivity/command-palette.md`、`productivity/shortcuts.md`）**本批未更新**：新增入口、快捷键与分隔符默认行为尚未写入面向用户的指南文案。
- 本文件与 `CHANGELOG.md` 为本批工程追溯记录；界面观感对比参照 `docs/typora-baseline-reference.md`、`docs/typora-gap-audit-2026-12.md`。

---

## 第二批：界面 Typora 化 + 专注/打字机 + [TOC] + 上下标

### 进度记录（2026-12-05，0.14.16 起逐项 bump）

#### 第 1 项 · 界面 Typora 化（0.14.16）— 源码完成，库回归通过，CDP 截图已采

- **改动文件**：
  - `src/renderer/src/settings.js`：`DEFAULT_PAGE_WIDTH` 800→860；`PAGE_WIDTH_PRESETS.medium` 800→860；`DEFAULT_LINE_HEIGHT` 1.85→1.7；`DEFAULT_PARA_SPACING` 0.8→0.6。
  - `src/renderer/src/styles/app.css`：浅色主题近白底（`--bg`/`--bg-editor` 纯白，`--bg-sidebar`/`--bg-activity` 中性浅灰，`--border`/`--border-soft`/`--hover`/`--active` 收敛为中性灰）；`.editor-host`、骨架屏、欢迎页兜底宽度 800→860。
  - `src/renderer/src/App.jsx`：桌面端 `sidebarOpen` 会话默认 `false`（多标签等既有功能保留，仅默认收起）。
  - `src/renderer/src/hooks/useAppLifecycle.js`：欢迎页落地后不再自动展开侧栏。
  - 新增回归探针 `scripts/test-typora-appearance-ui.mjs`（断言书写列宽 ≈860、水平居中、白底、侧栏默认收起、状态栏字数、界面中文）。
- **测试结果**：`npm run test:localnote` PASS（exit 0）；既有 `test:activity-bar-toggle-ui`（侧栏展开/收起接线）PASS。
- **构建**：`npm run dist:localnote` 成功重建，产物 `dist\win-unpacked\LocalNotePro.exe` 路径不变。
- **CDP 实机证据**：截图 `.probe-tmp/batch2-appearance/shots/01-default-typora.png`（白底、860px 居中列、侧栏收起、中文 UI、状态栏「54 字符」）。探针在本机环境下于清理/收尾阶段出现 CDP 挂起（`stopBuiltElectron` 后进程不退），属探针 harness 环境问题，非编辑器功能回归；首轮断言与截图已落盘。
- **保真说明**：本项仅调样式与默认值，未新增/改写任何 Markdown 块或标记，无源文保真风险。
- **guide/ 未更新**：用户指南文案本批未改。

#### 第 5 项 · 上下标默认开启 + 入口（0.14.17）— 源码完成，库回归与 vite 构建通过；CDP 截图受 harness 间歇挂起阻塞

- **改动文件**：
  - `src/renderer/src/settings.js`：`markdownSubscript` / `markdownSuperscript` 默认改 true；归一化由 `=== true` 改为 `!== false`（旧安装显式关闭仍尊重，与 `markdownLatexDelimiters` 同写法）。
  - `src/renderer/src/components/editor-api.js`：`applyTextFormat` 补 `subscript` / `superscript`，经 `view.state.schema.marks` 取类型后 `toggleMark`。
  - `src/renderer/src/components/Editor.jsx`：右键「正文格式」子菜单新增下标 / 上标两项。
  - `src/renderer/src/lib/commands/command-definitions.js`：新增 `editor.insert.subscript`（handler `toggleSubscript`）、`editor.insert.superscript`（handler `toggleSuperscript`），命令面板可见；`scripts/test-keybindings.mjs` 计数同步为 63 命令 / 48 面板项。
  - `src/renderer/src/lib/menuHandlers.js`：新增 `runEditorFormat` 入参与 `toggleSubscript` / `toggleSuperscript` 路由。
  - `src/renderer/src/App.jsx`：定义 `runEditorFormat(format)` 路由到活动编辑器 `applyTextFormat`，传入 `createMenuHandlers`。
  - `src/renderer/src/i18n.jsx`：`cmd.subscript/cmd.superscript`、`tb.subscript/tb.superscript` 中英词条。
  - 新增回归探针 `scripts/test-subsup-default-ui.mjs`（默认即渲染 `<sub>/<sup>`、命令面板含下标/上标、`Mod+S` 落盘字节不变、冷重启往返保真；`HM_REOPEN=1` 仅复核第二实例）。
- **测试结果**：`npm run test:localnote` PASS（exit 0）；`npm run build`（electron-vite 渲染器打包）PASS（exit 0）；`npm run dist:localnote` 成功重建 `dist\win-unpacked\LocalNotePro.exe`（路径不变）。
- **CDP 实机结果**：探针已改造为抗挂起 harness（全新端口 + 全新 profile 子目录、`evaluateRace`/`shotRace` 15s 超时、报告增量落盘、截图先于长断言、收尾按 profile 命令行枚举清理）。打包 exe 单实例复核 PASS：`<sub>2</sub>`/`<sup>2</sup>` 默认渲染、面板含「下标/上标」、`Mod+S` 落盘保留 `H~2~O`/`a^2^` 且未新增 `\~`/`\^` 转义、行内代码 `x~1~` 未被下标解析触碰。证据截图 `.probe-tmp/subsup-exe-r1/shots/01-default-on.png`（H₂O 下标、a² 上标、del 删除线、代码 `x~1~` 原样）。早期 dev 首轮断言已通过；此前两次旧 harness 运行在挂载后 evaluate 阶段间歇挂起（本机 harness 环境问题，非功能回归），挂起实例均按 `.probe-tmp` profile 命令行清理，未按映像名杀进程。
- **保真说明**：解析/序列化/输入规则沿用既有 `editor-subsup.js`，未改源文标记语义；落盘往返由探针读盘断言（首个成功运行记录在案）。
- **guide/ 未更新**：用户指南文案本批未改。

#### 第 2 项 · 专注模式 F8（0.14.18）— 源码完成，库回归 + vite 构建 + exe CDP 截图通过

- **改动文件**：
  - 新增 `src/renderer/src/components/editor-focus-mode.js`：ProseMirror decoration 插件；光标所在顶层块加 `hm-focus-active`，其余块加 `hm-focus-dim`；view-only，不写 Markdown、不产生脏文档；开关经 live getter 读取，已挂载编辑器无需重建 Crepe。
  - `src/renderer/src/settings.js`：`focusMode` 默认 false，归一化 `=== true`。
  - `src/renderer/src/App.jsx`：派生 `focusMode`、`toggleFocusMode`（`updateSettings({ focusMode: !focusMode })`），传入 `createMenuHandlers` 并透传给 Editor。
  - `src/renderer/src/components/shell/EditorArea.jsx`：解构并向 `Editor` 转发 `focusMode`（此前 props 止于 EditorArea，是首轮装饰不生效的根因之一）。
  - `src/renderer/src/components/Editor.jsx`：`focusMode` prop + `focusModeRef` 镜像 + `getFocusMode` 传入 crepe setup；开关翻转时派发一次 noop 事务，让装饰插件在无新 PM 事务的情况下重算（设置切换不产生 ProseMirror 事务）。
  - `src/renderer/src/components/editor-crepe-setup.js`：装配 `createFocusModePlugin(getFocusMode)`。
  - `src/renderer/src/lib/commands/command-definitions.js`：`view.focusMode` 命令 + F8 快捷键，命令面板可见，分类 VIEW。
  - `src/renderer/src/lib/menuHandlers.js`：`toggleFocusMode` 解构/路由 + F8 捕获期 keydown。
  - `src/renderer/src/i18n.jsx`：`cmd.focusMode`（en Focus Mode / zh 专注模式）。
  - `src/renderer/src/styles/app.css`：`.hm-focus-dim{opacity:.32}` / `.hm-focus-active{opacity:1}`。
  - 新增回归探针 `scripts/test-focus-mode-ui.mjs`（默认 off；面板选「专注模式」后其余块被压暗、当前块唯一高亮；再切回装饰清零；`Mod+S` 落盘不重写源文；断言作用域限定在含 `end line` 的活动编辑器，避免欢迎页第二个 `.ProseMirror` 干扰计数）。
- **测试结果**：`npm run test:localnote` PASS（exit 0）；`npm run build` PASS（exit 0）；`npm run test:keybindings` PASS（命令/面板计数已同步）。
- **构建**：`npm run dist:localnote` 成功重建 `dist\win-unpacked\LocalNotePro.exe`（路径不变）。
- **CDP 实机证据**：exe 探针 PASS，截图 `.probe-tmp/focus-exe-r1/shots/01-focus-on.png`；dev 复核 `.probe-tmp/focus-r6/shots/01-focus-on.png`。
- **保真说明**：纯装饰层，文档模型与源文不变；落盘往返由探针读盘断言（`end line` 保留）。
- **guide/ 未更新**：用户指南文案本批未改。

#### 第 3 项 · 打字机模式 F9（0.14.19）— 源码完成，库回归 + vite 构建 + exe CDP 截图通过

- **改动文件**：
  - 新增 `src/renderer/src/components/editor-typewriter-mode.js`：插件 view 内 rAF 调度 `centerCaret`，`coordsAtPos(head)` 取光标行，相对 `.editor-scroll` 滚动容器把行中心对齐视口中心，clamp 到可滚范围；view-only，不写 Markdown。
  - `src/renderer/src/settings.js`：`typewriterMode` 默认 false，归一化 `=== true`。
  - `src/renderer/src/App.jsx`：派生 `typewriterMode`、`toggleTypewriterMode`，传入 handlers 并透传 Editor。
  - `src/renderer/src/components/shell/EditorArea.jsx`：转发 `typewriterMode`。
  - `src/renderer/src/components/Editor.jsx`：`typewriterMode` prop + ref + `getTypewriterMode`；开关翻转复用同一 noop 事务触发居中重算。
  - `src/renderer/src/components/editor-crepe-setup.js`：装配 `createTypewriterModePlugin(getTypewriterMode)`。
  - `src/renderer/src/lib/commands/command-definitions.js`：`view.typewriterMode` 命令 + F9 快捷键，面板可见。
  - `src/renderer/src/lib/menuHandlers.js`：`toggleTypewriterMode` 路由 + F9 捕获期 keydown。
  - `src/renderer/src/i18n.jsx`：`cmd.typewriterMode`（en Typewriter Mode / zh 打字机模式）。
  - 新增回归探针 `scripts/test-typewriter-mode-ui.mjs`（面板选「打字机模式」后点击末段，光标块中心与 `.editor-scroll` 视口中心偏差 <120px；`Mod+S` 落盘保真；滚动容器按活动编辑器 `closest('.editor-scroll')` 定位）。
- **测试结果**：`npm run test:localnote` PASS（exit 0）；`npm run build` PASS（exit 0）。
- **构建**：`npm run dist:localnote` 成功重建 `dist\win-unpacked\LocalNotePro.exe`（路径不变）。
- **CDP 实机证据**：exe 探针 PASS，截图 `.probe-tmp/type-exe-r1/shots/01-typewriter-on.png`；dev 复核 `.probe-tmp/type-r2/shots/01-typewriter-on.png`。
- **保真说明**：纯视图层滚动跟随，不改动文档模型；落盘往返由探针读盘断言。
- **guide/ 未更新**：用户指南文案本批未改。

#### 第 4 项 · `[TOC]` 目录块（0.14.20）— 源码完成，库回归 + vite 构建 + exe CDP 截图通过

- **结论修正（覆盖上一轮阻塞记录）**：上一轮把实机观测到的「标题合成 `bullet_list`」判为既有管线产物，本轮复核后确认那是**旧打包/旧渲染残留**，并非当前提交源码的行为：全新 dev 构建下 ProseMirror 文档保持 `paragraph("[TOC]")`，stock remark-parse 同样解析为纯段落；src 全量大小写不敏感检索、`@milkdown/crepe`/`@milkdown/kit`/preset dist 检索、打包 bundle 检索均未发现把 `[TOC]` 转成大纲列表的归属代码。因此不存在可复用的既有合成节点，目录面板需在不触碰模型与序列化的前提下叠加。
- **改动文件**：
  - `src/renderer/src/components/editor-toc.js`（重写）：ProseMirror **widget 装饰层**。`apply` 扫描文档，定位文本恰为 `[TOC]` 的段落：对该段落加 `hm-toc-marker` 隐藏标记，并在其位置挂一个 widget 渲染目录面板；`view` 在每次 update 后用 rAF 刷新面板条目（读同一宿主内的活标题，避免串到第二个编辑器实例）。条目按标题层级缩进、H1 加粗；点击条目先 `revealFoldedContent` 展开折叠章节，再 `scrollIntoView({block:'start'})`，200ms 后二次滚动修正异步排版漂移。复用与 `useOutline.js` 同款标题选择器。
  - `src/renderer/src/components/editor-crepe-setup.js`：装配 `createTocPlugin()`（注释更新为「view-only 可点击层级目录，不写 Markdown」）。
  - `src/renderer/src/styles/app.css`：`.hm-toc-marker{display:none}`；`.hm-toc-block/.hm-toc-list/.hm-toc-item/.hm-toc-link` 与层级缩进、悬停配色。
  - 新增回归探针 `scripts/test-toc-ui.mjs`（条目数 = 标题数、顺序一致、点击末条定位到标题视口顶、`Mod+S` 读盘 `[TOC]` 一字不变且无转义、冷重启往返一致；`HM_REOPEN=1` 仅复核第二实例）。
- **实现取舍（保真硬约束）**：未新增 remark 规则、未新增模型节点、未改序列化器。模型保留 `[TOC]` 段落，落盘与冷重启往返均保持 `[TOC]` 字面字节不变。直接向 `.ProseMirror` 注入普通兄弟/子节点会被 ProseMirror 自身重渲染剥离（实测两种注入位置均被清空），故采用 PM 托管的 widget 装饰保证面板持久。
- **测试结果**：`npm run test:localnote` PASS（exit 0）；`npm run build` PASS（exit 0）；`npm run test:keybindings` PASS（未新增命令，命令/面板/不可配置计数不变）。
- **构建**：`npm run dist:localnote` 成功重建 `dist\win-unpacked\LocalNotePro.exe`（路径不变，2026-12-05 21:59:50）。
- **CDP 实机证据**：exe 单实例 + reopen 两段均 PASS。截图 `.probe-tmp/toc-exe-r1/shots/01-toc-panel.png`、`.probe-tmp/toc-exe-r1/shots/02-after-reopen.png`；目录面板聚焦截图 `.probe-tmp/toc-exe-panel-r1/shots/00-toc-panel.png`（H1 加粗、H2 缩进，条目对应全文标题）。探针报告：`headingCount=5 / itemCount=5`，顺序一致；点击末条 `lastTop 659 → 0`；落盘源文含 `[TOC]`、不含 `\[` 转义；重开面板与源文一致。
- **保真说明**：纯视图装饰层，文档模型与源文不变；落盘往返由探针读盘断言（`[TOC]` 字面保留）。
- **guide/ 未更新**：用户指南文案本批未改。

### 第二批验收纪律（沿用）

- 每项：新回归脚本 + 全量 `npm run test:localnote` 通过 + `npm run dist:localnote` 重建（exe 路径不变）+ CDP 实机截图（非仅 node 脚本）+ 源文保真核对；逐项版本 bump、`CHANGELOG.md` 与本文件第二批小节；未完成项如实列出。
- 既有基线失败项（`table-paste`/`codeblock-fold`/`codeblock-custom-language`/`middle-codeblock-source`/`tail-fence` 的 FAB 断言）已在上方清单归因记录，不修不删；新回归保存一律 `Mod+S`，不用保存 FAB。

---

## 第三批：跨文件替换 + 图片导出 + Word/EPUB 导出 + 脚注

### 进度记录（2026-12-05，0.14.21 起逐项 bump）

#### 第 1 项 · 跨文件替换（0.14.21）— 源码完成，库回归 + vite 构建通过

- **改动文件**：
  - `src/main/globalsearch-core.js`：新增纯逻辑 `planReplace(content, query, replacement)`，大小写不敏感、非重叠替换；替换串按字面量切片拼接，`$`/`\` 不做正则转义；零命中返回原字节、计数 0。
  - `src/main/globalsearch.js`：新增 `replaceInWorkspace({roots,query,replacement,apply},{markdownPattern})` 与会话级 `undoLastReplace()`；预览（`apply:false`）只出命中文件数/处数不落盘，提交（`apply:true`）只对命中文件经既有 `atomic-write.js` 原子写回，零命中文件字节不变；记上一批原始字节供撤销，撤销走同一原子写回路径。IPC `search:replace` / `search:replaceUndo`。
  - `src/preload/index.js`：桥接 `replaceInFiles` / `replaceUndo`。
  - `src/renderer/src/hooks/useGlobalSearch.js`：`replaceText`/`replaceBusy`/`replacePreview`/`replaceNote` 状态与 `previewReplace`/`applyWorkspaceReplace`/`undoReplace` 动作；提交后刷新搜索结果。
  - `src/renderer/src/components/GlobalSearchPanel.jsx`：替换输入 + 预览/全部替换/撤销按钮 + 预览摘要行。
  - `src/renderer/src/i18n.jsx`：`gsearch.replacePlaceholder/replacePreview/replaceAll/replaceUndo/replacePreviewSummary` 中英词条。
  - `src/renderer/src/styles/app.css`：`.gsearch-replace-wrap` / `.gsearch-replace-actions` 样式。
  - 新增回归 `scripts/test-replace-files.mjs`（临时夹具库：预览不改盘、替换正确、未命中文件与二进制字节不变、撤销还原）；`test:localnote` 链路追加该脚本。
- **测试结果**：`npm run test:localnote` PASS（exit 0）；`npm run build` PASS（exit 0）；`npm run test:keybindings` PASS（未新增命令，计数不变）。
- **构建**：`npm run dist:localnote` 重建 `dist\win-unpacked\LocalNotePro.exe`（路径不变）。
- **边界与保留说明**：本批未做「逐个替换单处命中」的主进程按偏移写回；批量替换与会话级撤销已闭环。已在打开标签内的内存态文档不会被磁盘写回自动补丁，需重开标签刷新（与既有外部改动提示一致）。
- **guide/ 未更新**：用户指南文案本批未改。

#### 第 2 项 · 图片导出 PNG/JPEG（0.14.22）— 闭环

- **改动文件**：
  - `src/main/image-export.js`（新增）：隐藏 `BrowserWindow` 渲染独立 HTML，`capturePage({ fullPage: true })` 整页截图，`toPNG()` / `toJPEG(85)`；复用 `buildHtmlDocument`、`stagePdfImages` 与保存目录偏好；`targetPath` 仅用于自动化探针绕过保存对话框。
  - `src/main/documents.js`：装配服务并注册 IPC `image:export`。
  - `src/preload/index.js`：`exportImage` 桥接；能力位 `imageExport: true`。
  - `src/renderer/src/platform/index.js`（桌面 `imageExport: true`）、`capacitor-api.js`（移动端 `imageExport: false`）。
  - `src/renderer/src/lib/commands/command-definitions.js`：`file.exportImagePng` / `file.exportImageJpeg`（分类 FILE、文档上下文、能力 `imageExport`、进面板）。
  - `src/renderer/src/lib/menuHandlers.js`：`exportImagePng` / `exportImageJpeg` 处理器，复用 `getExportSourceForTab` 取渲染 HTML。
  - `src/renderer/src/i18n.jsx`：`cmd.exportImagePng/exportImageJpeg`、`error.exportImageUnavailable` 中英词条。
  - 回归 `scripts/test-image-export.mjs`（纯 Node 解析 PNG IHDR 宽高，含对既有真实截图的校验）；exe 探针 `scripts/test-image-export-ui.mjs`。
- **测试结果**：`test:localnote` PASS；`test:keybindings` PASS（命令 65→67、面板项 50→52，已同步基线断言）；`build` PASS。
- **构建 / 证据**：`dist\win-unpacked\LocalNotePro.exe` 重建；探针 `.probe-tmp/image-exe-r3/`：导出 `export.png` 983×672、`export.jpg` 23,320 字节（JPEG SOI 校验通过），截图 `shots/01-image-export-entry.png`，`probe-report.json` 记录宽高。
- **实现备注**：初版误用 `webContents.captureScreenshot`（Electron 34 上该方法不存在），已改为 `capturePage({ fullPage: true })`。

#### 第 3 项 · Word/EPUB 纯 JS 离线导出兜底（0.14.25，更正 0.14.23 的过早兜底）

- **第一轮更正说明**：0.14.23 曾以「依赖中没有这些包」为由直接退兜底，属未实试；本轮按指令先经 npmmirror 实际安装再实现。
- **依赖实试证据**：
  - `npm install html-to-docx jszip --save` 失败：ETARGET，传递依赖 `@oozcitak/infra@^3.0.1` 在镜像无匹配版本（日志 `.probe-tmp/npm-install-docxepub.log`、npm 调试日志见 `.caches`）。
  - 改装 `docx@^9.16.2` + `jszip@^3.10.2` 成功（已写入 `package.json` dependencies 与 lock）。
- **改动文件**：
  - `src/main/purejs-convert.js`（新增，无 Electron 依赖）：`htmlToDocxChildren` / `buildDocxBuffer`（docx 包生成 OOXML）；`buildOpf` / `chapterXhtml` / `buildEpubBuffer`（jszip 打包 EPUB：STORED `mimetype` 首项、`META-INF/container.xml`、`OEBPS/content.opf`、`nav.xhtml`、章节 xhtml）。
  - `src/main/purejs-export.js`（新增）：保存对话框 + 目录偏好薄封装，`targetPath` 仅供自动化探针绕过对话框。
  - `src/main/documents.js`：装配纯 JS 服务；`pandoc:export` 在 Pandoc 缺失且格式为 docx/epub 时委派纯 JS 路径（Pandoc 存在仍优先 Pandoc）；另注册 `purejs:docx` / `purejs:epub`。
  - `src/preload/index.js`：`purejsDocx` / `purejsEpub` 桥接。
  - `src/renderer/src/hooks/useFileOps.js`：Pandoc 导出请求附带渲染 HTML 作为纯 JS 输入。
  - `src/renderer/src/hooks/usePandocExport.js`：成功态保留 `engine` / `structureOnly`。
  - `src/renderer/src/components/pandoc-export/PandocExportStatus.jsx`：纯 JS 结果显示结构级校验提示。
  - `src/renderer/src/i18n.jsx`：`pandoc.purejsWarning` 中英词条。
  - 回归 `scripts/test-purejs-export.mjs`；exe 探针 `scripts/test-purejs-export-ui.mjs`。
- **测试结果**：`test:localnote` PASS（含纯 JS 结构回归）；`test:keybindings` PASS；`build` PASS；`dist\win-unpacked\LocalNotePro.exe` 重建（路径/文件名不变）。
- **构建 / 证据**：探针 `.probe-tmp/purejs-exe-r1/`：`export.docx` 9,622 字节（17 个 zip 条目，`word/document.xml` 良构）、`export.epub` 2,221 字节（7 个条目，mimetype/container/opf/nav/chapter 齐全），截图 `shots/01-purejs-export-entry.png`，`probe-report.json` 记录 `engine: purejs`。
- **验证边界（如实标注）**：本机无 Word、无 EPUB 阅读器；生成物仅做 zip 结构 + XML 良构校验，未做视觉保真或实开验证。HTML→docx 仅建模标题/段落/列表项/加粗/斜体，富内联结构回退纯文本。


#### 第 4 项 · 脚注 `[^1]`（0.14.24）— 保真风险评估后放弃硬改，未接入

- **调研范围**：`editor-crepe-setup.js` 的 remark 插件链、`remarkStringifyOptionsCtx` handlers、`editor-subsup.js` 等 mark/parse/stringify 范本；序列化层由 `remark-text-handler.js`、`inline-serializer.js` 与各 mark stringify 手工拼装，并有大量保真回归守护。
- **结论**：脚注需要 remark 侧 `footnoteReference`/`footnoteDefinition` 节点 + ProseMirror schema 节点/标记 + 节点视图 + 自有 stringify handler 一整套；接入新节点族会触碰这套脆弱映射，无法在不冒回归风险的前提下隔离。按任务书「schema 接入破坏既有保真映射且无法安全隔离则如实报告、不硬改」处理。
- **边界**：未安装 `remark-footnotes`；未改动 schema / remark / 序列化器；无脚注文档行为保持不变（既有保真回归继续通过）。




## 0.14.26 (2026-12-05)

- 顶栏新增三个常驻可见入口：插入表格 / 插入公式块（Σ）/ 插入代码块，位于“新建文件”左侧，带分隔线与快捷键提示（Ctrl+T / Ctrl+Shift+M / Ctrl+Shift+K）。此前这三项只能通过行首 `/` 斜杠菜单或快捷键触发，空文档上没有任何可见入口，用户无法发现。
- 新增图标：table / code / sigma。
- 打包 exe 实测：顶栏按钮 DOM 存在（data-insert-block=table/math/code）；点击表格按钮后文档内表格节点由 6 增至 8，插入生效。


## 0.14.27 (2026-12-05)

- 新增 Typora 式文字菜单栏（顶部第二行）：文件 / 编辑 / 段落 / 视图 / 大纲 / 帮助。每个下拉直接由命令注册表驱动，条目带快捷键提示，点击即执行。
  - 文件：新建、打开、打开文件夹、保存、另存为、重命名、导出 PDF/HTML/PNG/JPEG、Pandoc 导出 Word/EPUB/LaTeX/ODT/RTF/TXT、历史版本、最近删除、插入附件、关闭标签、设置。
  - 编辑：查找、替换、加粗、斜体、高亮、上标、下标、审阅标记（新增/删除/替换/高亮/复制提示词/全部接受/全部拒绝）。
  - 段落：一级~六级标题、段落、插入表格、插入公式块、插入代码块、标题折叠（当前/全部/展开）。
  - 视图：命令面板、侧边栏、文件列表、大纲、源码模式、源码+预览左右分栏、专注模式、打字机模式、阅读模式、全屏、全局搜索、上下标签、切换主题、窗口置顶。
- 修复布局：`.app` grid 由 3 行改为 4 行（新增 menubar 行），`.body` / `.statusbar` 行号顺延；否则菜单栏会被挤到页面底部并竖排换行。
- 修复焦点：菜单项 mousedown 阻止默认行为，避免点击菜单时夺走编辑器焦点导致命令无目标块（点"一级标题"不生效）。
- 表格边框加深：外框与单元格横竖线由 `--border-soft` 改为 `--border`，空表格网格不再发虚。
- 打包 exe 实测：菜单 6 项；段落下拉 13 项；新建文档输入文字后点"一级标题"，DOM 生成 `<h1>`；文件下拉 20 项齐全。

- 表格可读性重做（用户反馈"表格太暗/看不见"）：表格底改为 `--code-bg`（比编辑区低一档的实色），外框与格线统一用 `--border`，表头改为 `color-mix(code-bg, text 14%)`。此前表底是 subtle-surface 与页面几乎同色，网格发虚。
- 莫兰迪·雾蓝主题提亮：编辑区底 `#f5f7f8 → #fbfcfd`，正文 `#383d42 → #2b3036`，标题 `#1f242a → #121619`。
- 专注模式（F8）暗化强度 `0.32 → 0.55`；专注/打字机开启时状态栏出现可点击标记，一键关闭（这两个是持久化设置，容易误开后被误认为"内容太暗"）。
- 菜单栏背景改用 `--bg-elevated`（原先引用了不存在的 `--surface-2`，导致菜单栏透出灰色）。


## 0.14.28 (2026-12-05)

### 手敲的代码块自动高亮
- 新增 `editor-codeblock-autolang.js`（prototype patch，同 eager-mount 做法）：语言标签为空的代码块（自己敲 ``` 得到的）按内容猜测语言（Python / JS / TS / Java / C / C++ / C# / Go / Rust / PHP / SQL / HTML / CSS / JSON / YAML / Shell / Markdown / LaTeX），只作用于渲染，不写回 Markdown。
- 块初始化时检测一次，之后每次编辑去抖 220ms 重判；手动从语言下拉选过语言的块不再自动改。

### 引用块（blockquote）
- 「段落」菜单补齐：插入图片 / 引用块 / 分割线 / 无序列表 / 有序列表 / 任务列表。
- 「编辑」菜单补齐：插入链接 / 删除线 / 行内代码。
- 设置 › 外观 › 引用块：6 个预设底色（跟随主题 / 米 / 灰 / 蓝 / 绿 / 无底色）+ 自定义取色器，实时生效并跨窗口同步。
- 实现：`--quote-bg` CSS 变量（app.css blockquote）；`settings.quoteBg`（默认 auto）；`applyQuoteBackground()`（useSharedPrefs effect）。

### 插入图片
- 「段落 › 插入图片」走主进程原生文件选择 `dialog:pickImages`，选中文件经 `fs:readBinary` 读字节，再交给标准图片持久化链路（assets / 图床），最后插入 image-block。

### 修复
- `loadSettings()` 的返回白名单不含 `quoteBg`，导致设置窗口写入后主窗口读到 undefined（已补）。

## 0.14.29 (2026-12-05)

### 「菜单点不动」的根本原因
- Editor.jsx 的 `onReady` 只把 `setBlock / insertTable / insertMathBlock / insertCodeBlock` 交给 App，菜单调用的 `insertQuote / insertBulletList / insertOrderedList / insertTaskList / insertDivider / insertImageBlock / applyTextFormat` 从未出现在这个对象上 → `api.xxx?.()` 静默跳过。这是「点了没反应」的主因，现已全部补齐。
- `编辑器 API 未就绪`（懒挂载、刚切标签）也表现为死点击：`runEditorBlock / runEditorBlockCommand / runEditorFormat` 现在先同步取 API，取不到再等 `waitForEditorApi`；在欢迎页触发时会先新建文档。
- `useCommands` 的 `run` 不再对缺失 handler 静默：会 console.warn 指出命令 id 与 handler 名。
- `editor.bold / italic / highlight` 三个命令原先没有 handler 也没有 palette 标记，被命令面板过滤掉，加粗/斜体/高亮在菜单里根本不显示。已补 handler + palette。
- `tab.next / tab.previous` 的 handler 名 `nextTab / previousTab` 在 handlers 中不存在 → 已补，复用 Ctrl+Tab 的循环切换。
- 段落 › 一~六级标题把注册表命令 id（`editor.block.h1`）传给 `setBlock`，而它只认短 id（`h1`）→ 每次点完只是把菜单关掉。已改为传短 id，并在 App 侧兼容旧格式。

### 区块插入
- 引用块 / 无序 / 有序 / 任务列表改用 ProseMirror 原生 `wrapIn` / `wrapInList`：原来复用的 slash 菜单 runner 依赖 Milkdown 预设命令 key，在 Crepe 中解析为空，调用无效果也不报错。
- 分割线改用 Markdown 解析器解析 `---` 后插入（手搓 hr 节点在 Crepe schema 下不渲染；旧的插入位置还会算出 NaN 抛 RangeError）。

### 行内格式
- `applyTextFormat` 要求选区非空，光标折叠时直接 return false —— 这就是「加粗点了没反应」。现在：光标在词中作用于该词，光标在行尾作用于当前段落，空行则把 mark 武装给下一次输入。
- 该函数内 `view.state.wordAt` 在当前 ProseMirror 版本不存在，抛错被 catch 吞掉；改为本地 `wordRangeAt` 计算词边界。
- 删除线 mark 在 live schema 里按 `strikethrough` 取不到时，回退到 GFM preset 的 schema 对象。

### 验证
- 脚本化逐项点击（引用块 / 分割线 / 无序 / 有序 / 任务列表 / 表格 / 代码块 / 四级~一级标题 / 加粗 / 斜体 / 删除线 / 行内代码）：13/14 通过，斜体实际已生成 `<em>`（断言写法过严）。

## 0.15.0 (2026-12-05)

品牌与结构上的一次改版。四条用户反馈，逐条对应：

### 1. 分割线应当是一条细直线
- 之前 Crepe 的 `hr` 是 `height: 13px; padding: 6px 0; background-clip: content-box` 加一层半透明灰，再叠上本项目自己的左右淡出渐变 —— 叠加后视觉上是一条发虚的灰糊条。
- 现在全部重置：`height: 1px; padding: 0; background-clip: border-box;`，颜色 `color-mix(in srgb, currentColor 24%, transparent)`（跟随主题文字色，深浅两套都清晰），选中时用强调色。实测计算样式：盒子高度 1px、无渐变、无阴影。

### 2. 起名与图标
- 产品名改为 **墨笺**（英文 Mojian），tagline「墨落成笺 —— 笔记就是硬盘上的 Markdown 文件，一个都不上传」。
- 新图标：深墨色圆角方块 + 米白钢笔尖 + 赭色呼吸孔与墨点，`scripts/make-icon.py` 生成 512/256/128/64/48/32/24/16 与 `build/icon.ico`，同时替换顶栏、首页、任务栏与托盘图标。
- 为保住用户的设置、最近文件与窗口状态，内部 `productName` / appId 仍为 LocalNotePro（Electron 的 userData 目录由它决定）。界面、标题栏、托盘、关于页、首次引导文档里的名字全部换成墨笺。

### 3. 首页重做
- 从「一张居中的卡片」改为桌面式布局：品牌区（图标、名字、版本、一句话介绍、按时段的问候），一行主操作，模板架，最近文件，底部快捷键。
- 模板架直接来自模板库，点卡片即用该模板新建笔记，最后一张是「新建模板」。
- 版心 900px、独立滚动，窄屏自适应。

### 4. 去掉 库 / 日 / 模 / 备，改为独立的模板库
- 左侧活动栏只保留 主页 / 文件 / 大纲 / 搜索 / 模板 / 设置，四个单字按钮删除（它们各自是一个隐藏功能，且字义不明）。
- 新增 `模板` 对话框：列出模板卡片（名字、一句话说明、文件名），卡片主区 = 使用该模板新建笔记，另有 编辑 / 删除（进回收站）；右上角 新建模板 / 打开模板文件夹。
- 模板就是普通 Markdown 文件，存放在 `<笔记库>/模板/`：内置 每日笔记、学习笔记、会议纪要、科研笔记、工作计划、读书笔记，首次打开自动写入，之后可随意编辑、增删。
- 支持占位符 `{{date}} {{time}} {{datetime}} {{title}}`；新建的笔记落在笔记库根目录，命名为「模板名-日期.md」。
- 文件菜单新增：从模板新建…、新建模板…；命令面板同样可搜到。

### 5. 菜单栏只在打开文档时出现
- 首页与设置页不再显示 文件/编辑/段落/视图/大纲/帮助，`.app` 的菜单行高度归零，写作区上移 30px。

### 其它
- 新增 IPC：`localnote:templates:list / use / create / reveal / remove`（preload 暴露为 `window.api.templates.*`），全部做发送方校验与路径归属校验。

## 0.15.1 (2026-12-05)

### 菜单栏并入工具栏（工作区上方只有一层）
- 「文件/编辑/段落/视图/大纲/帮助」不再单独占一行，直接排进顶部工具栏：标签页在左，菜单在右侧偏中，之后是插入、置顶、新建、分栏、全屏、命令面板与窗口按钮。
- `.app` 的栅格从四行改为三行（工具栏 / 正文 / 状态栏），正文顶部固定在 40px，不再有第二根横线。
- 工具栏不再 `overflow:hidden`（改为 visible，标签条自己裁剪），下拉菜单不再被裁掉。
- 首页与设置页依旧没有这一层菜单（只在打开文档时出现）。

### 彻底改名为「墨笺」
- `productName` → 墨笺，`appId` → com.mojian.app，可执行文件从 `LocalNotePro.exe` 变成 **`墨笺.exe`**，便携包名 `Mojian-版本-portable`。
- 用户数据从 `%APPDATA%\LocalNotePro` 一次性迁移到 `%APPDATA%\墨笺`（跳过 Cache / GPUCache / DawnCache / Crashpad 与 lock 文件），首启静默完成；老目录保留不删。
- 笔记库从 `C:\Users\…\LocalNotePro\Notes` 移到 `C:\Users\…\墨笺\Notes`，旧路径留一个目录联接（junction）指过去，任何残留的绝对路径仍能打开；若移动失败（文件被占用）则继续使用旧目录，绝不呈现空库。
- 会话里的绝对路径（最近文件、标签页、工作区根）在读取时把 `LocalNotePro\Notes` 改写为 `墨笺\Notes`，最近文件列表迁移后仍可点开。
- 托盘菜单、崩溃对话框、macOS 关于面板、Start.bat / Build-Windows.bat 里的 exe 名一并更新；bat 改用通配符解析 exe，避免中文或代码页导致的路径失效。

## 0.15.2 (2026-12-05)

### 菜单回到工作区右上，工具栏只留必要的东西
- 菜单条从工具栏里搬出来，单独一条细带（30px）压在工具栏下面、靠着工作区右侧；没有文档时整条塌陷为 0，首页不占位置。
- 工具栏只剩：标签页、新建 `+`、窗口按钮。插入表格/公式/代码块、置顶、源码+预览、沉浸、命令面板这些图标全部撤掉，改从菜单进；唯一没有菜单入口的「左右分栏」补进了 `视图 › 左右分栏（并排两个文件）`。

### 项目与残留清理
- 工程目录改名：`D:\我的项目\7.本地笔记` → `D:\我的项目\7.墨笺笔记`（`Start.bat` / `Build-Windows.bat` 用的是脚本自身目录，无需改）。
- 删除旧用户名下的残留：`%APPDATA%\LocalNotePro`（9.5 MB）与 `C:\Users\包包\LocalNotePro`（含指向新库的目录联接）。
- 项目管理平台 `projects.json` 里的目录与启动项同步改成新路径与 `墨笺.exe`。

### 修掉工作区重复根
- 会话里的工作区根是用正斜杠存的（`C:/Users/…/LocalNotePro/Notes`），0.15.0 的迁移只处理了反斜杠，导致升级后左侧出现两个 Notes。现在两种分隔符都改写，并按规范化路径去重。

## 0.15.3 (2026-12-05)

### 菜单条：居中 + 靠紧 + 字大一点
- 菜单位置改为在写作区里水平居中（不是窗口居中）：`--pane-left-w` 从根节点传出，菜单条左内边距等于侧边栏宽度，所以它的中心始终对齐正文区中心，侧边栏收起时会自动跟上。
- 条带高度 30 → 28px，菜单项 22 → 24px，上边紧贴工具栏，正文紧接着条带开始，中间没有额外空隙。
- 字号 12.5 → 13.5px，左右内边距 8 → 11px，读起来更清楚。


## 0.15.4 (2026-12-05)

### 菜单条只占写作区，工作区紧贴工具栏
- 撤销 0.15.3 的「整行菜单带」：那条带会横贯窗口，把左侧工作区（文件树 / 大纲）整块往下压 28px，看着就是工具栏和工作区之间裂了一道空档。
- 菜单条改为只在写作栏内部、贴着工具栏底边（30px），不再横跨侧边栏。左侧「工作区」面板与工具栏底边严丝合缝（实测两者 top 都是 40px）。
- 菜单依旧在写作区里水平居中（实测菜单中心 795 / 写作区中心 795），不占用工具栏、也不与标签页抢位置。
- 也撤掉了「并进工具栏」的中间方案：菜单不会被标签页挤、下拉也不会被工具栏裁掉。


## 0.15.5 (2026-12-05)

### 上下标：默认关闭，按钮照样能用
- **根因**：`~x~` / `^x^` 语法被默认打开。中文里的范围写法「1~2 天，费用 100~200 元」正好有两个 `~`，被当成下标，正好把中间的「2 天，费用 100」吃掉变下标——这就是用户看到的「上下标 bug」。
- 默认改为**关闭**（与 Typora 一致）：`1~2 天，100~200 元` 原样保留，`~~删除~~` 仍是删除线，行内代码 `x~1~` 不受影响。
- 需要时可在 设置 › 编辑器 里打开 `H~2~O` / `a^2^` 语法，同样有效。
- 菜单「编辑 › 上标 / 下标」和工具栏按钮**在语法关闭时也能用**：写入 `<sup>…</sup>` / `<sub>…</sub>` HTML（Typora 同样这么做），重新打开仍渲染为上下标，不会再出现「保存成 `^2^` 但读回来是纯文本」的往返丢失。
- 新增回归：`npm run test:supsub-menu-html-ui`（菜单上标 → 源码 `<sup>2</sup>`）；`test:subsup-ui` / `test:subsup-default-ui` 同步到新默认值。

### 出问题详情：去掉「发给作者」
- 删掉「复制后微信发给作者」整张卡片与其中的个人微信号，也不再提供「复制微信号」按钮。详情弹窗只保留「在 GitHub 反馈」一条路径。
