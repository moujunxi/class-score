@echo off
title 一键启动项目

echo 正在启动后端服务...
start "后端服务" cmd /k "cd /d %~dp0backend && npm run dev"

echo 正在启动前端服务...
start "前端服务" cmd /k "cd /d %~dp0frontend && npm run dev"

echo 所有服务已启动！请在新窗口中查看日志。
pause