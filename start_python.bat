@echo off
echo Starting PhishGuard Nexus Python Backend...
cd backend-py
venv\Scripts\activate.bat && python main.py
pause
