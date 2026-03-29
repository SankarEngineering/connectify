#!/bin/bash
set -e

PROJECT_ROOT="$(cd "$(dirname "$0")" && pwd)"
UI_DIR="$PROJECT_ROOT/src/ui/message"
STATIC_DIR="$PROJECT_ROOT/src/main/resources/static"

# Load nvm and use Node 24
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
nvm use 24

echo "📦 Building frontend..."
cd "$UI_DIR"
npm run build

echo "🗑️  Clearing old static files..."
rm -rf "$STATIC_DIR"/*

echo "📂 Copying build output to static folder..."
cp -r "$UI_DIR/dist/"* "$STATIC_DIR/"

echo "✅ Done! Frontend bundled into $STATIC_DIR"
