$WshShell = New-Object -ComObject WScript.Shell
$desktop = [Environment]::GetFolderPath('Desktop')
$currentDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$shortcutPath = Join-Path $desktop "Campus Issues App.lnk"

$shortcut = $WshShell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = Join-Path $currentDir "START_APP.bat"
$shortcut.WorkingDirectory = $currentDir
$shortcut.Description = "Campus Issue Reporting and Management System"
$shortcut.Save()

Write-Host "Desktop shortcut created at: $shortcutPath"
