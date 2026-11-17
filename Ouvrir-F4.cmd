@echo off
cd /d "%~dp0"
set "F4_NODE=node"
where node >nul 2>nul
if errorlevel 1 set "F4_NODE=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1112-737-0_26.1112.737.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
"%F4_NODE%" scripts\open-f4.cjs 18085
pause
