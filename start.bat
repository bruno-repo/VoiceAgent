@echo off
echo Starting Voice AI Assistant...
echo.

echo Installing dependencies...
call npm install
if %errorlevel% neq 0 (
    echo Failed to install root dependencies
    pause
    exit /b 1
)

echo Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo Failed to install backend dependencies
    pause
    exit /b 1
)

echo Installing frontend dependencies...
cd ../frontend
call npm install
if %errorlevel% neq 0 (
    echo Failed to install frontend dependencies
    pause
    exit /b 1
)

cd ..

echo.
echo All dependencies installed successfully!
echo.
echo To start the application:
echo 1. Copy env.example to .env and add your GROQ_API_KEY
echo 2. Run: npm run dev
echo.
echo The application will be available at:
echo - Frontend: http://localhost:5173
echo - Backend: http://localhost:3001
echo.
pause