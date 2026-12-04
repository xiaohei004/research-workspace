# Contributing

**English** · [简体中文](CONTRIBUTING.zh-CN.md)

Describe the workflow, expected result, reproduction steps and Windows version. Use fictional data for screenshots. For changes, include test results and any implications for older libraries.

## Develop on Windows x64

Install Node.js 22.12+ and npm. The first install downloads Electron. Run in PowerShell from the repository root.

```powershell
npm ci
npm test
$env:RCC_DATA_DIR = Join-Path $PWD 'local-data'
New-Item -ItemType Directory -Force $env:RCC_DATA_DIR | Out-Null
npm start
```

Quit existing instances before starting. Tests use temporary data, local loopback services and Windows directory junctions.

- main.cjs and preload.cjs connect windows to local operations.
- core.cjs and upgrade.cjs handle persistence, folder references and backups.
- ui/ contains views, styles, scheduling and the companion. Maintain both languages. Use ui/i18n.js for static labels and RWLang.pick for dynamic text. Keep user content and stored identifiers intact.
- ai.cjs, ai-response.cjs and directory-metadata.cjs handle model requests, validation and directory metadata.
- native/ contains File Explorer integration. tests/ contains automated checks.

## Package

Run `npm run package` in a clean Windows x64 checkout. Check licenses, versions and screenshots. Exercise both languages, saving, reopening and quitting. Zip the entire version folder and publish a SHA-256 checksum. Keep build outputs, private libraries and settings out of Git. See [security reporting](SECURITY.md).
