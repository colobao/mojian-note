# GitHub 上传说明（墨笺 · LocalNote Pro）

## 一、仓库里会有什么

`.gitignore` 已经排除了这些**不该上传**的东西（体积大 / 是产物 / 含隐私）：

| 排除项 | 原因 |
| --- | --- |
| `node_modules/` | 依赖，`npm ci` 可还原 |
| `out/`、`dist/`、`dist-*/`、`dist-mobile/` | 构建与打包产物（`墨笺.exe` 在 `dist\win-unpacked\`，约 300MB+） |
| `*.log`、`.probe-tmp/` | 构建日志与 UI 探测临时目录 |
| `%TEMP%\mj-media\*` | 测试实例用的临时 user-data 目录，本来就不在项目里 |
| `android/key.properties`、`*.keystore`、`*.jks` | 安卓签名，泄露等于别人能给你发假更新 |
| `test-articles/`、`.horsemd-video/`、`.agents/` | 本地测试素材与视频工程 |

源码 + 文档 + 测试脚本 + 图标资源大约 **几十 MB**，是能正常推到 GitHub 的量级。

## 二、首次推送（命令行）

在本目录（`D:\我的项目\7.墨笺笔记`）打开 PowerShell：

```powershell
git init -b main
git config user.name  "你的名字"
git config user.email "你的邮箱"

git add .
git commit -m "墨笺 0.18.6：纸与画布分层、属性面板、页面属性、音视频插入、快捷键补全"

# 先在 GitHub 网页上新建一个空仓库（不要勾 README / .gitignore / License）
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

之后日常提交：

```powershell
git add -A
git commit -m "说明这次改了什么"
git push
```

## 三、首次推送（GitHub CLI，可选）

装了 `gh` 的话更省事，一条命令建仓并推上去：

```powershell
gh auth login
gh repo create mojian --private --source=. --remote=origin --push
```

`--public` 换成公开仓库。私有 / 公开都不影响之后改。

## 四、安装包怎么发

`墨笺.exe` 不打进 git（GitHub 单文件 100MB 限制，且二进制进版本库会让仓库迅速膨胀）。
发 **Releases**：

1. `npm run dist:localnote` 重新打包
2. 把 `dist\win-unpacked\` 整个目录压成 `墨笺-0.18.6-win-x64.zip`
3. GitHub 仓库 → **Releases → Draft a new release** → 填 tag `v0.18.6` → 上传 zip → 发布

想自动构建，仓库里已有 `.github/workflows/localnote-windows.yml`（手动触发，产出 Windows artifact），
在 **Actions → 选中该工作流 → Run workflow** 即可。

## 五、上传前自检

- [ ] `git status` 里没有 `dist/`、`node_modules/`、`*.exe`、`*.log`
- [ ] 没有把含私人笔记的 `.md` 提上去（默认笔记库在 `%USERPROFILE%\墨笺\Notes`，不在此目录）
- [ ] `README.md` 里的截图路径存在（`docs/screenshots/`）
- [ ] `LICENSE` 保留上游版权行（MIT 要求）
- [ ] 提交信息写清楚了这次改动（后续可读性全靠它）

## 六、仓库首页建议配置

| 项 | 建议 |
| --- | --- |
| Description | 墨笺 · 本地优先的 Markdown 笔记本（Windows x64，基于 HorseMD） |
| Topics | `markdown` `editor` `electron` `notebook` `typora` `wps` `milkdown` `chinese` |
| License | MIT |
| Releases | 每个版本一个 tag `v0.x.y` + win-x64 zip |
