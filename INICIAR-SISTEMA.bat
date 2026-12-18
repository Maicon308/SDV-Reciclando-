@echo off
setlocal
title SDV Reciclando - Iniciar sistema
echo Iniciando o sistema SDV Reciclando...
echo.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\dev.ps1" -OpenBrowser
if errorlevel 1 (
    echo.
    echo Nao foi possivel iniciar o sistema. Confira a mensagem acima.
    echo Os logs ficam na pasta .local do projeto.
    pause
    exit /b 1
)
endlocal
exit /b 0
