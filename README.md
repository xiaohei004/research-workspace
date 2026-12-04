# Research Workspace

**English** · [简体中文](README.zh-CN.md)

A Windows desktop planner for individual researchers. Pick a task for today, record what changed, and reopen the notes and files you used last time. Projects can span several local folders.

**Windows x64 · Local storage · No account required · Optional AI**

[User guide](docs/guide.md) · [Data and privacy](docs/privacy.md) · [Contributing](CONTRIBUTING.md) · [Changes](CHANGELOG.md)

![Dashboard with a sample research project](docs/images/board-en.png)

## Download

Open **Releases** on the GitHub repository and download the attachment ending in `win-x64.zip`. Extract the entire folder and run **Research Workspace.exe**. Keep its companion files together. The automatic Source code downloads are for developers.

Windows 11 x64 is recommended for File Explorer tabs. The portable build is unsigned. You can compare the downloaded archive with the SHA-256 checksum published alongside it.

## Choose a language

Select **EN / 中** in the toolbar or **Language / 语言** in Settings. Choose English or 简体中文 and select **Apply**. New libraries start in English. Older libraries without a preference open in Chinese. Save drafts first. Switching reloads the interface and starts a new assistant conversation. Your project text and existing folder names stay as written.

## A day in the workspace

1. Create a project on the dashboard. Choose a main folder and link any other folders you use.
2. Set goals, deliverables and milestones in the overview. Add a task, break it into steps, and log progress alongside the files.
3. Schedule one session for today. Give it a specific name and duration. Checking it off leaves the underlying task open.
4. Check deadlines and review dates on the calendar. Add a daily note, then use progress entries in weekly and monthly reviews.
5. Optionally connect a compatible model, or use Orbit for focus sessions and reminders.

![Task steps, progress history and local files](docs/images/task-en.png)

<details>
<summary>Four-day schedule and monthly calendar</summary>

![Schedule](docs/images/schedule-en.png)

![Calendar](docs/images/calendar-en.png)

</details>

## Files and privacy

Double-click a Markdown note to open it in your default editor. Linked files stay in place. Back up the library and the actual project folders separately.

Core planning works offline. AI requests can send records to your chosen provider. Reading Markdown bodies is off by default. Review project edits before applying them. Asking what to do on an empty day can add reversible schedule entries. Check [data and privacy](docs/privacy.md) before connecting a provider.

## Run from source

On Windows x64 with Node.js 22.12+ and npm, run these commands from the repository root. For development, use a [separate test library](CONTRIBUTING.md).

```powershell
npm ci
npm test
npm start
```

Run `npm run package` to create a portable Windows folder under `release`.

## License

Original code is available under [MIT](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for theme and runtime credits.
