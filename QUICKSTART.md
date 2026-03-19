# Quick Start Guide

Get started with YouTube Video Query Assistant in 5 minutes!

## Prerequisites

- Python 3.8 or higher
- Chrome or Firefox browser
- Google Gemini API key ([Get one here](https://makersuite.google.com/app/apikey))

## Step 1: Setup Environment (2 minutes)

### Option A: Automatic Setup (Recommended)

**On macOS/Linux:**
```bash
# Make sure you have your Gemini API key ready
./start_backend.sh
```

**On Windows:**
```bash
start_backend.bat
```

The script will:
- Check for `.env` file (create one if missing)
- Create virtual environment
- Install dependencies
- Start the server

### Option B: Manual Setup

1. **Create `.env` file:**
   ```bash
   cp .env.example .env
   ```

2. **Add your Gemini API key to `.env`:**
   ```
   GOOGLE_API_KEY=your_actual_api_key_here
   ```

3. **Install dependencies:**
   ```bash
   cd backend
   python3 -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

4. **Start server:**
   ```bash
   python main.py
   ```

5. **Verify server is running:**
   - Open browser: http://127.0.0.1:8000/health
   - Should see: `{"status":"healthy"}`

## Step 2: Install Browser Extension (2 minutes)

### Chrome:

1. Open Chrome
2. Go to: `chrome://extensions/`
3. Enable "Developer mode" (top-right toggle)
4. Click "Load unpacked"
5. Select the `extension` folder from this project
6. Done! Extension icon appears in toolbar

### Firefox:

1. Open Firefox
2. Go to: `about:debugging#/runtime/this-firefox`
3. Click "Load Temporary Add-on"
4. Navigate to `extension` folder and select `manifest_firefox.json`
5. Done! (Note: Removed on browser restart)

## Step 3: Use It! (1 minute)

1. **Open any YouTube video**
   - Example: https://www.youtube.com/watch?v=Gfr50f6ZBvo

2. **Click the purple chat icon** (bottom-right corner)

3. **Click "Process Current Video"**
   - Wait 5-15 seconds for processing

4. **Ask questions!**
   - "What is this video about?"
   - "Can you summarize the main points?"
   - "What did they say about X?"

## Common Issues

### ❌ ".env file not found"
**Solution:** Create `.env` file and add your Gemini API key:
```bash
cp .env.example .env
# Then edit .env and add: GOOGLE_API_KEY=your_key
```

### ❌ "Backend offline"
**Solution:** Start the backend server:
```bash
./start_backend.sh  # or start_backend.bat on Windows
```

### ❌ Extension not showing on YouTube
**Solution:**
- Make sure you're on a video page (`/watch?v=...`)
- Refresh the page after installing extension
- Check if extension is enabled in browser extensions

### ❌ "No transcript available"
**Solution:**
- Video may not have captions
- Try clicking the language selector to see available languages
- Some videos (private/age-restricted) don't have transcripts

## What's Next?

- Read the full [README.md](README.md) for detailed documentation
- Check [API documentation](http://127.0.0.1:8000/docs) (when server is running)
- Customize the extension UI in `extension/widget.css`
- Adjust RAG parameters in `backend/rag_pipeline.py`

## Tips

- **Process multiple videos**: Open different YouTube tabs, process each separately
- **Switch between videos**: Use the dropdown to select which video to query
- **Clear cache**: Click "Clear Video" button when done with a video
- **Check backend status**: Click extension icon to see connection status

## Need Help?

- Check the [Troubleshooting](README.md#troubleshooting) section
- View API docs at: http://127.0.0.1:8000/docs
- Make sure backend is running and showing "healthy" status

---

**Enjoy querying your videos!** 🎥✨
