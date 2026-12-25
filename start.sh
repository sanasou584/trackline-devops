#!/bin/bash
set -e

echo "==> Installing frontend dependencies..."
cd frontend
npm ci

echo "==> Building frontend..."
# Use relative API path so frontend and backend share the same origin
VITE_API_URL=/api npm run build

echo "==> Copying frontend build to backend/public..."
cd ..
rm -rf backend/public
cp -r frontend/dist backend/public

echo "==> Installing backend dependencies..."
cd backend
npm ci

echo "==> Starting server..."
node src/server.js
