#!/bin/bash

# Verification script for YouTube Video Query Assistant

echo "🔍 YouTube Video Query Assistant - Setup Verification"
echo "=================================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

ERRORS=0

# Check Python
echo "1. Checking Python..."
if command -v python3 &> /dev/null; then
    PYTHON_VERSION=$(python3 --version)
    echo -e "   ${GREEN}✓${NC} Python found: $PYTHON_VERSION"
else
    echo -e "   ${RED}✗${NC} Python 3 not found"
    ERRORS=$((ERRORS+1))
fi
echo ""

# Check project structure
echo "2. Checking project structure..."
REQUIRED_FILES=(
    "backend/main.py"
    "backend/rag_pipeline.py"
    "backend/requirements.txt"
    "extension/manifest.json"
    "extension/content.js"
    "extension/widget.css"
    "README.md"
    ".env.example"
)

for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo -e "   ${GREEN}✓${NC} $file"
    else
        echo -e "   ${RED}✗${NC} $file (missing)"
        ERRORS=$((ERRORS+1))
    fi
done
echo ""

# Check .env file
echo "3. Checking .env configuration..."
if [ -f ".env" ]; then
    if grep -q "GOOGLE_API_KEY=" .env && ! grep -q "your_gemini_api_key_here" .env; then
        echo -e "   ${GREEN}✓${NC} .env file exists with API key configured"
    else
        echo -e "   ${YELLOW}!${NC} .env file exists but API key may not be configured"
        echo "     Please ensure GOOGLE_API_KEY is set correctly"
    fi
else
    echo -e "   ${YELLOW}!${NC} .env file not found"
    echo "     Run: cp .env.example .env"
    echo "     Then add your Gemini API key"
fi
echo ""

# Check virtual environment
echo "4. Checking virtual environment..."
if [ -d "backend/venv" ] || [ -d ".venv" ]; then
    echo -e "   ${GREEN}✓${NC} Virtual environment found"
else
    echo -e "   ${YELLOW}!${NC} Virtual environment not found"
    echo "     Will be created when you run start_backend.sh"
fi
echo ""

# Check extension icons
echo "5. Checking extension icons..."
ICON_FILES=("extension/icons/icon16.png" "extension/icons/icon48.png" "extension/icons/icon128.png")
ICONS_EXIST=0
for icon in "${ICON_FILES[@]}"; do
    if [ -f "$icon" ]; then
        ICONS_EXIST=$((ICONS_EXIST+1))
    fi
done

if [ $ICONS_EXIST -eq 3 ]; then
    echo -e "   ${GREEN}✓${NC} All icon files present"
else
    echo -e "   ${YELLOW}!${NC} Some icon files missing ($ICONS_EXIST/3)"
    echo "     Extension will still work with placeholders"
fi
echo ""

# Check if backend is running
echo "6. Checking if backend is running..."
if curl -s http://127.0.0.1:8000/health > /dev/null 2>&1; then
    echo -e "   ${GREEN}✓${NC} Backend is running at http://127.0.0.1:8000"
else
    echo -e "   ${YELLOW}!${NC} Backend is not running"
    echo "     Start it with: ./start_backend.sh"
fi
echo ""

# Summary
echo "=================================================="
if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✓ Setup verification complete!${NC}"
    echo ""
    echo "Next steps:"
    echo "1. If .env is not configured, add your Gemini API key"
    echo "2. Start backend: ./start_backend.sh"
    echo "3. Load extension in Chrome/Firefox"
    echo "4. Open a YouTube video and start querying!"
else
    echo -e "${RED}✗ Found $ERRORS critical error(s)${NC}"
    echo "Please fix the errors above before proceeding."
fi
echo ""
