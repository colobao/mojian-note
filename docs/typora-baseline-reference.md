# Typora（Windows 桌面版 1.x）功能与界面基准参考规格书

> 用途：供另一个 Markdown 编辑器项目（Electron + Milkdown）做功能对齐与界面仿制逐项对照。
> 范围：Windows/Linux 桌面版 Typora 1.x；macOS 差异仅在必要处注明。
> 口径：只记录官方文档可证实的行为；官方未写明、需实机确认的条目标注「待实机确认」，不做推断补全。调研日期 2026-12-04，主来源 support.typora.io，镜像 support.typoraio.cn 仅在主站受限时使用。

## 0. 总览与基准结论

- 核心定位「无缝活预览（Live Preview）」：默认单栏所见即所得，非双栏源码/预览；仅当光标进入某行内元素或块时临时展开其 Markdown 源码。来源：https://support.typora.io/Quick-Start/
- 界面**无常驻格式化工具栏**；加粗、插表、链接等全部走顶部原生菜单、右键菜单、快捷键或悬浮面板。来源：https://support.typora.io/Quick-Start/ ，https://support.typora.io/Shortcut-Keys/
- 遵循 GFM，但与其他解析器可能有少量不兼容；部分扩展语法（行内数学、上下标、高亮、图表、Callout）默认关闭，需在偏好设置启用。来源：https://support.typora.io/Markdown-Reference/
- Windows/Linux **不提供版本历史**，仅有崩溃后未保存草稿恢复；`[[]]` 双链、原生标签、Windows 标签页均非原生能力（见第 10 节）。来源：https://support.typoraio.cn/Version-Control/ ，https://support.typora.io/Links/ ，https://support.typora.io/Shortcut-Keys/

## 1. 界面布局规格

### 1.1 窗口整体结构（Windows）

- 顶部原生菜单栏一级项：`File`、`Edit`、`Paragraph`、`Format`、`View`、`Themes`、`Help`。来源：https://support.typora.io/File-Management/
- 主体单栏编辑区；左侧可挂可折叠侧边栏；底部状态栏。来源：https://support.typora.io/File-Management/ ，https://support.typora.io/Outline/
- 偏好设置（`Ctrl+,`）左侧分组：`General`、`Appearance`、`Editor`、`Image`、`Markdown`、`Export`。来源：https://support.typora.io/File-Management/

### 1.2 左侧边栏（Sidebar）

- 三种互斥模式：**Outline**（当前文档标题目录）、**File Tree**（已加载文件夹树形）、**File List/Articles**（文件平铺列表）。来源：https://support.typora.io/File-Management/ ，https://support.typora.io/Outline/
- 切换入口：菜单 `View → Outline/Articles/File Tree`；Windows/Linux 状态栏按钮；快捷键 `Ctrl+Shift+L` 折叠展开，`Ctrl+Shift+1/2/3` 切模式。来源：https://support.typora.io/Outline/ ，https://support.typora.io/Shortcut-Keys/
- 大纲面板：点击条目跳转标题；滚动/编辑时当前章节标题高亮；支持关键词过滤；有扁平（Flat）与可折叠（Collapsible）两形态，偏好面板或右键菜单切换。来源：https://support.typora.io/Outline/
- 文件侧栏操作：打开、新窗口打开、新建文件/文件夹、复制、重命名、删除（回收站）、复制路径、资源管理器定位；树内拖拽移动，可与资源管理器互拖；文件/文件夹拖入编辑区即插入指向它的链接。来源：https://support.typora.io/File-Management/
- 全局搜索：面板顶部（Windows/Linux 滚到面板顶部），快捷键 `Ctrl+Shift+F`；可搜文件与 `#tags` 文本。来源：https://support.typora.io/File-Management/
- 侧边栏默认展开/收起，官方未写明，**待实机确认**。

### 1.3 编辑区（写作区）

- 正文容器 ID 为 `#write`，水平居中，左右留白；宽度上限由主题 CSS `max-width` 决定，非应用内固定设置。来源：https://support.typoraio.cn/Width-of-Writing-Area/
- 官方宽度文档只给自定义方式 `#write { max-width: 1800px; }`，未写死默认像素；第三方实测 GitHub 默认主题约 **860px**，仿制时以目标主题实际 CSS 为准，不得当官方硬规格。来源：https://support.typoraio.cn/Width-of-Writing-Area/ ，https://www.exchangetuts.com/increase-the-editor-width-or-viewable-area-in-typora-1640523725461367
- 源码模式编辑区为独立 CodeMirror 渲染，宽度由 `#typora-source .CodeMirror-lines { max-width: ... }` 单独控制。来源：https://support.typoraio.cn/Width-of-Writing-Area/
- 段落内单张图片默认居中（主题 CSS 对 `p > .md-image:only-child` / `p > img:only-child` 设 `margin:auto`）。来源：https://support.typora.io/Images/

### 1.4 底部状态栏（Windows/Linux）

- 可在 `Preferences → Appearance → Show Status Bar` 或 `View` 菜单开关。来源：https://support.typora.io/Word-Count/
- 承载：侧边栏折叠/展开与模式按钮、字数按钮、拼写检查图标。来源：https://support.typora.io/File-Management/ ，https://support.typora.io/Word-Count/ ，https://support.typora.io/Spellcheck/
- 点击字数按钮弹出详细统计浮层（见 9.4）。来源：https://support.typora.io/Word-Count/

### 1.5 默认状态对照（仿制检查点）

| 面板/部件 | 默认状态 | 依据 |
|---|---|---|
| 格式化工具栏 | 无常驻工具栏 | https://support.typora.io/Quick-Start/ |
| 左侧边栏 | 默认收起/展开 **待实机确认** | 官方未写明 |
| 状态栏 | 可开关；字数显示依赖状态栏开启 | https://support.typora.io/Word-Count/ |
| 大纲面板 | 与侧边栏一体，非独立浮层 | https://support.typora.io/Outline/ |
| 源码模式 | 默认关闭，活预览为默认模式 | https://support.typora.io/Quick-Start/ |

## 2. 编辑行为细节（活预览与三种视图模式）

### 2.1 Live Preview 确切语义

- **行内样式**：完成输入后即渲染；标记（`**`、`*`、`` ` ``）智能隐藏/显示——光标移入元素展开为源码，离开后重新渲染。
- **块级样式**：输入中或回车、焦点移到下一段落后渲染；块标记（`###`、`- [x]`）渲染后隐藏；光标进入块时展开源码。
  来源：https://support.typora.io/Quick-Start/ ，https://support.typora.io/Markdown-Reference/
- 行内展开规则原文口径：「Moving the cursor to the middle of a span element will expand that element into the Markdown source.」来源：https://support.typora.io/Markdown-Reference/
- 段落与换行：`Enter` 新建段落（Typora 单空行即可分段，标准 Markdown 通常要求两空行）；`Shift+Enter` 段内软换行（兼容其他解析器可在行尾留两空格或插 `<br />`）。来源：https://support.typora.io/Markdown-Reference/
- `Esc` 触发行内助手：行内数学预览、Emoji 自动补全等。来源：https://support.typora.io/Quick-Start/ ，https://support.typora.io/Shortcut-Keys/

### 2.2 源码模式（Source Code Mode）

- 切换快捷键 `Ctrl+/`（macOS `Cmd+/`）。来源：https://support.typora.io/Shortcut-Keys/
- 切换后整篇以纯 Markdown 源码（CodeMirror）呈现；活预览与源码为等价双视图，非并排分栏。源码区宽度 CSS 见 1.3。来源：https://support.typoraio.cn/Width-of-Writing-Area/

### 2.3 专注模式（Focus Mode）

- 快捷键 `F8`（Windows/macOS 相同）。来源：https://support.typora.io/Shortcut-Keys/
- 语义：开启后除当前光标所在行/块外的其他内容被淡化（fade out）；`View` 菜单开关。来源：https://support.typora.io/Focus-Mode-and-Typewriter-Mode/ ，https://markdowneditoronline.com/blog/typora-markdown-editor
- 淡化样式可用自定义 CSS 修改（官方「Change Styles in Focus Mode」）。来源：https://support.typora.io/

### 2.4 打字机模式（Typewriter Mode）

- 快捷键 `F9`（Windows/macOS 相同）。来源：https://support.typora.io/Shortcut-Keys/
- 语义：开启后光标所在行在窗口垂直方向保持居中固定，滚动文档时该行位置不动。来源：https://support.typora.io/Focus-Mode-and-Typewriter-Mode/ ，https://markdowneditoronline.com/blog/typora-markdown-editor
- 专注与打字机模式相互独立，可同时开启。

### 2.5 复制 / 粘贴默认行为

- 默认 `Copy` 等价 Copy as HTML，默认 `Paste` 等价 Paste from HTML；粘贴时分析剪贴板样式（如 `<h1>` 保留一级标题）。
- 显式复制 Markdown 源码：菜单 `Copy as Markdown`，`Ctrl+Shift+C`；粘贴纯文本 `Ctrl+Shift+V`；可在偏好设置改为默认复制 Markdown 源码。来源：https://support.typora.io/Quick-Start/

### 2.6 自动配对（Auto Pair）

- `Editor` 偏好两开关：`Auto pair brackets and quotes`、`Auto pair common markdown symbols`。来源：https://support.typoraio.cn/Version-Control/

## 3. Windows 默认快捷键完整表

> 来源：https://support.typora.io/Shortcut-Keys/ （Windows/Linux 列）。菜单命令可在 `Preferences → Open Advanced Settings → conf.user.json` 自定义，改完重启。来源：https://support.typora.io/Shortcut-Keys/

### 3.1 File

| 功能 | 快捷键 |
|---|---|
| New 新建 | `Ctrl+N` |
| New Window 新窗口 | `Ctrl+Shift+N` |
| New Tab 新标签页 | **不支持**（Not Supported） |
| Open 打开 | `Ctrl+O` |
| Open Quickly 快速打开（当前文件夹模糊搜索） | `Ctrl+P` |
| Reopen Closed File 重开已关闭文件 | `Ctrl+Shift+T` |
| Save 保存 | `Ctrl+S` |
| Save As / Duplicate 另存为/复制 | `Ctrl+Shift+S` |
| Preference 偏好设置 | `Ctrl+,` |
| Close 关闭 | `Ctrl+W` |

### 3.2 Edit

| 功能 | 快捷键 |
|---|---|
| New Paragraph 新建段落 | `Enter` |
| New Line 段内换行 | `Shift+Enter` |
| Cut / Copy / Paste | `Ctrl+X` / `Ctrl+C` / `Ctrl+V` |
| Copy As Markdown | `Ctrl+Shift+C` |
| Paste As Plain Text | `Ctrl+Shift+V` |
| Select All | `Ctrl+A` |
| Select Line/Sentence；表格内 Select Row | `Ctrl+L` |
| Delete Row（表格内删行） | `Ctrl+Shift+Backspace` |
| Select Style Scope；表格内 Select Cell | `Ctrl+E` |
| Select Word | `Ctrl+D` |
| Delete Word | `Ctrl+Shift+D` |
| Jump to Top 文首 | `Ctrl+Home` |
| Jump to Selection 选区 | `Ctrl+J` |
| Jump to Bottom 文末 | `Ctrl+End` |
| Find 查找 | `Ctrl+F` |
| Find Next 下一个 | `F3` / `Enter` |
| Find Previous 上一个 | `Shift+F3` / `Shift+Enter` |
| Replace 替换 | `Ctrl+H` |

### 3.3 Paragraph（块级元素）

| 功能 | 快捷键 |
|---|---|
| Heading 1～6 | `Ctrl+1`～`Ctrl+6` |
| Paragraph 回到正文 | `Ctrl+0` |
| Increase Heading Level 提升级别 | `Ctrl+=` |
| Decrease Heading Level 降低级别 | `Ctrl+-` |
| Table 插入表格 | `Ctrl+T` |
| Code Fences 代码块 | `Ctrl+Shift+K` |
| Math Block 数学块 | `Ctrl+Shift+M` |
| Quote 引用块 | `Ctrl+Shift+Q` |
| Ordered List 有序列表 | `Ctrl+Shift+[` |
| Unordered List 无序列表 | `Ctrl+Shift+]` |
| Indent 缩进 | `Ctrl+[` / `Tab` |
| Outdent 减少缩进 | `Ctrl+]` / `Shift+Tab` |

### 3.4 Format（行内格式）

| 功能 | 快捷键 |
|---|---|
| Strong 加粗 | `Ctrl+B` |
| Emphasis 斜体 | `Ctrl+I` |
| Underline 下划线 | `Ctrl+U` |
| Code 行内代码 | `` Ctrl+Shift+` `` |
| Strike 删除线 | `Alt+Shift+5` |
| Hyperlink 超链接 | `Ctrl+K` |
| Image 图片 | `Ctrl+Shift+I` |
| Clear Format 清除格式 | `Ctrl+\` |

### 3.5 View

| 功能 | 快捷键 |
|---|---|
| Toggle Sidebar 折叠/展开侧栏 | `Ctrl+Shift+L` |
| Outline 大纲模式 | `Ctrl+Shift+1` |
| Articles 文件列表模式 | `Ctrl+Shift+2` |
| File Tree 文件树模式 | `Ctrl+Shift+3` |
| Source Code Mode 源码模式 | `Ctrl+/` |
| Focus Mode 专注模式 | `F8` |
| Typewriter Mode 打字机模式 | `F9` |
| Toggle Fullscreen 全屏 | `F11` |
| Actual Size 实际大小 | `Ctrl+Shift+0` |
| Zoom In 放大 | `Ctrl+Shift+=` |
| Zoom Out 缩小 | `Ctrl+Shift+-` |
| Switch Opened Documents 切换文档 | `Ctrl+Tab` |
| Toggle DevTools 开发者工具 | `Shift+F12` |

### 3.6 其他官方快捷键

| 功能 | 快捷键 | 来源 |
|---|---|---|
| Global Search 全局搜索 | `Ctrl+Shift+F` | https://support.typora.io/File-Management/ |
| 表格内向下插空行 | `Ctrl+Enter` | https://support.typora.io/Table-Editing/ |
| 删除当前表格行（另一命令） | `Shift+Alt+Ctrl+L` | https://support.typora.io/Table-Editing/ |

## 4. 表格编辑交互

> 来源：https://support.typora.io/Table-Editing/ ，https://support.typora.io/Markdown-Reference/

- **创建**：输入表头行（如 `| First Header | Second Header |`）回车生成；或菜单 `Paragraph → Table` / `Ctrl+T`。表格必须有表头，至少 1 行 1 列。
- **悬浮工具条**：光标进入表格后表头上方出现。最左图标调整整体尺寸（列/行数），超 6 列或 10 行可点编号输入数值；对齐图标逐列设左/右/居中。对齐映射 GFM 分隔行：左 `:---`、右 `---:`、中 `:---:`；渲染时也给 `<td>` 加 `style="text-align:..."`，最终对齐可被主题/自定义 CSS 覆盖。
- **增删行列**：插行 `Ctrl+Enter`（当前行下方）；较新版本末单元格按 `Tab` 追加行；删行 `Ctrl+Shift+Backspace`（或 `Shift+Alt+Ctrl+L`）或右键菜单；增删列走单元格右键菜单。
- **拖拽移动**：点行左侧边框或列顶部边框拖拽，整行/整列重排；列宽经工具条调整。
- **单元格导航**：`Tab`/`Shift+Tab` 横向跳格；末格 `Tab` 追加行；单元格内可含链接、加粗、斜体、删除线等行内 Markdown。
- 回车在单元格内的确切分段/换行行为，官方表文档未逐项写明，**待实机确认**；可确认 `Enter` 新建段落、`Shift+Enter` 段内软换行（见 2.1）。

## 5. 图片处理

> 来源：https://support.typora.io/Images/ ，https://support.typoraio.cn/Resize-Image/

### 5.1 插入方式

- 手写 `![alt](src)`；剪贴板含图片 URL 时直接插入 `src` 位。拖拽支持单次多张本地图片及浏览器图片；菜单 `Format → Image → Insert Local Images…`，`Ctrl+Shift+I`。粘贴剪贴板图片需先在偏好设置指定存放位置（文件夹或服务器），先落盘再插引用。

### 5.2 入库（复制到目录）选项

- **默认**：插入/拖拽本地图片时 `src` 直接用原始文件路径。
- **复制到指定文件夹**：先在 `Preferences → Editor → Image Insert` 勾选 `Allow copy images to given folder`；再菜单 `Format → Image → When Insert Local Images → Copy Image File to Folder` 选目标文件夹。该配置在文档 YAML Front Matter 写入 `typora-copy-images-to: {relative path}`，也可手写；偏好 `Image` 区可配全局入库位置。
- 路径语法选项（`Editor → Image Insert`）：`Use relative path if possible`（文档已保存时写相对路径）；`Ensure ./ prefix`（强制 `./` 前缀，官方建议关闭）；`Auto escape image URL when insert`（空格等自动转义）。
- 图片根路径：YAML `typora-root-url` 为本地预览指定 URL 前缀；菜单 `Format → Image → Use Image Root Path` 自动生成。

### 5.3 缩放语法

- Markdown `![]()` **不带尺寸参数**；官方缩放方式为 HTML `<img>`：`<img src="..." width="200px" />`、`<img src="..." style="height:200px" />`、按比例缩放 retina 图 `<img src="..." style="zoom:50%" />`。`style` 中其他 CSS 属性编辑/预览时忽略，但作用于导出 HTML/PDF。编辑区可拖拽手柄调尺寸，结果写入对应宽高/样式属性（具体落盘写法以实机为准）。

### 5.4 删除 / 改名 / 移动 / 复制

- 右键 `Delete Image`：删引用**并删磁盘原文件**；仅删 Markdown 图片代码则保留原件。`Move Image to` 移动并更新引用（可同时改名）；`Copy Image to` 复制保留原件并更新引用；菜单 `Move/Copy All Images to` 批量迁移，远程图先下载再保存。

### 5.5 对齐

- 原生不支持直接设 Markdown 图片对齐；可用 `<center>![img](src)</center>` 包裹导出居中。单图段落默认居中（见 1.3），不希望居中可加自定义 CSS 覆盖。

## 6. 语法支持清单与开关状态

> 来源：https://support.typora.io/Markdown-Reference/ ，https://support.typora.io/Math/ ，https://support.typora.io/Draw-Diagrams-With-Markdown/ ，https://support.typora.io/HTML/

### 6.1 默认支持（GFM 及基础扩展）

| 语法 | 示例/说明 | 备注 |
|---|---|---|
| 标题 | `#`～`######`；`#`+内容+回车 | `Ctrl+1`～`Ctrl+6` |
| 段落/软换行 | 见 2.1 | 单空行分段 |
| 引用块 | `>`，嵌套 `>>` | |
| 无序列表 | `*` / `+` / `-` | |
| 有序列表 | `1.` | |
| 任务列表 | `- [ ]` / `- [x]`，点勾选框切换 | |
| 围栏代码块 | ` ``` `+回车，可带语言标识高亮；不支持缩进式代码块 | 高亮范围见 Code Fences 文档 |
| 表格 | GFM 表格，见第 4 节 | |
| 脚注 | `[^fn1]` + `[^fn1]: 注释`；悬停上标查看 | MultiMarkdown 风格 |
| 分隔线 | 空行 `***` 或 `---` 回车 | |
| YAML Front Matter | 顶部 `---` 回车插元数据块 | |
| 链接 | 行内/参考/自动链接/裸 URL | 见 6.7 |
| 强调/加粗 | `*em*` / `**strong**`，官方建议用 `*` | GFM 忽略词内下划线 |
| 行内代码 | `` `code` `` | |
| 删除线 | `~~text~~`（GFM） | |
| Emoji | `:smile:`，`:` 后自动补全；可直输 UTF-8 Emoji | |
| HTML 实体 | `&reg;`、`&#182;` 等可解析 | |

### 6.2 默认关闭、需在 `Preferences → Markdown` 启用的扩展

| 功能 | 语法 | 来源 |
|---|---|---|
| 行内数学 | `$f = \frac{2\pi}{T}$`，启用后重启生效 | https://support.typora.io/Math/ |
| 下标 | `H~2~O` | https://support.typora.io/Markdown-Reference/ |
| 上标 | `X^2^` | https://support.typora.io/Markdown-Reference/ |
| 高亮 | `==highlight==` | https://support.typora.io/Markdown-Reference/ |
| 图表 sequence/flow/mermaid | 对应代码块语言 | https://support.typora.io/Draw-Diagrams-With-Markdown/ |
| Callout / GitHub 提示块 | `> [!NOTE]` 类 | https://support.typora.io/Markdown-Reference/ |
| Physics 物理包 | 数学内 `\dv` 等，`Markdown → Math` 开关 | https://support.typora.io/Math/ |
| mhchem 化学式 | `$\ce{CH4 + ...}$`，内置扩展 | https://support.typora.io/Math/ |

### 6.3 数学（MathJax 口径）

- 渲染引擎为 **MathJax**（非 KaTeX）；数学块由一对 `$$` 包裹。来源：https://support.typora.io/Math/
- **数学块**：输入 `$$` 回车触发输入域；上下箭头或 `Ctrl/Cmd+Enter` 结束，或点 ✓ / 点别处。
- **行内数学** `$...$` 需先启用；默认近 Pandoc 规则：开头 `$` 后不紧跟空格/制表符，结尾 `$` 前非空格/制表符（前一字符非反斜杠），结尾 `$` 后不紧跟数字（避免 `$2` 货币误判）。兼容模式 `Use legacy inline math parsing (compatible mode)` 回退旧规则（结尾 `$` 前一字符非反斜杠即可）。
- 支持 `\def`/`\newcommand`、`\label`/`\ref` 交叉引用；公式自动编号可配（AMS 规则 / 全部编号 / 不编号）。限制：MathJax 仅支持 LaTeX 命令子集；部分导出格式不支持数学。来源：https://support.typora.io/Math/

### 6.4 图表（Diagrams）

- 前置：先在 `Preferences → Markdown` 启用 Diagrams。三类代码块：` ```sequence `（js-sequence，主题变量 `--sequence-theme: simple|hand`）；` ```flow `（flowchart.js）；` ```mermaid `（时序/流程/甘特/类图/状态/饼图/需求图/Gitgraph/C4/思维导图/时间线/象限/桑基/ZenUML/XY 图等）。
- 导出 HTML/PDF/EPUB/DOCX 图表保留；导出其他格式当前版本不支持；图表非标准 Markdown/CommonMark/GFM，官方建议必要时改用图片。Mermaid 全局选项走 CSS 变量：`--mermaid-theme`、`--mermaid-font-family`、`--mermaid-sequence-numbers`、`--mermaid-flowchart-curve`、`--mermaid--gantt-left-padding`。来源：https://support.typora.io/Draw-Diagrams-With-Markdown/

### 6.5 目录 `[TOC]`

- 输入 `[toc]` 回车生成目录块，从全文标题提取，随编辑自动更新；另可解析 Azure 风格 `[[_TOC_]]`。来源：https://support.typora.io/Markdown-Reference/ ，https://support.typoraio.cn/What%27s-New-0.9.90/
- 文档内 TOC 块与左侧 Outline 面板是两个独立功能。来源：https://support.typora.io/Outline/

### 6.6 HTML 内联支持程度与限制

- 行内 HTML（`<span>`、`<sup>`、`<kbd>`、`<ruby>` 等）输入闭合标签即渲染；块级 HTML（如 `<details>`）为独立块，可在输出/源码间切换，光标移入、点非交互区或 `Ctrl/Cmd+点击` 进入编辑。
- **安全限制**：禁用任何脚本（`<script>`、`onload` 等事件属性）；`class`/`id`/`data-*`/未知属性渲染时不生效（导出/打印保留源码）；`<iframe>` 脚本 sandbox 隔离，不可访问写作内容与本地文件；`<style>`、`<meta>` 不生效（导出保留）；自定义标签（如 `<my-custom-component>`）被忽略。
- HTML 注释 `<!-- -->` 导出/打印不可见；HTML 块内不再解析 Markdown，块内不允许空行（否则拆成两块）。
- `<video>`、`<audio>` 支持嵌入，路径规则同图片；PDF 嵌入已不再支持。
- 并非所有 HTML 标签/样式都能导出：PDF/HTML/EPUB 等 HTML 兼容格式保留，Word/LaTeX 等可能退化为纯文本。来源：https://support.typora.io/HTML/

### 6.7 链接与内部跳转

- 标准语法 `[文字](地址)`、参考式 `[文字][ref]`、自动链接 `<https://...>`、裸 URL 自动识别。文档内锚点 `[文字](#标题-锚点)`，重复标题用 `-1`/`-2` 后缀；也可用 `<a id="anchor"></a>`。本地文件 `[Readme](readme.md)`（扩展名可省）、相对/绝对/`file://` 路径，可带锚点 `[Readme](readme.md#header-1)`；目标不存在时点按引导创建。`Ctrl+点击`（Windows/Linux）跳转标题、在 Typora 打开或调关联应用。来源：https://support.typora.io/Links/

## 7. 导出能力

> 来源：https://support.typora.io/Export/

### 7.1 原生导出（不依赖 Pandoc）

- **PDF**：由 HTML 输出渲染。可配纸张（A4/A5/自定义）、页边距、主题、标题间分页、页眉页脚（变量 `${title}`、`${author}`、`${pageNo}`、`${pageCount}` 等）、PDF 元数据（title/author/creator/subject/keywords/tags）、附加 HTML（可含脚本）。Windows/Linux 的 PDF 与打印**仅支持浅色主题**；小改动用自定义 CSS `@media print`。手动分页插 `<div style="page-break-after:always"></div>`。
- **HTML**：可配是否含大纲、追加 `<head>`/`<body>` 内容、导出主题、YAML 变量替换。
- **HTML (without styles)**：纯净无样式 HTML，便于自行套样式，同样支持追加 head/body。
- **Image 图片导出**：面向社媒长图，默认宽 640px、字号 24px（可改）；质量 Auto/Medium/High/Best；长文可能导出失败。

### 7.2 依赖 Pandoc 的导出

- 除 PDF、HTML、HTML(without styles)、Image 外均经 **Pandoc** 转换；需先装 Pandoc 并在导出设置配路径，装后重启。内置目标：Word `.docx`、OpenOffice `.odt`、RTF、Epub、LaTeX、Media Wiki、reStructuredText、Textile、OPML、RevealJS、其他 Markdown 规范、其他 Pandoc 目标。
- **PDF (LaTeX/Pandoc)**：默认不在菜单，需在偏好导出项手动添加；引擎 pdflatex/lualatex/xelatex/latexmk/tectonic/wkhtmltopdf/weasyprint/prince/context/pdfroff（自行安装并入 PATH 或指定全路径）。
- 可加基于自定义命令行的导出项（支持 `${outputPath}` 等变量，在当前文档目录执行）。内置四项（PDF/HTML/HTML without Styles/Image）不可重排、改名、删除；其余可重排/改名/删除/新增。
- 导出位置可选 auto/当前文档同目录/自定义；支持「用上一次设置再次导出」「用上一次设置覆盖导出」。原生格式需开启「Read and overwrite export settings from YAML front matters」后才允许文档 YAML 覆盖全局导出设置。Pandoc 同时用于导入非 Markdown 文件（`.docx`、`.rtf` 等）。

## 8. 主题机制

> 来源：https://support.typora.io/About-Themes/ ，https://support.typoraio.cn/Add-Custom-CSS/

### 8.1 内置主题

- 官方文档：**6 个内置主题**，`Themes` 菜单选择。随版本不同，常见打包为 **GitHub、Whitey、Night、Pixyll、Gothic、Newsprint**（第三方实测清单，版本间可能有差异；默认 GitHub）。来源：https://support.typora.io/About-Themes/ ，https://blog.csdn.net/YangCheney/article/details/169458887
- 可分别为浅/深色模式设主题；主题 CSS 可用 `prefers-color-scheme` 写响应式。

### 8.2 主题目录与文件规则

- 打开：`Preferences → Appearance → Open Theme Folder`。Windows 典型路径 `C:/Users/{用户名}/AppData/Roaming/Typora/themes/`（macOS `~/Library/Application Support/abnerworks.Typora/themes/`）。
- 每主题对应目录下一个 `.css`（外加字体/图片资源）。命名只用小写字母与 `-`，空格转 `-`；菜单标题由文件名转换（`my-first-typora-theme.css` → "My First Typora Theme"）。安装：拷 `.css` 及资源到目录 → 重启 → `Themes` 菜单选择。

### 8.3 自定义 CSS 加载顺序

1. Typora 基础样式；2. 当前主题 CSS；3. 主题目录 `base.user.css`（所有主题生效）；4. 主题目录 `{current-theme}.user.css`（仅当前主题）。
- 全局改样式编辑 `base.user.css`；只改某主题建 `{theme}.user.css`（GitHub → `github.user.css`）。文件名大小写敏感，`{current-theme}` 须与主题 CSS 文件名部分一致。不建议直接改内置主题 CSS（更新可能覆盖丢修改）。调试：Windows/Linux `View → Toggle DevTools`（`Shift+F12`）。

## 9. 其他行为

### 9.1 自动保存（Windows/Linux）

- 偏好 `Editor / Save & Recover` 勾选 `Auto save` 启用；默认间隔 **5 分钟**；`conf.user.json` 可改 `"autoSaveTimer": 5`（分钟，浮点）。来源：https://support.typora.io/Auto-Save/

### 9.2 版本恢复（文件恢复面板）

- **Windows/Linux：Typora 本身不提供版本控制/历史回溯**；仅异常退出、崩溃或未保存关闭后，经偏好面板 `Recover Unsaved Drafts` 找回自动保存草稿。备份文件名 `{date}-{filename}.md`；Untitled 文档的 `{filename}` 自动取首个标题或首句，找到后自行复制取出。macOS 走系统原生版本控制 `File → Revert To → Browse All Versions`，未命名草稿在 `~/Library/Autosave Information`。来源：https://support.typoraio.cn/Version-Control/ ，https://support.typora.io/Auto-Save/

### 9.3 拼写检查

- Windows/Linux：菜单 `Edit → Spell Check…` 或状态栏图标；面板 `Global Setting…`/偏好切换语言或关闭。Windows ≥8 默认系统拼写检查器，也可选仅为 Typora 装 hunspell 词典；词典可手动放 `{typora-user-folder}\dictionaries`。支持学习/取消学习单词（右键 `learn/unlearn spelling`）。**不支持中文/日文拼写检查**，选这些语言时用 `en-US` 检查 ASCII 词。来源：https://support.typora.io/Spellcheck/

### 9.4 字数统计口径

- 显示：Windows/Linux 状态栏，点击弹详细面板。统计项：词数、字符数、行数、预计阅读时间；阅读速度（词/分钟）在 `Appearance` 偏好调整。口径：词数不计格式化标记（如列表符 `-`），字符数计入；中文一个汉字计一词；选中文本时按钮显示选区词数/字符数。来源：https://support.typora.io/Word-Count/

### 9.5 多窗口 / 多文档行为

- 新窗口 `Ctrl+Shift+N`；切换已打开文档 `Ctrl+Tab`。**Windows/Linux 不支持新标签页**（快捷键表标注 Not Supported）。启动行为在 `Preferences → General → On Launch` 配置是否恢复上次关闭的文件与文件夹。来源：https://support.typora.io/Shortcut-Keys/ ，https://support.typora.io/File-Management/

### 9.6 文件侧栏补充

- 打开任一文件其父文件夹自动加载；树/列表监听文件夹变化自动刷新。排序：名称自然序/字母序/修改时间/创建时间，可升降序，可切「按文件夹分组」。最近文件/文件夹可置顶（Pin），从 `File → Open Recent`、快速打开面板、侧栏动作面板访问，可清空最近与置顶。`Ctrl+P` 当前文件夹模糊搜索打开。来源：https://support.typora.io/File-Management/

## 10. 「Typora 本身也没有」清单（防止过度补功能）

> 以下在 Obsidian/Logseq 等常见，但 Typora 原生不提供；仿制对齐时不应默认补上。

1. **双向链接 `[[]]`（Wikilink）**：原生不支持；文档内跳转用 `[文字](#标题-锚点)`，跨文件用 `[文字](./file.md#anchor)`；`[[...]]` 需第三方插件/外部工具。来源：https://support.typora.io/Links/
2. **原生标签体系**：不把 `#tags` 解析为标签实体，仅普通文本，可被全局搜索检索。来源：https://support.typora.io/File-Management/
3. **Windows 标签页多文档**：无 New Tab；文档切换走 `Ctrl+Tab` 或多窗口。来源：https://support.typora.io/Shortcut-Keys/
4. **版本历史/回溯（Windows/Linux）**：无内建版本控制，只有崩溃后未保存草稿恢复；macOS 依赖系统 Revert To。来源：https://support.typoraio.cn/Version-Control/
5. **插件市场/扩展编程接口**：可扩展面集中在主题 CSS、自定义导出命令、Pandoc 参数、高级配置文件，无面向用户的运行时插件体系（VLOOK 等为主题/导出增强包）。来源：https://support.typora.io/About-Themes/ ，https://support.typora.io/Export/
6. **脚本执行能力**：编辑/预览禁用 `<script>`、事件属性；iframe 脚本 sandbox；无用户脚本钩子。来源：https://support.typora.io/HTML/
7. **图表导出到纯文本格式**：图表仅在 HTML/PDF/EPUB/DOCX 等渲染类导出保留；导出 Markdown/RST/Textile 等不支持。来源：https://support.typora.io/Draw-Diagrams-With-Markdown/
8. **图片 Markdown 语法内尺寸参数**：`![]()` 不带宽高；缩放只能用 `<img>` 属性/样式。来源：https://support.typoraio.cn/Resize-Image/
9. **中文/日文拼写检查**：拼写检查仅覆盖 ASCII 英文等，CJK 不走校验。来源：https://support.typora.io/Spellcheck/
10. **内置云同步/多人协作**：纯本地文件编辑器；云同步、图床上传为可选外部配置，不内建协作。来源：https://support.typora.io/Images/

## 11. 待实机确认项汇总

- 侧边栏首次启动默认展开还是收起（1.2）。
- 默认主题编辑区确切 `max-width` 像素值（第三方实测约 860px，1.3）。
- 表格单元格内回车的确切分段/换行行为（4）。
- 图片拖拽手柄调尺寸后源码宽高属性的具体落盘写法（5.3）。
- 各 Markdown 扩展开关（上下标、高亮、图表、Callout 等）全新安装后的默认勾选状态（6.2）；文档仅说明「需先启用」，未逐一标注出厂默认值。

## 附录：主要参考来源

- Shortcut Keys：https://support.typora.io/Shortcut-Keys/
- Quick Start：https://support.typora.io/Quick-Start/
- Markdown Reference：https://support.typora.io/Markdown-Reference/
- Focus Mode and Typewriter Mode：https://support.typora.io/Focus-Mode-and-Typewriter-Mode/
- Table Editing：https://support.typora.io/Table-Editing/
- Images in Typora：https://support.typora.io/Images/
- Resize Images：https://support.typoraio.cn/Resize-Image/
- Math：https://support.typora.io/Math/
- Diagrams：https://support.typora.io/Draw-Diagrams-With-Markdown/
- HTML Support：https://support.typora.io/HTML/
- Outline：https://support.typora.io/Outline/
- File Management：https://support.typora.io/File-Management/
- Links：https://support.typora.io/Links/
- Export：https://support.typora.io/Export/
- About Themes：https://support.typora.io/About-Themes/
- Add Custom CSS：https://support.typoraio.cn/Add-Custom-CSS/
- Width of Writing Area：https://support.typoraio.cn/Width-of-Writing-Area/
- Word Count：https://support.typora.io/Word-Count/
- Auto Save：https://support.typora.io/Auto-Save/
- Version Control and Recovery：https://support.typoraio.cn/Version-Control/
- Spellcheck：https://support.typora.io/Spellcheck/
