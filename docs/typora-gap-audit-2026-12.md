# LocalNote Pro（HorseMD 0.14.8 衍生版）Typora 功能对标只读审计报告

- 审计日期：2026-12-04
- 项目目录：`D:\我的项目\7.本地笔记`
- 技术栈：Electron 34 + electron-vite + React + Milkdown（Crepe / ProseMirror / CodeMirror）
- 审计性质：**只读审计**。未修改任何源码、配置、构建产物；测试用临时笔记与临时 profile 均落在系统临时目录（`%TEMP%\localnote-probe-*`），未写入用户笔记库。
- 判定纪律：标「已具备」的条目均在源码中定位到具体文件与函数/组件；docs 声称有但代码找不到的，标「部分具备/存疑」。

## 0. 验证记录与方法

### 0.1 已读设计文档
- `AGENTS.md`、`CLAUDE.md`
- `docs/architecture.md`（四层结构、编辑内核、保真映射、侧栏/大纲/搜索/历史）
- `docs/editor-feature-inventory.md`（功能清单与测试脚本映射）
- `docs/document-export-architecture.md`（PDF/HTML/Pandoc 导出链路）
- `docs/codeblock-fence-investigation.md`（代码块围栏历史遗留问题）

### 0.2 实机 CDP 验证（针对用户反馈的三项）
对已构建产物 `dist\win-unpacked\LocalNotePro.exe` 用现成 CDP 助手（`scripts/lib/electron-test-app.mjs`、`scripts/lib/cdp.mjs`、`scripts/lib/human-input.mjs`）启动临时实例，打开探针文档（含表格、行内 `$…$`、块级 `$$…$$`、` ```python ` 代码块）：

- 打包产物资源核查：`app.asar` 内含 `katex-*.js`、`KaTeX_*.woff2/ttf`、`mermaid.core`、`flowDiagram` 等 chunk；`out/renderer/assets/index-*.css` 含约 800 条 `.katex` 规则。**未发现 KaTeX/Mermaid 资源未打包或 CSP 拦截的证据**。
- 探针结果（CDP DOM 探针 + 截图 `%TEMP%\localnote-probe-xiBgLP\probe.png`）：
  - 表格：1 个表格、9 个单元格，居中对齐列保留；
  - 公式：`.katex-display` 1 个、行内 `.katex` 2 个、`.katex-error` 0 条；
  - 代码块：2 个 CodeMirror 编辑器（Python 块 + LaTeX 块），折叠按钮、复制按钮、预览按钮均在；
  - 控制台异常：0 条。
- 斜杠菜单实测条目：正文 / H1–H6 / 引用 / 分隔线 / 无序列表 / 有序列表 / 任务列表 / 图片 / 代码 / 表格 / ∑公式。
- 手打围栏实测：空文档逐字敲 ` ``` ` + 空格，**未生成第二个代码块**，反引号退化为字面/被转义为四反引号（与 `docs/codeblock-fence-investigation.md` 第 48 行记录的待确认项一致）。

### 0.3 仅源码层判定的条目
脚注、编辑器内 `[TOC]`、专注模式、打字机模式、双向链接/反链、跨文件替换、图片导出等未做 UI 实机验证，结论基于源码检索与依赖清单，已在对应行注明。

---

## 1. 18 维度对标明细

> 状态口径：**已具备** = 源码实现且有入口/链路；**部分具备** = 核心能力存在但入口、默认开关、覆盖度或依赖有缺口；**缺失** = 源码与依赖均无实现。

### 1.1 所见即所得无缝实时预览（非分屏）

| 功能项 | Typora 期望行为 | 状态 | 证据（源码路径 + 关键函数/组件） | 补齐建议与预估影响面 |
| --- | --- | --- | --- | --- |
| 无缝 WYSIWYG 单视图 | 直接在排版后的富文本上写作，无左右分屏、无源码/预览双栏 | 已具备 | 编辑器挂载于 `src/renderer/src/components/Editor.jsx`；内核装配 `src/renderer/src/components/editor-crepe-setup.js`（`createCrepeEditor` / `mountCrepeEditor`）；默认富文本视图，源码态由 `src/renderer/src/hooks/useSourceModeSwitch.js` 持有 | 无需补齐。注意：项目另存在可选的源码/富文本分屏（`EditorArea.jsx` 的 `sourceRichSplitMode`、`useSplitSourceRichSync.js`、`useSplitScrollSync.js`），默认关闭，不影响无缝预览判定 |

### 1.2 源码模式切换

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 富文本 ⇄ 源码一键切换 | 同一标签页内切换，光标/阅读位置锚定 | 已具备 | `src/renderer/src/hooks/useSourceModeSwitch.js`（`captureRichCaret/restoreRichCaret`、`captureSourceCaret/restoreSourceCaret`、`captureRichViewport/restoreRichViewport`）；命令 `view.toggleSource`（`lib/commands/command-definitions.js`）；状态栏切换按钮 `components/StatusBar.jsx`；快捷键 `Mod+/`；菜单「视图 → Toggle Source Mode」（`src/main/index.js:1568`） | 无需补齐。源码/富文本往返保真由 `source-text-fidelity.js`、`lib/remark-text-handler.js` 守护，改动切换逻辑需回归 `test:source-*` 系列 |

### 1.3 行内/块级 Markdown 语法元素

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 标题 H1–H6 | 富文本直接成标题，可升降级 | 已具备 | Crepe 默认标题节点；标题选择器注入 `components/editor-toolbar.js`（`injectHeadingButton`，H1–H6/¶）；斜杠菜单 `editor-slash-menu.js` | 无需补齐 |
| 无序列表 / 有序列表 | `-`、`1.` 输入规则成列表 | 已具备 | `remark-gfm` 依赖（`package.json`）；Crepe 列表节点；斜杠菜单「无序列表 / 有序列表」 | 无需补齐 |
| 任务列表 `- [ ]` | 复选框可勾选，往返保真 | 已具备 | `components/editor-task-list.js`（`createTaskListInputPlugin`）；装配于 `editor-crepe-setup.js:314`；序列化 `taskListItemStringifyHandler`（`lib/remark-text-handler.js`） | 无需补齐 |
| 引用块 `>` | 成引用块样式 | 已具备 | `remark-gfm` blockquote；斜杠菜单「引用」；Crepe 引用节点 | 无需补齐 |
| 代码块 ` ``` ` | 围栏创建、语法高亮、语言选择、折叠、复制 | 已具备（入口与手打围栏有缺口，详见 §2 专项结论） | `Feature.CodeMirror` 开启（`editor-crepe-setup.js:168`）；语言选择 `codeBlockConfig.languages`（`editor-crepe-setup.js:247-274`）；折叠 `components/editor-codeblock-fold.js`（`mountCodeBlockFold`、`.hm-code-fold-button`）；复制为 Crepe CodeMirror 工具栏按钮（`copyText` 注入 `editor-crepe-setup.js:186`）；CDP 实测高亮/行号/语言下拉正常 | 入口补齐见 §4 Top 1；手打围栏输入规则缺口见 `editor-literal-backticks.js`、`editor-inline-code-atoms.js`，改动需回归 `test:middle-codeblock-source-ui`、`test:tail-fence-ui` |
| 表格 | Markdown 表格成可视化表格 | 已具备（编辑能力见 §1.4） | `Feature.Table`（`editor-crepe-setup.js:169`）；表格插入/删除 `components/editor-table-insert.js`；行边界按钮 `editor-table-insert-buttons.js`；列宽拖拽 `hooks/useColDrag.js`、`editor-table-cell-drag.js`；表头/对齐 `editor-table-header-cells.js` | 见 §1.4 |
| 脚注 `[^1]` | 脚注引用与脚注列表双向跳转 | **缺失** | 依赖清单无 `remark-footnotes`（`package.json` 仅 `remark-gfm/remark-frontmatter/remark-parse/remark-cjk-friendly`）；`editor-crepe-setup.js` schema/stringify 无 footnote 节点；全仓检索无 `[^` 解析、无脚注视图组件 | 建议：引入 `remark-footnotes`，在 `editor-crepe-setup.js` 注册节点与序列化，补脚注引用/列表视图；影响面为 Markdown 往返保真层（`source-text-fidelity.js`、`lib/remark-text-handler.js`），中高风险，需补往返回归测试 |
| 上标 `x^2^` / 下标 `H~2~O` | 上下标语法解析与渲染 | 部分具备 | 代码层 `components/editor-subsup.js`（`createSubSupFeatures`、`subscriptStringifyHandler`、`superscriptStringifyHandler`）；装配 `editor-crepe-setup.js:62,353-354`；但开关 `settings.markdownSubscript` / `markdownSuperscript` **默认 false**（`settings.js:213-217`），且斜杠菜单/工具栏无上下标插入入口 | 建议：在设置中提供显眼开关，并在选区工具栏/斜杠菜单补上下标命令；影响面 `settings.js`、`settings/EditorSettings.jsx`、`editor-subsup.js`、`command-definitions.js`，低风险 |
| 高亮 `==xx==` | 高亮标记渲染与往返 | 已具备 | `components/editor-highlight.js`（`highlightFeatures`、`highlightStringifyHandler`、`highlightUnsafe`）；装配 `editor-crepe-setup.js:59,351,455`；颜色选择器 `editor-toolbar.js`（`injectHighlightButton`） | 无需补齐 |
| 数学公式 KaTeX（`$…$` / `$$…$$`） | 行内与块级公式 KaTeX 渲染 | 已具备 | `Feature.Latex`（`editor-crepe-setup.js:172`）；块级提升 `components/editor-math.js`（`createMathBlockPromotionPlugin`、`normalizeDisplayMath`）；位置修正 `lib/remark-math-block-position.js`；KaTeX 懒加载 `lib/katex-lazy.js`；CDP 实测 0 条 `katex-error`；`\( \)` / `\[ \]` 分隔符由 `settings.markdownLatexDelimiters` 控制，**默认 false**（`settings.js:218-220`） | 建议：补公式块插入入口；评估是否默认开启 `\( \)` 分隔符或在设置中显眼暴露；影响面 `settings.js`、`editor-math.js`、`katex-lazy.js`，低风险 |
| Mermaid 流程图 / 时序图 | `flowchart`、`sequenceDiagram` 等渲染预览 | 已具备 | `components/editor-mermaid.js`；类型关键字识别 `editor-mermaid.js:471`（`flowchart/graph`、`sequenceDiagram`、`classDiagram`、`stateDiagram`、`erDiagram`、`gantt`、`pie`、`journey`、`gitGraph`、`mindmap`、`timeline` 等）；依赖 `mermaid@^11.15.0`（`package.json`）；预览渲染在 `editor-mermaid.js`（`previewHtml`） | 无需补齐 |
| 编辑器内 `[TOC]` 目录块 | 文档内插入自动目录块，随大纲更新 | **缺失** | 编辑器侧无 TOC 节点/视图；`[TOC]` 仅作为 **PDF/HTML 导出选项**存在：`shared/pdf-options.js`（`tocDepth/tocTitle/tocPageBreak`）、`shared/html-options.js`（`tocDepth/tocTitle`）；渲染侧 `Outline.jsx` 大纲数据未被复用为可插入目录块 | 建议：新增 TOC 节点/视图，复用 `hooks/useOutline.js` 的标题数据；影响面 `editor-crepe-setup.js`、新增 `editor-toc.js`、序列化保真层，中风险 |
| HTML 内联 | 行内 HTML 标签与 HTML 块渲染 | 已具备 | `components/editor-html.js`（`renderHtmlNodeView`、`remarkMergeInlineHtml`）；行内 HTML 片段 `editor-html-span.js`（`htmlSpanFeatures`、`htmlSpanStringifyHandler`）；标签输入插件 `editor-html-input.js`（`createHtmlTagInputPlugin`）；token 编辑 `editor-html-token-editing.js`；装配 `editor-crepe-setup.js:229,280,308,313,402` | 无需补齐 |

### 1.4 表格可视化编辑（增删行列、对齐、拖拽行列）

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 插入 / 删除行、列 | 表格工具条或右键增删行列 | 部分具备 | 插入行/列 `editor-table-insert.js`（`insertRowAt`、`insertColumnAt`）；删除行/列同文件；行边界「+」按钮 `editor-table-insert-buttons.js`；右键菜单 `Editor.jsx:2534-2565`（插入行/列、删除行/列）；CDP 实测表格渲染正常 | 删除行列命令已在源码，建议在表格工具条上补可见按钮，降低发现成本 |
| 列宽拖拽 | 拖拽列边框调整宽度 | 已具备 | `hooks/useColDrag.js`；`components/editor-table-cell-drag.js` | 无需补齐 |
| 单元格对齐（左/中/右） | 菜单设置列对齐 | 部分具备 | 对齐属性与序列化存在：`editor-table-header-cells.js`、`editor-crepe-setup.js` 表格 stringify；但右键菜单（`Editor.jsx:2534-2565`）**无对齐子菜单**，无 UI 入口设置对齐 | 建议：在表格右键菜单/工具条补对齐子菜单，复用既有 `alignment` 属性通道；影响面 `editor-table-action-menu.js`、`Editor.jsx` 表菜单，中低风险 |
| 行/列拖拽排序 | 拖拽整行/整列换位 | **缺失** | 源码仅有列宽拖拽（`useColDrag.js`），无行/列重排拖拽逻辑；`editor-table-cell-drag.js` 为单元格文本拖拽 | 建议：基于 ProseMirror tables 插件补行/列移动命令与拖拽手柄；影响面 `editor-table-*.js`、`editor-crepe-setup.js` 表格插件，中风险 |

### 1.5 图片处理（粘贴入库、相对路径、缩放、拖拽）

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 粘贴图片入库 | 剪贴板图片落盘到图片目录并引用 | 已具备 | `components/editor-pasted-images.js`（`markClipboardSource`）；`editor-image-persistence.js`；主进程 `src/main/pasted-images.js`、`image-folder.js`；粘贴路径 `editor-dom-content.js`；命名 `editor-images.js`（`uniqueImageName`，时间戳防重名） | 无需补齐 |
| 相对路径引用 | 文档内保存相对路径，按文档目录解析 | 已具备 | `editor-images.js`（`isRelativePath`、`resolveToFileUrl`、`dirOf`）；文档模型保留原始相对 src，显示时解析为 file:// URL | 无需补齐 |
| 缩放 | 拖拽手柄缩放，尺寸持久化到 Markdown | 已具备 | `components/editor-image-markdown.js`（`imageBlockMarkdownSchema`，`ratio` 属性，`alt` 写回比例 `ratio.toFixed(2)`，兼容旧版数字比例解析）；缩放手柄为 Crepe image-block 组件（`.image-resize-handle`，`editor-dom-content.js:249`、`editor-image-menu.js`） | 无需补齐；注意比例以 alt 字段承载，与标准 Markdown alt 语义有耦合，改动时勿破坏旧文档回读 |
| 拖拽图片入文档 | 从文件管理器拖入图片插入 | 已具备 | `editor-dom-content.js:194-205`（`dataTransfer.files` 过滤 `image/*`，`insertUploadedImage(file, false)`）；音视频拖拽 `:208-214`；图片灯箱缩放 `editor-lightbox.js`（`useEditorLightboxControls`） | 无需补齐 |

### 1.6 链接与双向链接

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 标准 Markdown 链接 | 外部链接、本地 `.md` 链接可点击跳转 | 部分具备 | 本地笔记链接解析/跳转 `components/editor-local-links.js`；链接卡片预览 `editor-link-card.js`；安全协议白名单 `src/main/security.js`（仅 `https:/http:/mailto:` 外链放行） | 标准链接链路可用 |
| 双向链接 / `[[wikilink]]` / 反链面板 | `[[笔记名]]` 互链，面板列出指向当前笔记的反向链接 | **缺失** | 全仓检索无 `[[` wikilink 解析、无 `wikiLink/backlink/反向链接` 实现；`LOCALNOTE-README.md` 自述「完整双向链接、标签索引未实现」；侧栏三模式（文件树/大纲/搜索）无反链视图 | 建议：先在 `editor-local-links.js` 扩展 `[[ ]]` 解析与补全，再建反链索引（可复用 `main/globalsearch-core.js` 的全文扫描）与侧栏面板；影响面 `Sidebar.jsx`、`useSidebarTree.js`、新增索引层，中风险 |

### 1.7 大纲面板

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 大纲导航 | 标题树、滚动跟随、点击跳转、折叠、拖拽重排 | 已具备 | `components/Outline.jsx`；`hooks/useOutline.js`（scrollspy 高亮、折叠、拖拽重排）；侧栏模式 `App.jsx:1589`（`sidebarMode === 'outline'`） | 无需补齐 |

### 1.8 文件树侧栏

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 文件/文件夹树 | 多根目录、新建/重命名/删除/拖拽、文件变更刷新 | 已具备 | `components/Sidebar.jsx`；`hooks/useSidebarTree.js`；多根工作区挂载点；文件监听 `src/main/watchers.js`、`workspace-watcher.js`、`workspace-watcher-worker.js`；重命名/移动跟随打开标签（`Sidebar.jsx:35`） | 无需补齐 |

### 1.9 全局搜索与替换（跨文件）

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 跨文件全文搜索 | 多关键词 AND 匹配，按文件分组，点击跳转 | 部分具备 | 主进程扫描 `src/main/globalsearch-core.js`、`globalsearch.js`；渲染层 `hooks/useGlobalSearch.js`；面板 `components/GlobalSearchPanel.jsx`（输入、分组、片段高亮、跳转）；命令 `view.globalSearch` | 搜索链路完整 |
| 跨文件替换 | 批量替换多个文件中的匹配项 | **缺失** | `GlobalSearchPanel.jsx` 仅有搜索输入框，无替换字段；`useGlobalSearch.js` 无写回路径；仅当前文档内查找替换存在：`hooks/useFindReplace.js`、`components/shell/FindBar.jsx`（命令 `editor.find`） | 建议：在 `globalsearch-core.js` 增加按文件写回（复用 `atomic-write.js` 原子写），面板补替换输入与逐项/全量确认；高风险（批量改文件），需 dry-run 预览、备份与冲突保护 |

### 1.10 字数统计状态栏

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 字数 / 字符数 / 阅读时长 | 状态栏实时统计 | 已具备 | `components/StatusBar.jsx` 内联统计函数 `stats()`（words、chars、charsNoSpace、readMin）与 `StatsControl` 弹层 | 无需补齐。Typora 另有行号/列号显示，本应用状态栏未提供（见 §3） |

### 1.11 专注模式（focus）

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 段落隔离专注 | 仅当前段落/段落组清晰，其余段落变暗，滚动跟随 | **缺失（部分具备：仅有沉浸式全屏）** | `hooks/useImmersiveMode.js` 为隐藏侧栏/工具栏的全屏沉浸模式（命令 `view.immersive`、顶栏按钮 `Topbar.jsx:129-138`）；全仓检索无 focus 段落隔离、无其他段落变暗（`dimmed/isolate/current-paragraph` 无匹配）；`hooks/useReadingMode.js` 是只读锁，非专注模式 | 建议：新增 ProseMirror 插件，按光标所在段落给其余段落加变暗 class，挂到 `editor-crepe-setup.js` 的 `prosePluginsCtx`；补命令注册与设置开关；影响面视图层，中风险，需与滚动跟随（`scrollAnchor.js`）兼容 |

### 1.12 打字机模式（typewriter）

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 当前行居中锁定 | 输入行始终保持在视口中部 | **缺失** | 全仓检索 `typewriter/caret-center/stickyCaret/line-center` 0 匹配；无当前行视口居中锁定逻辑 | 建议：在编辑器视图层加滚动锚定插件（光标行滚动到视口中部），命令 + 设置开关；影响面 `editor-crepe-setup.js`、`scrollAnchor.js`，中风险 |

### 1.13 主题与自定义 CSS

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 内置主题切换 | 多套明暗主题可切换 | 已具备 | `src/renderer/src/themes.js`（6 套内置主题）；命令 `view.cycleTheme`；菜单「视图 → Toggle Theme」（`index.js:1570`） | 无需补齐 |
| 自定义主题 / 用户 CSS | 加载 Typora 兼容 `.css` 主题目录；用户 CSS 片段注入 | 已具备 | `src/renderer/src/customThemes.js`（从主题目录加载自定义 `.css`，迁移自 Typora 主题目录）；`components/settings/UserCssSnippets.jsx`（用户 CSS 片段）；主进程 `src/main/theme-css.js` 注入；自定义主题可覆盖 `#write` 样式（`app.css:3051-3053`） | 无需补齐 |

### 1.14 导出 PDF / HTML / Word / EPUB / 图片

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 导出 PDF | 排版后打印为 PDF，含目录/密度预设 | 已具备 | `src/main/pdf-export.js`、`pdf-document.js`、`pdf-images.js`、`pdf-print-styles.js`；密度预设 `settings.lastPdfDensityPreset`；选项 `shared/pdf-options.js` | 无需补齐 |
| 导出 HTML | 独立 HTML 文档，可带目录 | 已具备 | `src/main/html-export.js`、`html-document.js`；选项 `shared/html-options.js` | 无需补齐 |
| 导出 Word（.docx）/ EPUB | 原生或可靠转换 | 部分具备 | 走外部 Pandoc：`src/main/pandoc-export.js`、`pandoc-core.js`（`PANDOC_FORMATS`：docx/epub/latex/odt/rtf/mediawiki/txt）；**Pandoc 未捆绑**——`package.json` `build.extraResources` 仅打包图标/LICENSE/README；本机无 Pandoc 时导出失败并弹缺失提示（`PandocExportStatus-*.js`） | 建议：二选一——打包层捆绑各平台 Pandoc 二进制（增大安装包、需处理平台差异），或在导出前做环境检测与安装指引；影响面 `pandoc-core.js`、`pandoc-export.js`、electron-builder 配置，中风险 |
| 导出图片（PNG/JPG） | 把文档/选区导出为图片 | **缺失** | 全仓检索无 `exportPng/exportImage/exportJpg`；无文档截图导出命令；`command-definitions.js` 与菜单（`index.js:1502-1532`）无图片导出项 | 建议：基于 Chromium `Page.captureScreenshot` 或 HTML 节点截图实现整页/选区图片导出；影响面新增主进程导出通道 + 菜单/命令入口，低风险 |

### 1.15 快捷键体系与自定义

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 快捷键自定义 | 常用命令可在设置中重映射 | 部分具备 | 命令注册表 `lib/commands/command-definitions.js`；键位匹配 `lib/commands/keybinding-normalize.js`；渲染层绑定 `hooks/useKeybindings.js`；设置 UI `components/settings/KeyboardSettings.jsx`；菜单加速键 `src/main/menu-keybindings.js`；可重映射范围为应用/文档/窗口/标签命令 | 编辑器内置编辑键（粗/斜/高亮/表格等）在 `command-definitions.js` 中标为冻结，不可重映射；建议评估放开高频编辑命令的自定义范围；影响面 `command-definitions.js`、`useKeybindings.js`，低风险 |

### 1.16 拼写检查

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 拼写检查 | 拼写错误下划线，右键建议替换 | 部分具备 | 仅 Electron 原生 `spellcheck` 属性：`Editor.jsx:210,1683`（`view.dom.setAttribute('spellcheck', …)`）；开关 `settings.spellcheck` **默认 false**（`settings.js:208-212`）；源码/输入框均显式 `spellCheck={false}`；无自定义词典、无右键建议替换 UI 证据；仅英文，中文不支持 | 建议：补右键建议菜单与词典管理（或接入第三方拼写服务）；影响面 `Editor.jsx`、右键菜单、`settings.js`，中风险 |

### 1.17 自动保存与版本历史

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 自动保存 | 空闲后自动落盘，冲突保护 | 已具备 | `hooks/useAutoSave.js`（空闲 `delaySec` 或失焦后走同一 `saveTab` 静默保存；未命名标签/待迁图/冲突/源码同步暂停时跳过）；落盘 `src/main/documents.js`、`atomic-write.js` | 无需补齐 |
| 版本历史 | 历史版本快照、预览、恢复 | 已具备 | 主进程 `src/main/history/history-service.js`（`SAVE_THROTTLE_MS` 5 分钟一版）、`history-store.js`；对话框 `components/HistoryDialog.jsx`；UI 辅助 `lib/history-ui.js`；命令 `file.showHistory`；失败不阻塞主操作 | 无需补齐 |

### 1.18 多标签 / 多窗口

| 功能项 | Typora 期望行为 | 状态 | 证据 | 补齐建议与影响面 |
| --- | --- | --- | --- | --- |
| 多标签页 | 单窗口多标签，关闭/重排/拆分 | 已具备 | `components/Tabs.jsx`；标签状态 `App.jsx`；双栏分屏 `EditorArea.jsx`（`split/splitId`） | 无需补齐 |
| 多窗口（标签撕下） | 标签拖出为独立窗口 | 已具备 | 主进程 `src/main/windows.js`（次级窗口、`planOpenPaths/deliverOpenPaths`、独立就绪队列）；命令 `window.moveToNewWindow`；顶栏/标签菜单入口 `Topbar.jsx:39-41` | 无需补齐 |

---

## 2. 用户反馈三项专项根因判定（表格 / 公式块 / 代码块）

> 结论已通过 CDP 实机验证，非仅跑 node 脚本。三项**均排除 (b) 打包产物失效**：KaTeX/Mermaid/CodeMirror 资源已进 `app.asar`，控制台 0 异常，探针文档渲染正常。

### 2.1 表格

- **根因：(a) 功能已实现、产物渲染正常，但插入入口不可见/不可达。**
- 证据：
  - 渲染：CDP 探针 tables=1、tableCells=9，居中对齐列保留；截图表头/两行正文正常。
  - 源码：`Feature.Table`（`editor-crepe-setup.js:169`）；增删行列 `editor-table-insert.js`；列宽拖拽 `useColDrag.js`；对齐属性 `editor-table-header-cells.js`；右键菜单 `Editor.jsx:2534-2565`。
  - 入口缺口：顶栏 `Topbar.jsx` 无表格按钮；选区工具栏 `editor-toolbar.js` 仅粗/斜/删除线/行内码/链接 + 标题/高亮/审阅；命令表 `command-definitions.js` 无表格插入命令；唯一图形入口是编辑器内打 `/` 调斜杠菜单（`editor-slash-menu.js:264`）。
- 建议修法与入口：选区工具栏/块操作条补「插入表格」按钮，复用 `editor-slash-menu.js` 的 `RUN.table`；命令注册到 `command-definitions.js` 以便命令面板/快捷键可达；补表格对齐子菜单。影响面：`editor-toolbar.js`、`editor-slash-menu.js`、`command-definitions.js`、`Editor.jsx` 块菜单；低风险，不碰表格序列化与保真映射。

### 2.2 公式块（`$$` 与 `$` 的 KaTeX 渲染）

- **根因：(a) 渲染链路完整且打包正常，缺口在插入入口 + 部分分隔符默认关闭。**
- 证据：
  - 渲染：CDP 探针 `katexDisplay=1`、行内 `katex=2`、`katex-error=0`；截图行内 `E=mc²`、块级积分公式正常。
  - 源码：`Feature.Latex`（`editor-crepe-setup.js:172`）；`editor-math.js`（单行 `$$…$$` 提升为块级）；`lib/katex-lazy.js`；`\( \)` / `\[ \]` 分隔符 `settings.markdownLatexDelimiters` 默认 false（`settings.js:218-220`）；斜杠菜单「∑公式」`editor-slash-menu.js:265`。
  - 入口缺口同表格：无工具栏公式按钮。
- 建议修法与入口：工具栏/斜杠补「插入公式块」入口并暴露到命令面板；在设置中暴露 `\( \)` 分隔符开关。影响面：`editor-toolbar.js`、`command-definitions.js`、`settings.js`、`settings/EditorSettings.jsx`；KaTeX 渲染与 PDF 导出链路（`editor-pdf-content.js`、`editor-math-preview.js`）不要改。

### 2.3 代码块（围栏、语法高亮、语言选择、折叠、复制）

- **根因：混合 (a) + 局部 (c)：渲染/高亮/语言选择/折叠/复制全部已实现且打包正常；但插入入口弱，且「手打 ``` 围栏生成代码块」的输入规则不可靠。**
- 证据：
  - 渲染/高亮/控件：CDP 探针 `codeBlocks=2`、`cmEditors=2`、折叠按钮/复制按钮/预览按钮均在；截图 Python 块深色 CodeMirror、`def/print/字符串`着色、行号、语言下拉正常。
  - 源码：`Feature.CodeMirror`（`editor-crepe-setup.js:168`）；语言选择 `codeBlockConfig.languages`（`editor-crepe-setup.js:247-274`）；折叠 `editor-codeblock-fold.js`；复制为 Crepe CodeMirror 工具栏按钮（`copyText`，`editor-crepe-setup.js:186`）。
  - 缺口（CDP 实测）：斜杠菜单「代码」选中后成功插入代码块；但逐字敲 ` ``` ` + 空格未生成第二个代码块，反引号退化为字面/转义。`docs/codeblock-fence-investigation.md:48` 明确记录该输入规则仍为待确认项；`editor-literal-backticks.js`、`editor-inline-code-atoms.js` 只做反引号保真与行内代码边界，未补围栏创建规则。
- 建议修法与入口：
  1. 补三反引号围栏输入规则：在 ProseMirror 输入规则层（参照 `editor-inline-code.js` / `editor-codeblock-tab.js` 的 keymap/input-rule 挂法，经 `prosePluginsCtx` 注册）把行首 ` ``` ` + 空格/回车转为 `code_block`；先补回归脚本（参照 `scripts/test-middle-codeblock-source-ui.mjs`）。
  2. 工具栏/命令面板补「插入代码块」入口（复用 `editor-slash-menu.js` 的 `RUN.code` / `codeLang`）。
  - 影响面：`editor-crepe-setup.js` 插件装配、`editor-literal-backticks.js`、`editor-slash-menu.js`、`command-definitions.js`；高风险区是源码保真/围栏往返，改后必须跑 `test:middle-codeblock-source-ui`、`test:tail-fence-ui`、`test:issue-80-codeblock-spacing-ui`。

---

## 3. 界面观感对比（当前 UI vs Typora 极简风格）

| 区域 | LocalNote Pro 现状（组件/文件） | 与 Typora 的差距 |
| --- | --- | --- |
| 侧栏 | 三模式互斥：文件树 / 大纲 / 全局搜索（`Sidebar.jsx`、`App.jsx:107,1561,1589`）；窄图标栏 + 内容区 | Typora 侧栏可同时并列文件树与大纲目录；本应用大纲与文件树不能同屏，切换需改模式 |
| 工具栏 | 无常驻格式化工具栏；选区浮层 `editor-toolbar.js` 仅粗/斜/删除线/行内码/链接 + 标题选择器 + 高亮 + 审阅；顶栏 `Topbar.jsx` 仅新建/分栏/沉浸/命令面板/置顶 | Typora 顶部有段落格式、表格、插入（图片/表格/公式/代码块）等可见菜单条；本应用表格/代码块/公式块无可见按钮，入口藏在 `/` 斜杠菜单 |
| 编辑区宽度 | `.editor-host` 默认 `max-width: var(--editor-max-width, 800px)` 居中，底部留白 `20vh`（`app.css:3035-3041`）；有全宽预设 `body.hm-full-width` | Typora 默认正文栏更宽（约 900px 级）、行距/边距更宽松；本应用 800px 偏窄，且宽度预设入口不显眼 |
| 状态栏 | 左侧路径/保存状态，右侧字数/只读/源码切换/排版/主题/账户（`StatusBar.jsx`） | Typora 状态栏含行号、列号、段落数；本应用仅字数/字符/阅读时长，无行号列号 |
| 菜单 | 顶层菜单：文件 / 编辑 / 视图 / 笔记库 / 窗口（`src/main/index.js:1483-1599`） | Typora 有「段落」「格式」「主题」顶层菜单；本应用排版/主题入口散落在视图菜单与右键菜单，无独立段落/格式菜单 |
| 配色与留白 | 6 套内置主题（`themes.js`）；Crepe 默认浅色；自定义 Typora 主题可覆盖 `#write`（`app.css:3051`） | 主题体系可用；默认浅色主题的控件密度、留白与 Typora 极简风格有差距，选区浮层默认关闭（`settings.selectionToolbar=false`，`settings.js:232`） |
| 命令面板 | `view.commandPalette`（`Topbar.jsx:139-146`），仅收录应用/文档/窗口/标签命令 | 斜杠菜单里的块插入项（表格/代码/公式）未进入命令面板，键盘用户也无法从面板插入这些块 |

---

## 4. Top 10 缺失/部分项清单（按「影响面 × 用户可感知程度」排序）

| 排序 | 条目 | 状态 | 建议改动入口文件 | 风险/影响面 |
| --- | --- | --- | --- | --- |
| 1 | 表格 / 代码块 / 公式块**插入入口不可见**（无工具栏/菜单/面板按钮，仅 `/` 斜杠菜单可达） | 部分具备 | `editor-toolbar.js`、`editor-slash-menu.js`、`command-definitions.js`、`Editor.jsx` 块菜单、`Topbar.jsx` | 高可感知、低风险；不动序列化与保真层 |
| 2 | 打字机模式（当前行居中锁定）缺失 | 缺失 | 新增视图插件挂入 `editor-crepe-setup.js`（`prosePluginsCtx`）；`command-definitions.js` 注册命令；`settings.js` 开关；`scrollAnchor.js` 兼容 | 中风险；需处理滚动跟随与分屏 |
| 3 | 专注模式（段落隔离、其余变暗）缺失，仅有沉浸式全屏 | 缺失 | 新增 ProseMirror 聚焦插件；`editor-crepe-setup.js`；`command-definitions.js`；`settings/EditorSettings.jsx` | 中风险；视图层，需与滚动/只读模式兼容 |
| 4 | 脚注 `[^1]` 语法与视图缺失 | 缺失 | 引入 `remark-footnotes`；`editor-crepe-setup.js` schema/stringify；新增脚注视图组件；`lib/remark-text-handler.js` | 中高风险；触及 Markdown 往返保真，需补往返回归 |
| 5 | 编辑器内 `[TOC]` 目录块缺失（仅导出侧有自动目录） | 缺失 | 新增 `editor-toc.js` 节点/视图，复用 `useOutline.js` 标题数据；`editor-crepe-setup.js`；序列化保真层 | 中风险 |
| 6 | 跨文件替换缺失（仅有跨文件搜索 + 文档内替换） | 缺失 | `main/globalsearch-core.js` 增写回；`GlobalSearchPanel.jsx` 替换 UI；`useGlobalSearch.js`；复用 `atomic-write.js` | 高风险；批量改文件，需预览/备份/冲突保护 |
| 7 | 双向链接 / `[[wikilink]]` / 反链面板缺失 | 缺失 | `editor-local-links.js` 扩展解析；复用 `globalsearch-core.js` 建反链索引；`Sidebar.jsx` 新面板 | 中风险；索引层与侧栏结构 |
| 8 | 图片导出（PNG/JPG）缺失 | 缺失 | 新增主进程导出通道（Chromium 截图或节点截图）；`command-definitions.js`；菜单 `src/main/index.js` | 低风险 |
| 9 | Word/EPUB 导出依赖外部 Pandoc 且未捆绑 | 部分具备 | `pandoc-core.js`、`pandoc-export.js`；electron-builder `extraResources`/平台二进制；缺失检测与安装指引 | 中风险；安装包体积与平台差异 |
| 10 | 表格对齐设置 UI 与行/列拖拽排序缺失 | 部分具备 | `editor-table-action-menu.js`；`Editor.jsx` 表菜单；`editor-table-cell-drag.js`；`useColDrag.js` 扩展 | 中低风险 |
| 附 11 | 上下标、`\( \)` 分隔符默认关闭且无插入入口 | 部分具备 | `settings.js`、`settings/EditorSettings.jsx`、`editor-subsup.js`、`command-definitions.js` | 低风险 |

---

## 5. 存疑与未决项

1. 手打三反引号围栏创建代码块的输入规则：源码层与历史文档均指向缺口，CDP 实测未生成新块；具体输入规则落点需在 `editor-literal-backticks.js` / `editor-inline-code-atoms.js` / Crepe input rules 之间进一步定位（本次审计未改代码，未深入修复）。
2. 拼写检查的右键建议替换、自定义词典：源码未见实现，是否由 Electron 原生上下文菜单默认提供，未做右键实机验证。
3. 脚注、`[TOC]` 块、专注/打字机、双向链接、跨文件替换、图片导出均为源码层判定，未逐一做 UI 实机验证。
4. `docs/editor-feature-inventory.md` 中与本报告结论不一致的条目（若有），以本报告源码定位为准。
