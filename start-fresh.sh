#!/bin/bash

echo "🧹 Clearing all caches for fresh start..."

# Clear npm cache
npm cache clean --force

# Clear node modules cache
if [ -d "node_modules/.cache" ]; then
    echo "🗑️ Clearing node_modules cache..."
    rm -rf "node_modules/.cache"
fi

# Clear build cache
if [ -d "build" ]; then
    echo "🗑️ Clearing build cache..."
    rm -rf "build"
fi

# Clear temporary files
if [ -d ".tmp" ]; then
    rm -rf ".tmp"
fi

echo "✅ Cache clearing complete!"
echo "🚀 Starting fresh React app..."

npm start