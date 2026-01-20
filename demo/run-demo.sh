#!/bin/bash

echo "🚀 Runtime Coverage Agent - Interactive Demo"
echo "=========================================="
echo ""

# Check if Node.js is available
if ! command -v node &> /dev/null; then
    echo "❌ Error: Node.js is not installed or not in PATH"
    echo "Please install Node.js 18+ and try again"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | sed 's/v//')
REQUIRED_VERSION="18.0.0"

if ! [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" = "$REQUIRED_VERSION" ]; then
    echo "❌ Error: Node.js $NODE_VERSION is too old. Please upgrade to Node.js 18+"
    exit 1
fi

# Check if we're in the demo directory
if [ ! -f "package.json" ] || [ ! -d "src" ]; then
    echo "❌ Error: Please run this script from the demo directory"
    echo "Usage: cd demo && ./run-demo.sh"
    exit 1
fi

# Check if ports are available
if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null ; then
    echo "❌ Error: Port 3000 is already in use"
    echo "Please stop the service using port 3000 and try again"
    exit 1
fi

if lsof -Pi :3002 -sTCP:LISTEN -t >/dev/null ; then
    echo "⚠️  Warning: Port 3002 is already in use (coverage dashboard)"
    echo "The coverage dashboard may not be available"
fi

echo "📦 Checking dependencies..."
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    if ! npm install; then
        echo "❌ Error: Failed to install dependencies"
        exit 1
    fi
else
    echo "✅ Dependencies already installed"
fi

echo ""
echo "🔨 Building the demo..."
if ! npm run build; then
    echo "❌ Error: Failed to build the demo"
    exit 1
fi

echo ""
echo "🔨 Building the agent..."
cd ..
if [ ! -f "dist/index.js" ]; then
    echo "🔨 Building agent from source..."
    if ! npm run build; then
        echo "❌ Error: Failed to build the agent"
        exit 1
    fi
else
    echo "✅ Agent already built"
fi
cd demo

echo ""
echo "🎯 Starting independent demo with coverage agent..."
echo ""
echo "🌐 Demo Web UI:         http://localhost:3000 (independent)"
echo "📊 Coverage Dashboard:  http://localhost:3002/dashboard (optional)"
echo "🔍 Demo Health Check:   http://localhost:3000/health"
echo ""
echo "Note: Demo works independently - coverage dashboard is optional"
echo "Press Ctrl+C to stop the demo"
echo ""

npm run start:web-with-coverage