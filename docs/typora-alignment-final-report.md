# LocalNote Pro（0.14.25）Typora 对齐 · 最终对标验证报告

- 验证日期：2026-12-05（本地时间 23:14，UTC-7）
- 项目目录：`D:\我的项目\7.本地笔记`
- 验证性质：**独立收尾验证**。验证者未修改任何源码 / 配置 / 测试；唯一写入为 `.probe-tmp\verify-final\` 下的验证证据与本报告。
- 验证对象：打包产物 `dist\win-unpacked\LocalNotePro.exe`（190,578,688 字节，构建时间 2026-12-05 22:41:23）；`app.asar` 22:41:22、`out/` 渲染资源 22:41:00，时间戳同批一致。
- 运行环境：Windows，Node v22.23.2 / npm 10.9.8；CDP 探针每轮全新端口 + 全新 profile 子目录。
- 对照基准：`docs/typora-gap-audit-2026-12.md`（18 维度审计）、`docs/typora-baseline-reference.md`（Typora 1.x 基准）、`docs/typora-alignment-changelog.md`、`CHANGELOG.md`。

---

## 一、用户速览（打开应用即可用的新东西）

1. 三个插入入口：命令面板 / 快捷键插入表格（`Mod+T`）、公式块（`Mod+Shift+M`）、代码块（`Mod+Shift+K`）。
2. 手打围栏：空文档/段尾敲 ` ```python ` 回车或空格即生成 Python 高亮代码块；行内三连/四反引号保持字面。
3. 专注模式 `F8`：除当前段落外其余压暗；打字机模式 `F9`：光标行垂直居中，两者独立可同开。
4. 文档内 `[TOC]` 目录块：自动按标题层级生成可点击目录，随大纲更新。
5. 上下标默认开启：`H~2~O` 下标、`a^2^` 上标直接渲染，命令面板/右键可插入。
6. 跨文件替换：全局搜索面板支持预览、全部替换、会话级撤销（原子写回）。
7. 图片导出：当前文档可导出 PNG / JPEG。
8. Word / EPUB：无 Pandoc 时走内置纯 JS 离线兜底导出（结构级，未在 Office 实开）。
9. 界面 Typora 化：近白底、860px 居中书写列、行距 1.7、段距 0.6、侧栏默认收起、中文界面。
10. 既有能力保留：无缝活预览、源码模式切换、大纲/文件树/全局搜索、自动保存与版本历史、多标签/多窗口、PDF/HTML 导出、Mermaid、高亮、任务列表等。

---

## 二、最终对标清单（18 维度）

> 状态口径：**已具备** = 源码实现且有入口/链路，本轮或既有回归佐证；**部分具备** = 核心能力存在但入口/默认开关/覆盖度/依赖有缺口；**缺失** = 源码与依赖均无实现。
> 证据列中「本轮实跑」指本报告第四节记录的探针/套件；「源码定位」指沿用 `typora-gap-audit-2026-12.md` 的源码检索结论，本轮未单独复跑。

### 1.1 无缝 WYSIWYG 单视图 —— 已具备
- 直接在排版后的富文本上写作，无左右分屏；可选源码/富文本分屏默认关闭。
- 证据：`src/renderer/src/components/Editor.jsx`、`editor-crepe-setup.js`（`createCrepeEditor`/`mountCrepeEditor`）；`hooks/useSourceModeSwitch.js`。源码定位，本轮未单独复跑。

### 1.2 源码模式切换 —— 已具备
- 同一标签页内富文本 ⇄ 源码一键切换，光标/阅读位置锚定；快捷键 `Mod+/`。
- 证据：`hooks/useSourceModeSwitch.js`、命令 `view.toggleSource`、`components/StatusBar.jsx`。源码定位。

### 1.3 行内 / 块级 Markdown 语法元素

| 语法项 | 最终状态 | 证据（本轮实跑 / 源码路径） |
| --- | --- | --- |
| 标题 H1–H6、有序/无序列表、任务列表、引用块 | 已具备 | 源码定位：Crepe 节点 + `remark-gfm` 链路；`editor-task-list.js` |
| 代码块（围栏、高亮、语言选择、折叠、复制） | 已具备 | 本轮实跑：`test:codeblock-fence-rule-ui` PASS（exit 0），Enter/空格生成 python 块并往返，行内/四反引号保真；综合探针 `codeBlocks=2, cmContent=2`。源码：`editor-crepe-setup.js`、`editor-codeblock-fold.js` |
| 表格（GFM 可视化） | 已具备 | 综合探针 `tables=2, cells=6`；`Feature.Table`、`editor-table-insert.js` |
| 脚注 `[^1]` | **缺失** | 依赖清单无 `remark-footnotes`（本轮复核 `package.json` dependencies：仅 `remark-parse/remark-frontmatter/remark-cjk-friendly`）；0.14.24 评估后未接入，见第五节 |
| 上标 `x^2^` / 下标 `H~2~O` | 已具备 | 本轮实跑：`test:subsup-default-ui` 主实例 + 冷重启均 PASS；综合探针 `subs=1, sups=1`，落盘保留 `H~2~O`/`a^2^` 无转义。默认开关 `markdownSubscript/markdownSuperscript = true`（`settings.js:219-220`） |
| 高亮 `==xx==` | 已具备 | 源码定位：`editor-highlight.js` |
| 数学公式 KaTeX（`$…$` / `$$…$$`） | 已具备 | 综合探针 `katexDisplay=1, katexTotal=2, katexError=0`；`\( \)`/`\[ \]` 分隔符默认开启（`markdownLatexDelimiters=true`，`settings.js:223`）；`test:latex-delimiters` PASS（exit 0） |
| Mermaid 流程图 / 时序图 | 已具备 | 源码定位：`editor-mermaid.js`，依赖 `mermaid@^11.15.0` |
| 编辑器内 `[TOC]` 目录块 | 已具备 | 本轮实跑：`test:toc-ui` 主实例 + 冷重启均 PASS（条目数=标题数、顺序一致、点击定位、落盘 `[TOC]` 无转义）；综合探针 `tocItems=6`。源码：`components/editor-toc.js`（PM widget 装饰层，不改模型/序列化） |
| HTML 内联 / 块 | 已具备 | 源码定位：`editor-html.js`、`editor-html-span.js`、`editor-html-input.js` |

### 1.4 表格可视化编辑

| 能力项 | 最终状态 | 证据 |
| --- | --- | --- |
| 插入 / 删除行、列 | 部分具备 | 右键菜单可增删行列；`editor-table-insert.js`。可见工具条按钮仍偏弱（发现成本问题，非功能缺失） |
| 列宽拖拽 | 已具备 | 源码定位：`hooks/useColDrag.js`、`editor-table-cell-drag.js` |
| 单元格对齐（左/中/右） | 已具备 | 本轮实跑：对齐探针主实例真实右键 → 居中，磁盘源文落为 `| :---: | :--- | :--- |`（见第四节）；源码 `alignSelectedColumn`（整列 `CellSelection` + `setCellAttr`） |
| 行 / 列拖拽排序 | **缺失** | 源码检索无 `moveRow/moveColumn/rowReorder/columnReorder` 等重排逻辑；仅有列宽拖拽与单元格文本拖拽 |

### 1.5 图片处理（粘贴入库、相对路径、缩放、拖拽） —— 已具备
- 粘贴落盘入库、相对路径引用、手柄缩放（比例写回 alt）、文件/浏览器图片拖入、灯箱缩放。
- 证据：源码定位 `editor-pasted-images.js`、`editor-images.js`、`editor-image-markdown.js`、`editor-lightbox.js`；主进程 `pasted-images.js`/`image-folder.js`。

### 1.6 链接与双向链接

| 能力项 | 最终状态 | 证据 |
| --- | --- | --- |
| 标准 Markdown 链接（外链 / 本地 `.md` 点击跳转） | 已具备 | 源码定位：`editor-local-links.js`、`editor-link-card.js`、`src/main/security.js` 协议白名单 |
| 双向链接 / `[[wikilink]]` / 反链面板 | **缺失** | 全仓无 wikilink 解析与反链索引；**Typora 原生亦不提供**，见第三节 |

### 1.7 大纲面板 —— 已具备
- 标题树、滚动跟随高亮、点击跳转、折叠、拖拽重排。证据：`components/Outline.jsx`、`hooks/useOutline.js`。源码定位。

### 1.8 文件树侧栏 —— 已具备
- 多根目录、新建/重命名/删除/拖拽、文件变更监听刷新、标签跟随路径。证据：`components/Sidebar.jsx`、`hooks/useSidebarTree.js`、`src/main/watchers.js`。源码定位。

### 1.9 全局搜索与跨文件替换

| 能力项 | 最终状态 | 证据 |
| --- | --- | --- |
| 跨文件全文搜索（AND 匹配、分组、片段高亮、跳转） | 已具备 | 源码定位：`main/globalsearch-core.js`、`useGlobalSearch.js`、`GlobalSearchPanel.jsx` |
| 跨文件替换 | 已具备（带边界） | 本轮实跑：`test:replace-files` 随 `test:localnote` PASS（预览不改盘、替换正确、未命中文件/二进制字节不变、撤销还原）。边界：无「单处逐个替换」；已打开标签的内存态文档需重开刷新，见第五节 |

### 1.10 字数统计状态栏 —— 已具备
- 词数 / 字符数 / 去空格字符 / 阅读时长弹层。证据：`StatusBar.jsx` `stats()`/`StatsControl`。源码定位；综合探针截图状态栏显示「230 字符」。

### 1.11 专注模式（F8） —— 已具备
- 本轮实跑：`test:focus-mode-ui` PASS（exit 0）。默认 off；开启后其余块 `hm-focus-dim`（0.32）、当前块 `hm-focus-active` 唯一高亮；切回装饰清零；`Mod+S` 落盘不重写源文。报告 `dim=3, active=1`。源码：`editor-focus-mode.js`。

### 1.12 打字机模式（F9） —— 已具备
- 本轮实跑：`test:typewriter-mode-ui` PASS（exit 0）。光标块中心与 `.editor-scroll` 视口中心偏差 <120px；纯视图层不落脏。源码：`editor-typewriter-mode.js`。

### 1.13 主题与自定义 CSS —— 已具备
- 6 套内置主题切换；加载 Typora 兼容 `.css` 主题目录；用户 CSS 片段注入。证据：`themes.js`、`customThemes.js`、`settings/UserCssSnippets.jsx`、`src/main/theme-css.js`。源码定位。

### 1.14 导出 PDF / HTML / Word / EPUB / 图片

| 导出项 | 最终状态 | 证据 |
| --- | --- | --- |
| PDF | 已具备 | 源码定位：`pdf-export.js`、`pdf-document.js`、`pdf-images.js`、密度预设 |
| HTML | 已具备 | 源码定位：`html-export.js`、`html-document.js` |
| Word（.docx）/ EPUB | 部分具备 | 本轮实跑：`test:purejs-export` 随 `test:localnote` PASS（docx 含 `word/document.xml` 良构；epub mimetype/container/opf/nav/chapter 齐全良构）。**边界**：仅 zip 结构 + XML 良构校验，未用 Word/EPUB 阅读器实开；HTML→docx 仅建模标题/段落/列表/加粗/斜体，富内联结构回退纯文本；Pandoc 存在时仍优先 Pandoc。源码：`main/purejs-convert.js`、`main/purejs-export.js` |
| 图片 PNG / JPEG | 已具备 | 本轮实跑：`test:image-export` 随 `test:localnote` PASS（PNG IHDR 宽高校验、JPEG SOI 校验）。源码：`main/image-export.js`，命令 `file.exportImagePng/Jpeg` |

### 1.15 快捷键体系与自定义 —— 部分具备
- 应用 / 文档 / 窗口 / 标签命令可在设置中重映射；命令注册表 `command-definitions.js`、键位归一化 `keybinding-normalize.js`、绑定 `useKeybindings.js`、设置 UI `KeyboardSettings.jsx`。
- **边界**：编辑器内置编辑命令（`editorOwned`，如标题层级等）在快捷键设置中冻结，不可重映射。本轮 `test:keybindings` PASS（exit 0）。

### 1.16 拼写检查 —— 部分具备
- 仅 Electron 原生 `spellcheck` 属性；`settings.spellcheck` 默认 `false`；无自定义词典、无右键建议替换 UI；仅英文，不支持中文/日文。证据：`Editor.jsx`、`settings.js:215,372`。与 Typora 一致（CJK 不校验）。

### 1.17 自动保存与版本历史 —— 已具备
- 空闲/失焦静默落盘，冲突/待插图/source-sync 暂停时跳过；主进程历史快照 5 分钟一版，可预览/恢复。证据：`hooks/useAutoSave.js`、`main/history/history-service.js`、`components/HistoryDialog.jsx`。源码定位。
- 备注：自动保存开启时保存 FAB 按设计隐藏（对齐 VS Code/Office），被挡回归断言见第五节既有失败项。

### 1.18 多标签 / 多窗口 —— 已具备
- 单窗口多标签、双栏分屏；标签可撕下为独立窗口。证据：`components/Tabs.jsx`、`EditorArea.jsx`、`main/windows.js`。源码定位。
- 备注：Typora Windows/Linux 原生无新标签页；本应用多标签属**增强项**，非对标缺口。

---

## 三、「Typora 本身也没有」的功能（不做的原因）

依据 `typora-baseline-reference.md` 第 10 节，下列能力在 Obsidian/Logseq 常见但 Typora 原生不提供；本应用按对齐原则**不默认补做**，逐条说明当前取舍：

| 条目 | Typora 原生 | 本应用现状 | 不做 / 取舍说明 |
| --- | --- | --- | --- |
| 双向链接 `[[]]`（Wikilink）/ 反链 | 不支持；文档内跳转用锚点、跨文件用相对 `.md` 链接 | 未实现 | 不补 wikilink 解析与反链索引；保留标准 Markdown 链接通道 |
| 原生标签体系（`#tags` 实体） | 不解析为标签实体，仅普通文本可被搜索 | 未实现 | `#tags` 作为普通文本，走全局检索，不建标签实体/索引 |
| Windows 标签页多文档 | 无 New Tab，切文档走 `Ctrl+Tab`/多窗口 | **额外提供**多标签 | 属应用增强，非对标缺口；保留既有能力 |
| 版本历史 / 回溯（Win/Linux） | 无内建版本控制，仅崩溃草稿恢复；macOS 走系统 Revert To | **额外提供**历史快照 | 属应用增强，非对标缺口 |
| 插件市场 / 运行时扩展编程接口 | 无可扩展插件体系，扩展面集中在主题 CSS/导出命令/Pandoc 参数/高级配置 | 不提供 | 不引入用户运行时插件体系 |
| 用户脚本执行能力 | 禁用 `<script>`/事件属性，iframe 脚本 sandbox，无脚本钩子 | 不提供 | 与 Typora 安全口径一致 |
| 图表导出到纯文本格式 | 图表仅在 HTML/PDF/EPUB/DOCX 等渲染类导出保留 | 不补 | 与 Typora 一致 |
| 图片 Markdown 语法内尺寸参数 | `![]()` 不带宽高；缩放用 `<img>` 属性/样式 | 不补 Markdown 尺寸参数 | 缩放比例走 alt 字段（既有兼容写法），与 Typora 口径接近 |
| 中文 / 日文拼写检查 | 仅 ASCII 英文，CJK 不走校验 | 不补 CJK 拼写 | 与 Typora 一致 |
| 内置云同步 / 多人协作 | 纯本地文件编辑器；云同步/图床为可选外部配置 | **额外提供**可选同步链路 | 属应用增强；非 Typora 原生能力对标项 |

---

## 四、本轮独立验证记录

> 时间基准：2026-12-05 晚间（UTC-7）。探针证据根目录 `.probe-tmp/verify-final/`；外观与对齐两轮证据位于 `.probe-tmp/batch2-appearance/`、`.probe-tmp/align-ctx/`。

### 4.1 版本 / 产物 / 控制台核查
- `package.json` `version` = **0.14.25**（一致）。
- `dist\win-unpacked\LocalNotePro.exe` 存在：190,578,688 字节，LastWriteTime **2026-12-05 22:41:23**；`app.asar` 22:41:22，`out/` 渲染资源 22:41:00，同批构建一致。
- `GET http://127.0.0.1:8899/` → **HTTP 200**，响应体 76,480 字节（仅 GET，未改动；8899 归属无关后台 `pythonw.exe console.py`，未触碰）。

### 4.2 无头套件实跑（记录 exit code）

| 套件 | 结果 | exit code | 日志证据 |
| --- | --- | --- | --- |
| `npm run test:localnote` | PASS（localnote 库 / replace-files / image-export / purejs-export 四子项全过） | **0** | `.probe-tmp/verify-final/logs/log-localnote.txt` |
| `npm run test:keybindings` | PASS（keybinding tests passed） | **0** | `.probe-tmp/verify-final/logs/log-keybindings.txt` |
| `npm run test:editor-input` | PASS（行内码 / 三反引号解析 / 行内公式 / frontmatter 全过） | **0** | `.probe-tmp/verify-final/logs/log-editor-input.txt` |
| `npm run test:latex-delimiters` | PASS（off 708 输入不变；on 663 例 + 32 括号例） | **0** | `.probe-tmp/verify-final/logs/log-latex-delimiters.txt` |

### 4.3 打包 exe 探针复跑（HORSEMD_APP_PATH / HM_TEST_APP_EXE 指向 exe，全新端口 + 全新 profile）

| 探针 | 端口 | 结果 | exit code | 报告 / 截图证据 |
| --- | --- | --- | --- | --- |
| `test:codeblock-fence-rule-ui` | 13520 | **PASS**（```python Enter/空格生成代码块并往返；行内/四反引号保真） | **0** | 日志 `.probe-tmp/verify-final/logs/probe-fence.txt`（该探针不落 JSON 报告，以控制台 PASS 为准） |
| `test:focus-mode-ui`（F8） | 13510 | **PASS**（默认 off；开启 dim=3/active=1；切回清零；落盘保留 `end line`） | **0** | `.probe-tmp/verify-final/probe-focus/probe-report.json`（`ok: true`）；截图 `shots/01-focus-on.png` |
| `test:typewriter-mode-ui`（F9） | 13511 | **PASS**（光标行视口居中；落盘保真） | **0** | `.probe-tmp/verify-final/probe-type/probe-report.json`（`ok: true`）；截图 `shots/01-typewriter-on.png` |
| `test:toc-ui`（主实例） | 13512 | **PASS**（条目数=标题数、顺序一致、点击定位、落盘 `[TOC]` 无转义） | **0** | `.probe-tmp/verify-final/probe-toc/probe-report.json`；截图 `shots/01-toc-panel.png` |
| `test:toc-ui`（冷重启 `HM_REOPEN=1`） | 13513 | **PASS**（重开面板与源文一致） | **0** | 同上报告；截图 `shots/02-after-reopen.png` |
| `test:subsup-default-ui`（主实例） | 13514 | **PASS**（默认渲染 `<sub>/<sup>`；面板含下标/上标；落盘 `~x~/^x^` 无新增转义） | **0** | `.probe-tmp/verify-final/probe-subsup/probe-report.json`；截图 `shots/01-default-on.png` |
| `test:subsup-default-ui`（冷重启 `HM_REOPEN=1`） | 13515 | **PASS**（往返保真） | **0** | 同上报告；截图 `shots/02-after-reopen.png` |
| `test:typora-appearance-ui` | 13516 | **部分（harness 收尾挂起）**：截图已采，定量报告未 flush；截图目检通过 | 进程挂起，未取得 exit code | `.probe-tmp/batch2-appearance/shots/01-default-typora.png`；`probe-report.json` **未生成** |
| `verify-align-contextmenu-cdp.mjs`（主实例） | 13532 | **主实例功能成立，harness 收尾挂起**：真实右键 → 居中，磁盘源文 `| :---: | :--- | :--- |`；冷重启段本轮未复跑 | 进程挂起，未取得 exit code | `.probe-tmp/align-ctx/shots/01-ctx-menu.png`、`02-after-align.png`；`probe.md` 落盘 `:---:`；`probe-report.json` **未生成** |

- 外观探针截图目检：近白底、书写列水平居中、侧栏默认收起、中文界面、状态栏字数（54 字符）。定量断言（860px 宽度等）因报告未 flush，未能从 JSON 复核。
- 对齐探针两次运行均复现同一模式：对齐事务与落盘在挂起前已完成（磁盘源文为 `:---:`），挂起点在驱动收尾 / 子进程退出等待阶段；与 `typora-alignment-changelog.md` 记录的本机 harness 间歇挂起一致。冷重启往返本轮未独立复跑（0.14.15 记录曾通过）。

### 4.4 自写综合探针（用户一眼验收核心证据）
- 脚本：`.probe-tmp/verify-final/verify-comprehensive.mjs`（位于 `.probe-tmp`，**未进入 `scripts/`**）。
- 目标：单个文档同时含表格、`$$` 块公式、行内 `$…$`、` ```python ` 代码块、`[TOC]`、`H~2~O`、`a^2^`。
- 结果：**COMPOSITE PASS，exit 0**。
- 渲染计数（exe）：`tables=2, cells=6, katexDisplay=1, katexTotal=2, katexError=0, codeBlocks=2, cmContent=2, tocItems=6, subs=1, sups=1`。
- 保存保真：`Mod+S` 后读盘，关键标记字节全部保留（`| 名称 |`、`$$`、` ```python `、`[TOC]`、`H~2~O`、`a^2^`）；无 `\[`、`\~`、`\^` 转义。
- 报告：`.probe-tmp/verify-final/composite/probe-report.json`（`ok: true`）；综合截图 `.probe-tmp/verify-final/composite/shots/01-composite.png`（表格、行内 `E=mc²`、块级积分公式、Python 高亮代码块均正常渲染；目录条目与上下标计数由报告断言覆盖）。

### 4.5 残留进程清点
- 按 `CommandLine` 含 `.probe-tmp` 枚举：**无残留探针进程**。
- 清理纪律：仅按本次 profile 路径子串匹配停止进程，未按映像名（LocalNotePro.exe / electron）批量杀；用户自有的 8899 后台控制台与其余 node 运行时进程均未触碰。现存 node 进程经命令行核对均为 Codex / DoubaoWork 沙箱 / 剪映 npx /  Jianyi 等运行时，无挂起探针驱动。

---

## 五、仍缺失与边界（如实记录）

> 下列条目与 `docs/typora-alignment-changelog.md`、`CHANGELOG.md` 记录核对一致；不一致处以本轮实测为准并注明。

1. **脚注 `[^1]` 未接入（保真风险，评估后放弃硬改）**。需要 remark 侧 `footnoteReference/footnoteDefinition` 节点 + ProseMirror schema 节点/标记 + 节点视图 + 自有 stringify handler 一整套；当前序列化层（`remark-text-handler.js`/`inline-serializer.js`/各 mark stringify）有大量保真回归守护，接入新节点族无法在不冒回归风险的前提下隔离。本轮复核：未安装 `remark-footnotes`，未改 schema/remark/序列化器。无脚注文档行为保持不变。
2. **Word / EPUB 纯 JS 导出仅结构级验证**。本机无 Word、无 EPUB 阅读器；生成物只做 zip 结构 + XML 良构校验，未做视觉保真或实开验证。HTML→docx 仅建模标题/段落/列表项/加粗/斜体，其余富内联结构回退纯文本。Pandoc 存在时仍优先 Pandoc 路径。
3. **跨文件替换无「单处逐个替换」**。已实现预览 → 全部替换 → 会话级撤销（原子写回，零命中文件字节不变）；未做按偏移的逐处写回。已在打开标签内的内存态文档不会被磁盘写回自动补丁，需重开标签刷新（与既有外部改动提示一致）。
4. **表格行 / 列拖拽排序未做**。仅有列宽拖拽与单元格文本拖拽；整行/整列重排无实现（源码检索无重排命令/手柄）。
5. **编辑器内置快捷键仍冻结不可重映射**。应用/文档/窗口/标签命令可在设置中改键；`editorOwned` 的编辑器内置编辑命令不在可重映射范围。
6. **拼写检查仅英文原生**。Electron 原生 `spellcheck`，默认关闭；无自定义词典、无右键建议替换；不支持中文/日文。
7. **`guide/` 用户指南本批未更新**。新增入口、快捷键与默认行为尚未写入面向用户的指南文案；`guide/` 文件时间戳均为检出批次（2026-12-05 06:20），本批未改动。
8. **既有基线 UI 回归失败项（FAB 断言与自动保存设计冲突等），不修不删**。
   - 归因：`App.jsx` 中保存 FAB 在「自动保存开启 + 文件有路径 + 未被暂停」时按设计隐藏（对齐 VS Code/Office）；脏标记正常置位，被挡回归断言的是「脏了就显示 FAB」，与当前自动保存 FAB 设计冲突；改动前旧 exe 基线同样复现。
   - 涉及既有探针：`test:middle-codeblock-source-ui`、`test:table-paste-ui`、`test:codeblock-fold-ui`、`test:codeblock-custom-language-ui`、`test:tail-fence-ui`（9910/9912 两端口）。本轮未运行这些既有基线项，也未修改/删除；其现象与归因沿用 changelog 记录。
   - 本批新回归保存一律走 `Mod+S` 键盘快捷键，不依赖保存 FAB。

### 5.1 本轮实测与实现者记录的出入 / 保留项
- **对齐冷重启往返本轮未独立复跑**：0.14.15 记录 exe 冷重启 PASS；本轮两次对齐运行均在驱动收尾阶段挂起，主实例落盘证据成立（`:---:`），但 `HM_REOPEN=1` 第二段未能产出报告。不据此判定回归，仅标注本轮证据缺口。
- **外观探针定量断言未取得 JSON 报告**：截图目检与 changelog 描述一致（白底/居中/侧栏收起/中文/字数），但宽度 860px 等数值断言未能从报告复核。
- 除上述两项 harness 挂起导致的证据缺口外，**未发现与实现者声称不符的功能性问题**；完成的探针与套件全部通过。

---

## 六、验证方法与可复现说明

- 无头套件：项目根目录 `npm run <script>`，记录 `$LASTEXITCODE`。
- exe 探针：环境变量 `HORSEMD_APP_PATH` / `HM_TEST_APP_EXE` 指向 `dist\win-unpacked\LocalNotePro.exe`；`CDP_PORT`（必要时 `CDP_PORT2`）每轮取新端口；`HM_RUN_ID` 指定 `.probe-tmp/verify-final/<name>` 全新 profile 子目录；冷重启段以 `HM_REOPEN=1` 单独启动第二实例。
- 抗挂起措施：每个 evaluate / 截图走 15s 超时竞态；报告增量落盘；截图先于长断言；收尾按 profile 命令行子串清理。
- 未做事项：未修改任何源码/配置/测试；未重装依赖；未触碰 8899 后台控制台；未按映像名杀进程。
