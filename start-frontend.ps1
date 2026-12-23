# Starts the React app on http://localhost:5173 (start the backend first)
Set-Location "$PSScriptRoot\frontend"
if (-not (Test-Path "node_modules")) { npm install }
npm run dev
