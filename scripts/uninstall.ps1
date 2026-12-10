<#
.SYNOPSIS
  Cleanly uninstall GEngine: stop the app, run the NSIS uninstaller if the
  installer build is present, remove the portable exe, shortcuts, and all
  app data (saved config, memories, history in %APPDATA%\gengine-fluent).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\uninstall.ps1

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\uninstall.ps1 -WhatIf
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param()

$ErrorActionPreference = 'SilentlyContinue'

# 1. Stop the app if it is running (files below can't be removed otherwise).
Get-Process -Name 'GEngine' -ErrorAction SilentlyContinue | Stop-Process -Force

# 2. Installer build: run its uninstaller silently, then clean leftovers.
$uninstaller = Join-Path $env:LOCALAPPDATA 'Programs\GEngine\Uninstall GEngine.exe'
if (Test-Path $uninstaller) {
    if ($PSCmdlet.ShouldProcess($uninstaller, 'Run silent uninstaller')) {
        Start-Process $uninstaller -ArgumentList '/S' -Wait
    }
}

# 3. Portable build exe (the one-command install target).
$portable = Join-Path $env:LOCALAPPDATA 'GEngine.exe'
if ((Test-Path $portable) -and $PSCmdlet.ShouldProcess($portable, 'Remove portable exe')) {
    Remove-Item $portable -Force
}

# 4. Shortcuts an installer build may have created.
foreach ($lnk in @(
    (Join-Path ([Environment]::GetFolderPath('Desktop')) 'GEngine.lnk'),
    (Join-Path ([Environment]::GetFolderPath('Programs')) 'GEngine.lnk')
)) {
    if ((Test-Path $lnk) -and $PSCmdlet.ShouldProcess($lnk, 'Remove shortcut')) {
        Remove-Item $lnk -Force
    }
}

# 5. All app data: saved endpoint/token config, memories, conversation history.
$dataDir = Join-Path $env:APPDATA 'gengine-fluent'
if ((Test-Path $dataDir) -and $PSCmdlet.ShouldProcess($dataDir, 'Remove app data (config, memories, history)')) {
    Remove-Item $dataDir -Recurse -Force
}

Write-Output 'GEngine uninstall complete.'
