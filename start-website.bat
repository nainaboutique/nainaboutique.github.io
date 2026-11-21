@echo off
title Naina Boutique Local Server
color 0E
echo =============================================================
echo   Starting Naina Boutique Local Server...
echo =============================================================
node server.js
if %errorlevel% neq 0 (
  echo.
  echo Server stopped or error occurred.
  pause
)
