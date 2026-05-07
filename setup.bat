@echo off
title Instalacion Servidor VPI - WhatsApp Bridge
echo ============================================
echo  Servidor VPI - Instalacion automatica
echo  Puente WhatsApp ^<-> n8n para agente IA
echo ============================================
echo.

:: ── 1. Verificar/Instalar Node.js ──────────────────────────────────────────
echo [1/4] Verificando Node.js...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [!] Node.js no encontrado. Descargando e instalando...
    echo     Descargando desde https://nodejs.org...
    powershell -Command "& {Invoke-WebRequest -Uri 'https://nodejs.org/dist/v22.14.0/node-v22.14.0-x64.msi' -OutFile '%TEMP%\node-installer.msi'}"
    if exist "%TEMP%\node-installer.msi" (
        echo     Instalando Node.js (esto puede tardar unos segundos)...
        start /wait msiexec /i "%TEMP%\node-installer.msi" /quiet /norestart
        del "%TEMP%\node-installer.msi"
        echo [OK] Node.js instalado.
    ) else (
        echo [ERROR] No se pudo descargar Node.js.
        echo        Descargalo manualmente de: https://nodejs.org
        pause
        exit /b 1
    )
) else (
    node --version
    echo [OK] Node.js encontrado.
)

:: ── 2. Verificar/Instalar PM2 ──────────────────────────────────────────────
echo [2/4] Verificando PM2...
where pm2 >nul 2>&1
if %errorlevel% neq 0 (
    echo [!] PM2 no encontrado. Instalando globalmente...
    npm install -g pm2
    if %errorlevel% neq 0 (
        echo [ERROR] No se pudo instalar PM2.
        pause
        exit /b 1
    )
    echo [OK] PM2 instalado.
) else (
    pm2 --version
    echo [OK] PM2 encontrado.
)

:: ── 3. Instalar dependencias del proyecto ──────────────────────────────────
echo [3/4] Instalando dependencias del proyecto...
cd /d "%~dp0"
call npm install
if %errorlevel% neq 0 (
    echo [ERROR] Fallo al instalar dependencias.
    pause
    exit /b 1
)
echo [OK] Dependencias instaladas.

:: ── 4. Verificar .env ──────────────────────────────────────────────────────
echo [4/4] Verificando archivo .env...
if not exist ".env" (
    echo [!] No se encontro .env. Creando desde .env.example...
    copy .env.example .env
    echo.
    echo  ************************************************************
    echo  *   IMPORTANTE: Abre el archivo .env y configura:          *
    echo  *   N8N_WEBHOOK_URL = https://tu-dominio.cloudflared.com/  *
    echo  *                     webhook/whatsapp                     *
    echo  ************************************************************
    echo.
) else (
    echo [OK] .env encontrado.
)

echo.
echo ============================================
echo  Instalacion completada.
echo ============================================
echo.
echo  Proximos pasos:
echo   1. Edita el archivo .env con tu N8N_WEBHOOK_URL
echo   2. Ejecuta: pm2 start ecosystem.config.js
echo   3. Escanea el QR con tu WhatsApp
echo   4. Verifica: http://localhost:3000/health
echo.
echo  Para ver logs: pm2 logs servidor-vpi
echo  Para detener:  pm2 stop servidor-vpi
echo.
pause
