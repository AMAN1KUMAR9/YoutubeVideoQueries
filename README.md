# YouTube Video Query Assistant

A browser extension powered by Google Gemini that lets you ask questions about YouTube videos using AI-powered RAG (Retrieval Augmented Generation).

## Features

- **Multi-video support**: Process and query multiple videos simultaneously
- **Hybrid language detection**: Auto-detect transcript language with manual override
- **Floating chat widget**: Non-intrusive interface on YouTube pages
- **Context-aware answers**: RAG pipeline ensures accurate responses from video content
- **Chat history**: Maintains conversation history per video
- **Chrome & Firefox support**: Works on both major browsers

## Architecture

```
┌─────────────────┐         ┌──────────────────┐         ┌────────────────┐
│  Browser Ext    │────────▶│  FastAPI Backend │────────▶│  Google Gemini │
│  (Frontend)     │◀────────│  (Python)        │◀────────│  (LLM/Embed)   │
└─────────────────┘         └──────────────────┘         └────────────────┘
     │                             │
     │                             │
     ▼                             ▼
YouTube Page              FAISS Vector Store
                          (In-Memory Cache)
```

## Project Structure

```
YoutubeVideoQueries/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── rag_pipeline.py      # RAG logic with Gemini
│   └── requirements.txt     # Python dependencies
├── extension/
│   ├── manifest.json        # Chrome manifest
│   ├── manifest_firefox.json # Firefox manifest
│   ├── content.js           # Video detection & widget injection
│   ├── background.js        # Badge updates & notifications
│   ├── widget.css           # Floating widget styles
│   ├── popup.html/js        # Extension toolbar popup
│   └── icons/               # Extension icons
└── .env                     # API keys (not committed)
```

## Setup Instructions

### 1. Backend Setup

#### Prerequisites
- Python 3.8+
- Google Gemini API key

#### Steps

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create and activate virtual environment:**
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Create `.env` file in project root:**
   ```bash
   cd ..
   touch .env
   ```

5. **Add your Gemini API key to `.env`:**
   ```
   GOOGLE_API_KEY=your_gemini_api_key_here
   ```

   Get your API key from: https://makersuite.google.com/app/apikey

6. **Start the FastAPI server:**
   ```bash
   cd backend
   python main.py
   ```

   Server will run at `http://127.0.0.1:8000`

   You can test it by visiting: `http://127.0.0.1:8000/health`

### 2. Extension Setup

#### For Chrome:

1. **Open Chrome and navigate to:**
   ```
   chrome://extensions/
   ```

2. **Enable "Developer mode"** (toggle in top-right)

3. **Click "Load unpacked"**

4. **Select the `extension` folder** from this project

5. **The extension icon should appear** in your toolbar

#### For Firefox:

1. **Open Firefox and navigate to:**
   ```
   about:debugging#/runtime/this-firefox
   ```

2. **Click "Load Temporary Add-on"**

3. **Navigate to the `extension` folder** and select `manifest_firefox.json`

4. **The extension will be loaded** (note: temporary add-ons are removed on browser restart)

#### For permanent Firefox installation:
You'll need to sign the extension through Mozilla Add-ons. See: https://extensionworkshop.com/documentation/publish/

### 3. Custom Icons (Optional)

The extension comes with placeholder icons. To create custom icons:

1. Open `extension/icons/create_icons.html` in a browser
2. Click the download links to save custom icons
3. Or replace `icon16.png`, `icon48.png`, `icon128.png` with your own designs

## Usage

### Step 1: Start the Backend
```bash
cd backend
source venv/bin/activate  # If not already activated
python main.py
```

### Step 2: Open a YouTube Video
Navigate to any YouTube video, e.g., `https://www.youtube.com/watch?v=VIDEO_ID`

### Step 3: Use the Extension

1. **Click the floating chat icon** in the bottom-right corner
2. **Click "Process Current Video"** to fetch and analyze the transcript
3. **Wait for processing** (5-15 seconds depending on video length)
4. **Ask questions** about the video content!

### Multi-Video Usage

- Open multiple YouTube videos in different tabs
- Process each video separately
- Use the dropdown to **select which video** you want to query
- Each video maintains its own **chat history**
- Click **"Clear Video"** to remove a video from cache

### Language Selection

- Extension tries English by default
- If not available, you'll see available languages
- Select your preferred language and click "Process"

## API Endpoints

The FastAPI backend provides these endpoints:

- `GET /health` - Health check
- `GET /available-languages/{video_id}` - List available transcript languages
- `POST /process-video` - Process video transcript and create embeddings
- `POST /ask-question` - Ask a question about a cached video
- `GET /cached-videos` - List all cached videos
- `DELETE /clear-cache/{video_id}` - Clear specific video cache
- `DELETE /clear-all-cache` - Clear all cached videos

## Configuration

### Backend Configuration

Edit `backend/main.py` to change:
- Host/port: `uvicorn.run(app, host="127.0.0.1", port=8000)`
- CORS origins: `allow_origins=["*"]`

Edit `backend/rag_pipeline.py` to change:
- Chunk size: `chunk_size=1000`
- Chunk overlap: `chunk_overlap=200`
- Gemini model: `model="gemini-1.5-flash"`
- Embedding model: `model="models/embedding-001"`
- Retrieval count: `search_kwargs={"k": 4}`

### Extension Configuration

Edit `extension/content.js` to change:
- API endpoint: `http://127.0.0.1:8000`
- Widget position: `.yt-query-widget` CSS

## Troubleshooting

### Backend Not Starting
- Check if port 8000 is already in use
- Verify `.env` file contains `GOOGLE_API_KEY`
- Ensure all dependencies are installed: `pip install -r requirements.txt`

### Extension Not Appearing
- Verify extension is enabled in browser extensions page
- Check browser console for errors (F12)
- Ensure you're on a YouTube video page (`/watch?v=...`)

### "Backend Offline" Error
- Start the backend server: `python backend/main.py`
- Check server is running: visit `http://127.0.0.1:8000/health`
- Check browser console for CORS errors

### "No Transcript Available" Error
- Video may not have captions enabled
- Try selecting a different language from the dropdown
- Some videos (private, age-restricted) may not have accessible transcripts

### Questions Getting Wrong Answers
- Try asking more specific questions
- Check if the video was processed correctly
- Verify the transcript language is correct
- Consider adjusting chunk size/retrieval count in `rag_pipeline.py`

## Development

### Running in Development Mode

**Backend:**
```bash
cd backend
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

**Extension:**
- Make changes to extension files
- Click "Reload" button in browser extensions page
- Refresh YouTube page to see changes

### Testing API Directly

```bash
# Process a video
curl -X POST http://127.0.0.1:8000/process-video \
  -H "Content-Type: application/json" \
  -d '{"video_id": "Gfr50f6ZBvo", "language": "en"}'

# Ask a question
curl -X POST http://127.0.0.1:8000/ask-question \
  -H "Content-Type: application/json" \
  -d '{"video_id": "Gfr50f6ZBvo", "question": "What is this video about?"}'
```

## Limitations

- **In-memory caching**: Videos are cached in RAM and lost on server restart
- **Local backend**: Currently requires local FastAPI server (no cloud deployment yet)
- **Rate limits**: Subject to YouTube API and Gemini API rate limits
- **Video length**: Very long videos (>2 hours) may take longer to process

## Future Enhancements

- [ ] Persistent caching (Redis or disk-based)
- [ ] Deploy backend to cloud (Heroku, Railway, etc.)
- [ ] Support for playlists
- [ ] Export chat history
- [ ] Summarization feature
- [ ] Support for other video platforms
- [ ] Chrome Web Store / Firefox Add-ons publication

## Tech Stack

**Backend:**
- FastAPI (Python web framework)
- LangChain (RAG orchestration)
- Google Gemini (LLM and embeddings)
- FAISS (vector similarity search)
- youtube-transcript-api (transcript fetching)

**Frontend:**
- Vanilla JavaScript (no framework)
- Chrome Extension APIs (Manifest V3)
- CSS3 (custom styling)

## License

MIT License - Feel free to use and modify as needed.

## Contributing

Contributions welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## Support

For issues and questions:
1. Check the Troubleshooting section above
2. Review API documentation at `http://127.0.0.1:8000/docs`
3. Open an issue in the repository

---

**Made with Gemini AI** 🤖
