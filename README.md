# 墨笺 · LocalNote Pro

一款本地优先的 **Markdown 笔记本**，Windows x64 桌面版（Electron + React + Milkdown）。

界面按 **WPS / Typora 的手感** 重做：整片画布上浮一张纸、右侧常驻属性面板、工具栏直连「页面」设置，
并且把音频 / 视频插入、页眉页脚页码、字体字号下拉这些日常写作里最常用的东西全都摆到明面上。

> 本项目是 [HorseMD](https://github.com/BND-1/horseMD)（MIT，作者 杨庭毅 / yangsir.net）的**独立衍生版**，
> 上游基线 v0.14.8，在此基础上做了本地化与大量界面 / 交互改造。
> 不是 HorseMD 官方发行版，也不是 Typora。上游 README 归档在 [`README.upstream.md`](./README.upstream.md)。

- 当前版本：**0.18.8**（见 [`package.json`](./package.json)）
- 平台：Windows x64（Electron 34）
- 许可证：MIT（[`LICENSE`](./LICENSE)，上游版权与许可原文保留）

## 界面

画布（浅灰蓝）与纸（白 / 跟随主题 / 米黄·雾蓝·夜）分层，正文居中 860px，纸有 1px 细边与柔和投影；
源码模式同样是「纸 + 画布」，切换视图不会突然变成一整片白。

以下截图来自本机实际运行（Windows 11，1520×960 视口）：

**主界面 —— 纸 / 画布分层，右侧常驻段落属性面板**

![主界面](./docs/screenshots/01-editor.png)

**页面属性 —— 工具栏「页面」一键打开：纸张、边距、背景、页眉页脚、页码**

![页面属性](./docs/screenshots/02-page-setup.png)

**莫兰迪·暮主题**

![莫兰迪·暮](./docs/screenshots/05-morandi.png)

**暖夜主题**

![暖夜](./docs/screenshots/04-dark.png)

**段落菜单 › 插入 —— 图片 / 音频 / 视频 / 表格 / 公式 / 代码块，右侧是快捷键**

![插入菜单](./docs/screenshots/06-insert-menu.png)

## 与上游的主要差异

**本地化改造**

- 应用名 / 标题栏 / 打包产物改为「墨笺」，默认中文界面
- 默认笔记库 `%USERPROFILE%\墨笺\Notes`，活动栏「库 / 日 / 模 / 备」四个入口：笔记库、今日笔记、模板、备份
- 新增 `src/main/localnote-library.js`（日期笔记、模板、唯一文件名、附件归档、备份快照）与 `src/main/localnote-updater.js`（禁用上游自动更新）
- 禁用上游自动更新，避免官方安装包覆盖本衍生版
- 打包脚本 `npm run dist:localnote` → `dist\win-unpacked\墨笺.exe`

**写作体验（本轮重点）**

| 能力 | 说明 |
| --- | --- |
| 纸 / 画布分层 | 富文本与源码模式统一；满宽预设、手机端、源码+预览分栏自动不摆纸 |
| 右侧属性面板 | 常驻右栏、可自行开合、跟随光标；字体 / 字号 / 行距 / 段前段后 / 字色 / 底色可自定义 |
| 块属性右键 | 图片、引用块、标题、段落、代码块等都能右键改属性（尺寸 / 对齐 / 底色 / 行距…） |
| 页面属性 | 工具栏「页面」按钮即时打开：纸张、边距、背景、页眉三段、页脚三段、页码位置 / 对齐 / 格式 |
| 页眉页脚页码 | 在页面属性里设置，导出 PDF 时真实分页生效 |
| 音视频 | 「插入音频 / 视频」可用；音频用原生控件，视频自带居中大播放键与底部进度条 |
| 字体字号 | 中文常用字体下拉 + 西文 Times New Roman + WPS 常见字号档位 |
| 写作模式 | 专注 / 打字机 / 阅读 / 全屏，进入退出都有提示条与菜单打勾回执 |
| 主题可读性 | 莫兰迪暮、暖夜下的菜单 / 下拉对比度单独调过 |
| 文件标签 | 新建「＋」紧贴最后一个标签，页面属性面板贴住工具栏 |

**快捷键（本轮补全，此前只有菜单提示、按了没反应）**

`Ctrl+Alt+I` 插入图片 · `Ctrl+Alt+A` 插入音频 · `Ctrl+Alt+V` 插入视频 · `Ctrl+K` 插入链接 ·
`Ctrl+Shift+Q` 引用块 · `Ctrl+Shift+D` 分割线 · `Ctrl+Shift+8/7/9` 无序 / 有序 / 任务列表 ·
`Ctrl+Shift+X` 删除线 · `Ctrl+Shift+C` 行内代码 · `Ctrl+Shift+1` 文件列表 · `Ctrl+Shift+H` 历史版本 ·
`Ctrl+Alt+P` 页面属性 · 其余见 `Ctrl+P` 命令面板或「设置 → 快捷键」。

完整变更记录：[`docs/typora-alignment-changelog.md`](./docs/typora-alignment-changelog.md)（本衍生版，倒序）
· [`CHANGELOG.md`](./CHANGELOG.md)（上游历史，保留）

## 快速开始

第一次构建需要联网（下载 npm 依赖、Electron、打包工具），之后不再需要。

1. 没有 Node.js 的话双击 `Install-Node.bat`（建议 22.x LTS）。
2. 双击 `Start.bat`：`npm ci` → 构建 → 打开 `dist\win-unpacked\墨笺.exe`。
3. 之后直接双击 `Start.bat`（或那个 exe）即可启动；**不要单独搬走 exe**，`win-unpacked` 整个目录才是完整运行目录。
4. 改代码后先退出软件，再双击 `Build-Windows.bat` 重新构建。

## 开发

```bash
npm install
npm run dev                 # electron-vite 开发模式
npm run build               # 编译到 out/
npm run dist:dir            # 打未安装目录版到 dist/win-unpacked
npm run dist:localnote      # 本项目打包脚本（同名产物「墨笺.exe」）
npm run test:localnote      # 本地化模块单测
```

打包前请确保 `墨笺.exe` / `electron.exe` 没在运行，否则文件被占用会失败。

## 目录结构

```
.
├─ src/
│  ├─ main/            Electron 主进程（窗口、IPC、文件系统、更新、本地化库 localnote-*）
│  ├─ preload/         预加载脚本，安全暴露 IPC
│  └─ renderer/        React 界面
│     ├─ src/components/shell/   工具栏、菜单栏、标签栏、编辑区、状态栏
│     ├─ src/components/         属性面板、页面属性、PDF 导出中心、设置页等
│     ├─ src/lib/commands/       命令表、快捷键归一化、快捷键标签
│     ├─ src/lib/menuHandlers.js 菜单与全局快捷键派发
│     ├─ src/styles/app.css      全部界面样式（纸/画布、主题、面板）
│     └─ src/i18n.jsx            中英文文案
├─ scripts/            单测与 UI 回归脚本（.mjs，Node 直接跑）、图标生成脚本
├─ docs/               架构、回归报告、变更记录、上游工作流归档
├─ assets/ build/      图标与 electron-builder 资源
├─ server/ website/ guide/ spike/ mobile(ios, android)   上游附带模块，保留
├─ Start.bat           一键启动（首次自动构建）
├─ Build-Windows.bat   重新构建
├─ Install-Node.bat    安装 Node.js（可选）
├─ 编译打包.bat         打包 exe
├─ package.json        依赖、脚本、electron-builder 配置
├─ electron.vite.config.mjs / vite.*.mjs   构建配置
└─ LICENSE / README.upstream.md / CHANGELOG.md
```

更详细的上传说明见 [`GITHUB-UPLOAD.md`](./GITHUB-UPLOAD.md)。

## 数据位置

- 笔记：`%USERPROFILE%\墨笺\Notes`（可在应用内打开任意文件夹作为工作区）
- 设置与版本历史：`%APPDATA%\墨笺`
- 备份：`src/main/localnote-library.js` 生成的带日期快照目录，不含未保存的修改

## 已知限制

- 只维护 Windows x64；macOS / Linux / 移动端配置保留但未验证
- Word / EPUB 等导出需要本机安装 Pandoc
- 未签名安装包，首次运行会被 SmartScreen 拦一下
- 云同步、AI 等上游可选功能默认关闭

## 致谢

- 上游：[HorseMD](https://github.com/BND-1/horseMD) by 杨庭毅（MIT）
- 编辑器内核：[Milkdown](https://milkdown.dev/) / ProseMirror
- 主题灵感：Typora、WPS
