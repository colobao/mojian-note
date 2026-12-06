# LocalNote Pro · Windows x64 二次开发版

上游基线：HorseMD 0.14.8，用户上传的 horseMD-main.zip（509617af7db430f15d16d5822d1e09093514e24e）。原始 MIT 许可证和作者版权保留。本项目为独立衍生项目，不是 Typora 原版，也不是 HorseMD 官方发行版。上游 README、文档、编辑器内核、测试、主题均保留以便维护。

## 一键启动（第一次需要联网构建）

1. 解压整个 ZIP 到独立目录，例如 `D:\LocalNotePro`，不要直接在压缩包内运行。
2. 如果电脑还没有 Node.js LTS（建议 22.x 或更新的受支持 LTS），双击 `Install-Node.bat`，按提示确认安装。也可从 https://nodejs.org/ 安装。完成后关闭旧命令窗口。已有 Node.js 20+ 和 npm 时可以直接进入下一步。
3. 双击 `Start.bat`。首次会使用锁定依赖 `npm ci`，执行新增功能测试，构建 Windows x64 Electron 应用，然后打开它。需要网络连接下载 npm 依赖、Electron 和打包工具；不需要 GitHub 账户。
4. 后续双击 `Start.bat` 会直接运行 `dist\win-unpacked\墨笺.exe`，不再安装依赖或重新构建。也可直接打开 EXE；不要单独搬走 EXE，整个 `win-unpacked` 文件夹是完整运行目录。
5. 要修改源代码后重建，请先正常退出软件，再双击 `Build-Windows.bat`。构建失败时查看项目根目录 `build-windows.log`，不要删除笔记目录。

首次构建不是免联网安装包：本交付为已修改的源工程。当前环境无法访问 npm registry（EAI_AGAIN），无法完成真实 Electron 打包及 Windows 实机验证。后续运行不需要 Node.js；核心编辑使用本地资源，但外部图片、云同步、AI 等上游可选功能仍可能需要联网。请勿将其视为网络隔离沙箱。

## 使用

- 默认笔记库：`%USERPROFILE%\墨笺\Notes`（也可使用上游的打开文件夹功能，任意添加已有笔记目录）。
- 左侧活动栏：库 = 打开默认笔记库；日 = 今日笔记；模 = 学习/会议/科研/工作模板；备 = 备份已保存文件。欢迎页提供同样的操作。
- 每日笔记按本机日期建立，重复打开不会覆盖内容。
- 默认已保存文件停止编辑约 3 秒后自动保存。首次新建未命名文档仍需 Ctrl+S；冲突、异常或图片归档仍按原编辑器安全规则处理。
- 备份前先保存所有文档。选择源目录与备份存放目录后，会新建带日期的独立快照文件夹，复制普通文件及附件，跳过符号链接，不覆盖原目录。备份仅包含磁盘上的文件，不包含尚未保存的修改，也不是原子文件系统快照。恢复时建议把备份作为新工作区打开，再按需复制文件。应用内部的版本历史与设置另存在 `%APPDATA%\墨笺`，不属于笔记目录备份。
- 禁用上游自动/手动更新，防止官方安装包覆盖衍生版。设置页中上游更新检查可能显示失败，这是有意设计。云同步默认关闭，仍可由用户主动配置。上游品牌及功能说明部分保留，不代表官方授权。
- Word、EPUB 等导出仍需本机 Pandoc；PDF、HTML 使用上游导出功能。

## 修改与测试

新增 `src/main/localnote-library.js`、`src/main/localnote-updater.js`；修改 main/preload IPC、欢迎页、活动栏、应用标题、默认语言和保存设置、构建配置。保留上游文件格式、编辑器内核、源文保真、同步冲突保护、全局搜索、历史版本、主题和导出代码。原自动发布工作流移至 `docs/upstream-workflows`，避免误发布到上游。提供手动触发的 `.github/workflows/localnote-windows.yml`（Windows x64 构建 artifact）。

实际验证：`node scripts/test-localnote-library.mjs` 通过（日期、每日笔记重复打开不覆盖、四模板、唯一文件名、附件复制、备份重复运行、禁止嵌套备份、Linux 符号链接跳过、禁用上游更新）；`node scripts/test-global-search.mjs` 17 项通过；新增/修改的普通 JS 模块 `node --check` 通过；package-lock 与 package.json 依赖声明一致。上游历史版本测试需要未安装的 node-diff3，无法运行。未进行 Electron UI、JSX 编译、Windows 启动、导出或全部功能回归测试；未实现完整双向链接、标签索引、Typora 所有语法/操作逐项一致，也没有捆绑 Pandoc。建议先用副本笔记验证再迁移正式资料。
