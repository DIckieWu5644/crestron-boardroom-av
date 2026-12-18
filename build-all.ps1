<#
.SYNOPSIS
    One-click build, test, and package script for CrestronBoardroomAV (4-Series C# .cpz + CH5 HTML5 .ch5z).
#>
$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$CSharpDir = Join-Path $RootDir "csharp"
$Html5Dir = Join-Path $RootDir "html5"
$ReleaseDir = Join-Path $RootDir "release"

New-Item -ItemType Directory -Force -Path $ReleaseDir | Out-Null

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " [1/4] Building Crestron 4-Series C# SIMPL# Pro Solution" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Push-Location $CSharpDir
dotnet build BoardroomAV.sln -c Release
if ($LASTEXITCODE -ne 0) { throw "C# build failed." }

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host " [2/4] Running C# Unit Tests (xUnit)" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
dotnet test BoardroomAV.Tests\BoardroomAV.Tests.csproj -c Release --no-build --verbosity minimal
if ($LASTEXITCODE -ne 0) { throw "C# tests failed." }
Pop-Location

Copy-Item (Join-Path $CSharpDir "BoardroomAV.Program\bin\Release\net6.0\BoardroomAV.cpz") `
          (Join-Path $ReleaseDir "BoardroomAV_net6.cpz") -Force
Copy-Item (Join-Path $CSharpDir "BoardroomAV.Program\bin\Release\net472\BoardroomAV.cpz") `
          (Join-Path $ReleaseDir "BoardroomAV_net472.cpz") -Force

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host " [3/4] Building CH5 HTML5 Touch UI (Vite Production Bundle)" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Push-Location $Html5Dir
if (-not (Test-Path "node_modules")) {
    npm install
    if ($LASTEXITCODE -ne 0) { throw "npm install failed." }
}
npm run build
if ($LASTEXITCODE -ne 0) { throw "HTML5 Vite build failed." }

Write-Host "`n============================================================" -ForegroundColor Cyan
Write-Host " [4/4] Packaging Official Crestron .ch5z Archive (ch5-cli)" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
ch5-cli archive -p BoardroomAV -d dist -o $ReleaseDir
if ($LASTEXITCODE -ne 0) { throw "ch5-cli archive failed." }
Pop-Location

Write-Host "`n============================================================" -ForegroundColor Green
Write-Host " BUILD COMPLETE! Ready-to-load artifacts in release\ :" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Get-ChildItem $ReleaseDir -File | Format-Table Name, @{Name="Size (KB)";Expression={[math]::Round($_.Length/1KB,1)}}, LastWriteTime -AutoSize
