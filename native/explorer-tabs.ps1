$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class ExplorerTabsNative {
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr hwnd, StringBuilder text, int count);
  [DllImport("user32.dll", SetLastError=true)] public static extern bool PostMessage(IntPtr hwnd, uint message, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hwnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hwnd, int command);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
  public static bool IsExplorer(IntPtr hwnd) {var name=new StringBuilder(128);GetClassName(hwnd,name,128);return IsWindow(hwnd)&&name.ToString()=="CabinetWClass";}
}
'@
function Get-Views {
  $result = @()
  foreach ($view in $script:shell.Windows()) {
    try {
      $handle = [long]$view.HWND
      if (-not [ExplorerTabsNative]::IsExplorer([IntPtr]$handle)) { continue }
      $pointer = [Runtime.InteropServices.Marshal]::GetIUnknownForObject($view)
      try { $identity = $pointer.ToInt64().ToString() } finally { [void][Runtime.InteropServices.Marshal]::Release($pointer) }
      $folderPath = ''
      try { $folderPath = [string]$view.Document.Folder.Self.Path } catch {}
      $result += [PSCustomObject]@{ Window=$view; Handle=$handle; Identity=$identity; Path=$folderPath }
    } catch {}
  }
  return $result
}
function Same-Path($left,$right) {
  if (-not $left -or -not $right) { return $false }
  return [string]::Equals($left.TrimEnd('\','/'),$right.TrimEnd('\','/'),[StringComparison]::OrdinalIgnoreCase)
}
function MessageForLanguage($zh, $en) {
  if ($request.language -eq "en") { return $en }
  return $zh
}
try {
  $request = [Console]::In.ReadToEnd() | ConvertFrom-Json
  $paths = @($request.folders | ForEach-Object { [string]$_.path })
  if ($paths.Count -eq 0) { throw (MessageForLanguage '没有可打开的文件夹' 'No folders to open.') }
  $build = [int](Get-ItemProperty -LiteralPath 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion').CurrentBuildNumber
  if ($build -lt 22621) { throw (MessageForLanguage '当前系统的资源管理器不支持标签页；可使用各目录旁的“打开”按钮。' 'Explorer tabs are unavailable. Open each folder separately.') }
  $script:shell = New-Object -ComObject Shell.Application
  $views = @(Get-Views)
  $targetHandle = [long]$request.windowHandle
  $owned = @($views | Where-Object { $_.Handle -eq $targetHandle })
  if ($targetHandle -eq 0 -or $owned.Count -eq 0 -or -not (@($owned | Where-Object { Same-Path $_.Path $paths[0] }).Count)) {
    $beforeHandles = @($views | ForEach-Object { $_.Handle } | Select-Object -Unique)
    # All paths are supplied as JSON data, never executable command text.
    $argument = '/n,"' + $paths[0] + '"'
    Start-Process -FilePath (Join-Path $env:SystemRoot 'explorer.exe') -ArgumentList $argument
    $rootView = $null
    $until = [DateTime]::UtcNow.AddSeconds(12)
    do {
      Start-Sleep -Milliseconds 150
      $views = @(Get-Views)
      $matching = @($views | Where-Object { Same-Path $_.Path $paths[0] })
      $rootView = $matching | Where-Object { $_.Handle -notin $beforeHandles } | Select-Object -First 1
      if (-not $rootView -and $matching.Count) { $rootView = $matching[0] }
    } while (-not $rootView -and [DateTime]::UtcNow -lt $until)
    if (-not $rootView) { throw (MessageForLanguage '主文件夹已请求打开，但未能识别资源管理器窗口，请稍后重试。' 'Could not identify the Explorer window. Please retry.') }
    $targetHandle = [long]$rootView.Handle
  }
  $opened = @()
  foreach ($folderPath in $paths) {
    $views = @(Get-Views | Where-Object { $_.Handle -eq $targetHandle })
    if (@($views | Where-Object { Same-Path $_.Path $folderPath }).Count) { $opened += $folderPath; continue }
    if (-not [ExplorerTabsNative]::IsExplorer([IntPtr]$targetHandle)) { throw (MessageForLanguage '资源管理器窗口已关闭，停止打开后续文件夹。' 'Explorer closed. No further folders were opened.') }
    $beforeIds = @($views | ForEach-Object { $_.Identity })
    # Windows 11 Explorer's New Tab command. Verify a new view before navigation;
    # if unsupported, leave existing tabs intact and report a compatibility error.
    if (-not [ExplorerTabsNative]::PostMessage([IntPtr]$targetHandle,0x0111,[IntPtr]0xA21B,[IntPtr]::Zero)) { throw (MessageForLanguage '未能请求创建资源管理器标签页。' 'Could not request a new Explorer tab.') }
    $tab = $null
    $until = [DateTime]::UtcNow.AddSeconds(7)
    do {
      Start-Sleep -Milliseconds 100
      $tab = Get-Views | Where-Object { $_.Handle -eq $targetHandle -and $_.Identity -notin $beforeIds } | Select-Object -First 1
    } while (-not $tab -and [DateTime]::UtcNow -lt $until)
    if (-not $tab) { throw (MessageForLanguage '当前资源管理器未能创建新标签页。已打开的目录会保留；可用各文件夹旁的“打开”按钮继续。' 'Could not create another tab. Open the remaining folders separately.') }
    $tab.Window.Navigate2($folderPath)
    $until = [DateTime]::UtcNow.AddSeconds(8)
    do {
      Start-Sleep -Milliseconds 120
      $arrived = @(Get-Views | Where-Object { $_.Handle -eq $targetHandle -and (Same-Path $_.Path $folderPath) })
    } while (-not $arrived.Count -and [DateTime]::UtcNow -lt $until)
    if (-not $arrived.Count) { throw ((MessageForLanguage '新标签页未能打开：' 'Could not open a tab for ') + $folderPath) }
    $opened += $folderPath
  }
  [void][ExplorerTabsNative]::ShowWindow([IntPtr]$targetHandle,9)
  [void][ExplorerTabsNative]::SetForegroundWindow([IntPtr]$targetHandle)
  [Console]::WriteLine((@{ windowHandle=$targetHandle; paths=$opened; count=$opened.Count } | ConvertTo-Json -Compress))
} catch {
  [Console]::WriteLine((@{ error=$_.Exception.Message } | ConvertTo-Json -Compress))
  exit 1
}
