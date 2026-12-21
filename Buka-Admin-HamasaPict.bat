@echo off
title Hamasa.Pict Manager - Control Hub
color 0A
echo ===================================================================
echo   HAMASA.PICT MANAGER (PENGATUR BACKGROUND, JAM & SYNC WEB)
echo ===================================================================
echo Membuka dashboard pengatur di browser Anda...
timeout /t 2 /nobreak >nul
start "" "http://localhost:3001"
node scripts\admin-server.cjs
pause
