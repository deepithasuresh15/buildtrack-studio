@echo off
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Open-BuildTrack-Chrome.ps1" %*
if errorlevel 1 pause

