# Create Desktop and Start Menu Shortcuts

Write-Host "Creating shortcuts..." -ForegroundColor Cyan

$desktopPath = [Environment]::GetFolderPath("Desktop")
$startMenuPath = [Environment]::GetFolderPath("StartMenu")
$appPath = "$env:PROGRAMFILES\Pointeuse"
$exePath = "$appPath\pointeuse.exe"
$iconPath = "$appPath\icon.ico"

try {
    # Create desktop shortcut
    $desktopShortcut = "$desktopPath\Pointeuse.lnk"
    $shell = New-Object -ComObject WScript.Shell
    $link = $shell.CreateShortcut($desktopShortcut)
    $link.TargetPath = $exePath
    $link.WorkingDirectory = $appPath
    $link.Description = "Pointeuse Attendance System"
    $link.IconLocation = $iconPath
    $link.Save()

    Write-Host "Desktop shortcut created successfully" -ForegroundColor Green

    # Create start menu shortcut
    $startMenuShortcut = "$startMenuPath\Pointeuse.lnk"
    $link2 = $shell.CreateShortcut($startMenuShortcut)
    $link2.TargetPath = $exePath
    $link2.WorkingDirectory = $appPath
    $link2.Description = "Pointeuse Attendance System"
    $link2.IconLocation = $iconPath
    $link2.Save()

    Write-Host "Start Menu shortcut created successfully" -ForegroundColor Green

} catch {
    Write-Host "Error creating shortcuts: $_" -ForegroundColor Red
    exit 1
}

Write-Host "Shortcut creation completed!" -ForegroundColor Green
exit 0
