# build.ps1 — Recipient Domain Checker v2.0
# Usage: Open PowerShell in D:\Thunderbird_CC_Restriction and run .\build.ps1

$folder  = "D:\Thunderbird_CC_Restriction"
$zipPath = "$folder\recipient-domain-checker.zip"
$xpiPath = "$folder\recipient-domain-checker.xpi"

Write-Host ""
Write-Host "Building Recipient Domain Checker v2.0..." -ForegroundColor Cyan

# Remove old files if they exist
if (Test-Path $zipPath) { Remove-Item $zipPath }
if (Test-Path $xpiPath) { Remove-Item $xpiPath }

# Package manifest.json and background.js into zip
Compress-Archive -Path "$folder\manifest.json", "$folder\background.js" -DestinationPath $zipPath

# Rename .zip to .xpi
Rename-Item $zipPath $xpiPath

Write-Host ""
Write-Host "✅ Done! recipient-domain-checker.xpi created at:" -ForegroundColor Green
Write-Host "   $xpiPath" -ForegroundColor White
Write-Host ""
Write-Host "Install in Thunderbird:" -ForegroundColor Cyan
Write-Host "  1. Tools -> Add-ons and Themes"
Write-Host "  2. Click the Gear icon -> Install Add-on From File..."
Write-Host "  3. Select: $xpiPath"
Write-Host "  4. Click Add"
Write-Host ""
