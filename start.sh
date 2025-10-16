#!/bin/bash

echo "Starting Voice AI Assistant..."
echo

echo "Installing dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "Failed to install root dependencies"
    exit 1
fi

echo "Installing backend dependencies..."
cd backend
npm install
if [ $? -ne 0 ]; then
    echo "Failed to install backend dependencies"
    exit 1
fi

echo "Installing frontend dependencies..."
cd ../frontend
npm install
if [ $? -ne 0 ]; then
    echo "Failed to install frontend dependencies"
    exit 1
fi

cd ..

echo
echo "All dependencies installed successfully!"
echo
echo "To start the application:"
echo "1. Copy env.example to .env and add your GROQ_API_KEY"
echo "2. Run: npm run dev"
echo
echo "The application will be available at:"
echo "- Frontend: http://localhost:5173"
echo "- Backend: http://localhost:3001"
echo