#!/bin/bash
set -e

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
UI_DIR="$PROJECT_ROOT/src/ui/message"
STATIC_DIR="$PROJECT_ROOT/src/main/resources/static"
mkdir -p $STATIC_DIR
# Load nvm if available (local dev), otherwise use system node
export NVM_DIR="$HOME/.nvm"
if [ -s "$NVM_DIR/nvm.sh" ]; then
    . "$NVM_DIR/nvm.sh"
    nvm use 24
fi

echo "📦 Building frontend..."
cd "$UI_DIR"
npm install
npm run build

echo "🗑️  Clearing old static files..."
rm -rf "$STATIC_DIR"/*

echo "📂 Copying build output to static folder..."
cp -r "$UI_DIR/dist/"* "$STATIC_DIR/"

echo "✅ Done! Frontend bundled into $STATIC_DIR"
