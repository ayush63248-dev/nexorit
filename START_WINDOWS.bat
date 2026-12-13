@echo off
cd /d "%~dp0"
if exist ".venv-web\Scripts\python.exe" goto ready
where python >nul 2>nul
if errorlevel 1 goto launcher
python -m venv .venv-web
if not errorlevel 1 goto ready
:launcher
py -3 -m venv .venv-web
if errorlevel 1 goto fail
:ready
".venv-web\Scripts\python.exe" -c "import flask, openpyxl, scipy.optimize" >nul 2>nul
if errorlevel 1 ".venv-web\Scripts\python.exe" -m pip install -r day2-requirements.txt
if errorlevel 1 goto fail
".venv-web\Scripts\python.exe" day2_server.py
:fail
pause
