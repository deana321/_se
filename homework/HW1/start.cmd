@echo off
python -B "%~dp0app.py" --open
if errorlevel 1 pause
