# 参与开发

[English](CONTRIBUTING.md) · **简体中文**

修改界面请同时维护两种语言。静态标签在 `ui/i18n.js`，动态文案使用 `RWLang.pick`。不要翻译用户文本或改变内部状态值。

欢迎用 Issue 描述复现步骤和预期行为。提交改动时请说明测试环境和数据兼容性。界面改动请附使用虚构数据的截图。

## 本地开发

使用 Windows x64、Node.js 22.12+ 和 npm。首次安装依赖需要网络下载 Electron。在 PowerShell 中执行以下命令，使用独立的测试目录。

```powershell
npm ci
npm test
$env:RCC_DATA_DIR = Join-Path $PWD 'local-data'
New-Item -ItemType Directory -Force $env:RCC_DATA_DIR | Out-Null
npm start
```

测试覆盖管理数据、路径映射、提醒、AI 权限及日程。部分测试使用本机回环服务和 Windows 目录联接。请使用临时数据，避免提交真实截图和配置。

## 目录

- main.cjs、preload.cjs 管理桌面窗口与本地接口。
- core.cjs、upgrade.cjs 管理数据保存、文件关联及升级备份。
- ui/ 包含页面、样式、日程与桌宠交互。
- ai.cjs、ai-response.cjs、directory-metadata.cjs 处理模型请求、响应校验和目录信息。
- native/ 包含 Windows 文件夹标签页支持。tests/ 包含自动化测试。

## 构建

在干净的 Windows x64 工作目录运行 `npm run package`。发布前核对版本、许可、截图及依赖，测试打开项目、保存、重启和退出。将生成的整个目录压缩，附上 SHA-256。请勿把构建目录或本地数据提交到 Git。
