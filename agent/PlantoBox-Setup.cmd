@echo off
rem PlantoBox - set up cameras again (camera IP / password / which app camera)
chcp 65001 >nul
title PlantoBox Camera Setup
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows\start.ps1" --setup
pause
