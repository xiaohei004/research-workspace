# Research Workspace

[English](README.md) · **简体中文**

面向个人科研工作的 Windows 项目管理软件。把项目、子任务、实验进展、日程和本地文件放在同一个工作空间里。


**Windows x64 · 本地存储 · 无需注册 · AI 可选**

[使用指南](docs/guide.zh-CN.md) · [数据与隐私](docs/privacy.zh-CN.md) · [开发与贡献](CONTRIBUTING.zh-CN.md) · [更新记录](CHANGELOG.md)

![工作台，使用虚构的示例项目](docs/images/board.png)

## 下载与启动

打开本仓库的 **Releases**，下载最新版附件中以 `win-x64.zip` 结尾的压缩包。完整解压后运行 `Research Workspace.exe`。请保留同目录的其他文件。

推荐 Windows 11 x64。一次打开多个资源管理器标签页需要系统支持。发布包未做代码签名，可对照随版本发布的 SHA-256 校验值检查下载文件。GitHub 自动生成的 Source code 压缩包供开发使用。

## 切换语言

点击顶栏 **EN / 中**，或在设置里打开 **Language / 语言**。选择简体中文或 English 后点击「应用」或 **Apply**。新建资料库默认英文，旧版资料库首次升级保留中文。切换会重新加载界面并开始新的助手对话，请先保存草稿。项目、笔记、日程和文件夹名称保持原样。

## 一次典型的工作流程

1. 在工作台新建项目，选择已有文件夹，或由软件建立项目主目录。其他数据目录可以独立关联。
2. 在项目概览填写目标、交付物、里程碑，再新建子任务。任务页左侧整理当前状态和行动步骤，右侧按时间记录进展。
3. 在「日程」给一次工作单独起名，安排到某一天。一个长期任务可以拆到多天，完成当次安排不会结束原任务。
4. 在日历查看截止日、复查日和会议，补充当天备注。周末可以根据进展记录整理回顾。
5. 需要助手时可接入自己的兼容 API，或打开 Orbit 桌面秘书使用专注计时和提醒。

![任务与文件工作区](docs/images/task.png)

<details>
<summary>查看日程与月历</summary>

![四日日程](docs/images/schedule.png)

![日历和当天备注](docs/images/calendar.png)

</details>

## 文件和隐私

正式笔记是普通 Markdown 文件，双击用系统默认编辑器打开。关联文件保持原位置。管理数据和文件需要分别备份。

基础管理功能可以离线使用。使用 AI 时，授权范围内的记录会发送到你配置的服务。正式笔记正文默认关闭。项目修改需确认，询问空白日安排时可以自动新增可撤销的日程。详见[数据与隐私](docs/privacy.zh-CN.md)。

## 从源码运行

在 Windows x64 上安装 Node.js 22.12 或更高版本和 npm，在仓库根目录运行以下命令。

```powershell
npm ci
npm test
npm start
```

构建便携目录请运行 `npm run package`，产物在 `release` 下。开发时建议使用[独立数据目录](CONTRIBUTING.zh-CN.md)。

## 许可

本项目自有代码按 [MIT](LICENSE) 发布。主题和运行时的许可见[第三方声明](THIRD_PARTY_NOTICES.md)。
