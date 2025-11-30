@echo off
echo 🧹 Clearing all caches for fresh start...

REM Clear npm cache
npm cache clean --force

REM Clear node modules cache
if exist "node_modules\.cache" (
    echo 🗑️ Clearing node_modules cache...
    rmdir /s /q "node_modules\.cache"
)

REM Clear build cache
if exist "build" (
    echo 🗑️ Clearing build cache...
    rmdir /s /q "build"
)

REM Clear temporary files
if exist ".tmp" (
    rmdir /s /q ".tmp"
)

echo ✅ Cache clearing complete!
echo 🚀 Starting fresh React app...

npm start