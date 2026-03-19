// Content script: Detects YouTube video changes and injects floating widget
console.log('YouTube Query Assistant content script loaded!');

let currentVideoId = null;
let widgetInjected = false;

// Extract video ID from YouTube URL
function getVideoId() {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('v');
}

// Notify background script of video change
function notifyVideoChange(videoId) {
  if (videoId && videoId !== currentVideoId) {
    currentVideoId = videoId;

    // Send message to background script
    chrome.runtime.sendMessage({
      type: 'VIDEO_DETECTED',
      videoId: videoId,
      title: document.title.replace(' - YouTube', '')
    });
  }
}

// Inject floating widget into page
function injectWidget() {
  if (widgetInjected) return;

  // Create widget container
  const widgetContainer = document.createElement('div');
  widgetContainer.id = 'yt-query-widget';
  widgetContainer.className = 'yt-query-minimized';

  // Widget HTML structure
  widgetContainer.innerHTML = `
    <div class="yt-query-toggle" id="yt-query-toggle">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M21 15C21 15.5304 20.7893 16.0391 20.4142 16.4142C20.0391 16.7893 19.5304 17 19 17H7L3 21V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V15Z"
              stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </div>

    <div class="yt-query-panel" id="yt-query-panel">
      <div class="yt-query-header">
        <h3>Video Query Assistant</h3>
        <button class="yt-query-close" id="yt-query-close">×</button>
      </div>

      <div class="yt-query-video-selector">
        <label for="video-select">Select Video:</label>
        <select id="video-select" class="yt-query-select">
          <option value="">No videos loaded</option>
        </select>
      </div>

      <div class="yt-query-language-selector" id="language-selector" style="display: none;">
        <label for="language-select">Select Language:</label>
        <select id="language-select" class="yt-query-select">
          <option value="en">English</option>
        </select>
        <button id="process-with-language" class="yt-query-btn">Process</button>
      </div>

      <div class="yt-query-actions">
        <button id="process-video" class="yt-query-btn yt-query-btn-primary">Process Current Video</button>
        <button id="clear-video" class="yt-query-btn yt-query-btn-danger">Clear Video</button>
      </div>

      <div class="yt-query-status" id="query-status"></div>

      <div class="yt-query-messages" id="query-messages"></div>

      <div class="yt-query-input-container">
        <input
          type="text"
          id="query-input"
          class="yt-query-input"
          placeholder="Ask a question about the video..."
          disabled
        />
        <button id="query-submit" class="yt-query-btn yt-query-btn-primary" disabled>Send</button>
      </div>
    </div>
  `;

  document.body.appendChild(widgetContainer);
  widgetInjected = true;

  // Setup event listeners
  setupWidgetListeners();
}

// Setup widget event listeners
function setupWidgetListeners() {
  const toggle = document.getElementById('yt-query-toggle');
  const close = document.getElementById('yt-query-close');
  const widget = document.getElementById('yt-query-widget');
  const processBtn = document.getElementById('process-video');
  const clearBtn = document.getElementById('clear-video');
  const submitBtn = document.getElementById('query-submit');
  const input = document.getElementById('query-input');

  // Toggle widget
  toggle.addEventListener('click', () => {
    widget.classList.remove('yt-query-minimized');
    widget.classList.add('yt-query-expanded');
    updateVideoDropdown();
  });

  // Close widget
  close.addEventListener('click', () => {
    widget.classList.remove('yt-query-expanded');
    widget.classList.add('yt-query-minimized');
  });

  // Process video
  processBtn.addEventListener('click', () => {
    const videoId = getVideoId();
    if (videoId) {
      processVideo(videoId, 'en');
    } else {
      showStatus('No video detected. Make sure you are on a YouTube video page.', 'error');
    }
  });

  // Clear video
  clearBtn.addEventListener('click', () => {
    const videoSelect = document.getElementById('video-select');
    const selectedVideoId = videoSelect.value;

    if (selectedVideoId) {
      clearVideo(selectedVideoId);
    } else {
      showStatus('No video selected to clear.', 'error');
    }
  });

  // Submit question
  submitBtn.addEventListener('click', () => {
    const question = input.value.trim();
    if (question) {
      askQuestion(question);
      input.value = '';
    }
  });

  // Enter key to submit
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !submitBtn.disabled) {
      submitBtn.click();
    }
  });

  // Process with selected language
  const processWithLangBtn = document.getElementById('process-with-language');
  processWithLangBtn.addEventListener('click', () => {
    const videoId = getVideoId();
    const langSelect = document.getElementById('language-select');
    const language = langSelect.value;

    if (videoId && language) {
      processVideo(videoId, language);
    }
  });
}

// Process video
async function processVideo(videoId, language) {
  showStatus('Processing video transcript...', 'loading');
  disableInput();

  try {
    const response = await fetch('http://127.0.0.1:8000/process-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ video_id: videoId, language: language })
    });

    const data = await response.json();

    if (response.ok) {
      showStatus(`Video processed successfully! ${data.chunk_count} chunks created.`, 'success');
      enableInput();
      updateVideoDropdown();

      // Hide language selector if shown
      document.getElementById('language-selector').style.display = 'none';
    } else {
      // Check if it's a language error
      if (response.status === 404 && data.detail.includes('Transcript not available')) {
        showStatus(data.detail, 'error');
        await showLanguageSelector(videoId);
      } else {
        showStatus(`Error: ${data.detail}`, 'error');
      }
    }
  } catch (error) {
    showStatus(`Error connecting to backend: ${error.message}`, 'error');
  }
}

// Show language selector
async function showLanguageSelector(videoId) {
  try {
    const response = await fetch(`http://127.0.0.1:8000/available-languages/${videoId}`);
    const data = await response.json();

    if (response.ok && data.available_languages.length > 0) {
      const langSelect = document.getElementById('language-select');
      langSelect.innerHTML = '';

      data.available_languages.forEach(lang => {
        const option = document.createElement('option');
        option.value = lang.language_code;
        option.textContent = `${lang.language} (${lang.is_generated ? 'Auto-generated' : 'Manual'})`;
        langSelect.appendChild(option);
      });

      document.getElementById('language-selector').style.display = 'block';
    }
  } catch (error) {
    showStatus(`Error fetching languages: ${error.message}`, 'error');
  }
}

// Clear video
async function clearVideo(videoId) {
  try {
    const response = await fetch(`http://127.0.0.1:8000/clear-cache/${videoId}`, {
      method: 'DELETE'
    });

    const data = await response.json();

    if (response.ok) {
      showStatus('Video cache cleared successfully.', 'success');
      clearMessages();
      disableInput();
      updateVideoDropdown();
    } else {
      showStatus(`Error: ${data.detail}`, 'error');
    }
  } catch (error) {
    showStatus(`Error: ${error.message}`, 'error');
  }
}

// Ask question
async function askQuestion(question) {
  const videoSelect = document.getElementById('video-select');
  const videoId = videoSelect.value;

  if (!videoId) {
    showStatus('Please select a video first.', 'error');
    return;
  }

  // Add user message
  addMessage('user', question);
  showStatus('Thinking...', 'loading');

  try {
    const response = await fetch('http://127.0.0.1:8000/ask-question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ video_id: videoId, question: question })
    });

    const data = await response.json();

    if (response.ok) {
      addMessage('assistant', data.answer);
      showStatus('', '');
    } else {
      showStatus(`Error: ${data.detail}`, 'error');
    }
  } catch (error) {
    showStatus(`Error: ${error.message}`, 'error');
  }
}

// Update video dropdown
async function updateVideoDropdown() {
  try {
    const response = await fetch('http://127.0.0.1:8000/cached-videos');
    const videos = await response.json();

    const videoSelect = document.getElementById('video-select');
    videoSelect.innerHTML = '';

    if (videos.length === 0) {
      videoSelect.innerHTML = '<option value="">No videos loaded</option>';
      disableInput();
    } else {
      videos.forEach(video => {
        const option = document.createElement('option');
        option.value = video.video_id;
        option.textContent = `Video ${video.video_id} (${video.language})`;

        // Select current video if available
        if (video.video_id === currentVideoId) {
          option.selected = true;
        }

        videoSelect.appendChild(option);
      });
      enableInput();
    }
  } catch (error) {
    console.error('Error updating video dropdown:', error);
  }
}

// UI helper functions
function showStatus(message, type) {
  const status = document.getElementById('query-status');
  status.textContent = message;
  status.className = 'yt-query-status';

  if (type) {
    status.classList.add(`yt-query-status-${type}`);
  }
}

function addMessage(role, content) {
  const messages = document.getElementById('query-messages');
  const messageDiv = document.createElement('div');
  messageDiv.className = `yt-query-message yt-query-message-${role}`;
  messageDiv.textContent = content;
  messages.appendChild(messageDiv);
  messages.scrollTop = messages.scrollHeight;
}

function clearMessages() {
  const messages = document.getElementById('query-messages');
  messages.innerHTML = '';
}

function enableInput() {
  document.getElementById('query-input').disabled = false;
  document.getElementById('query-submit').disabled = false;
}

function disableInput() {
  document.getElementById('query-input').disabled = true;
  document.getElementById('query-submit').disabled = true;
}

// Initialize
function init() {
  // Detect initial video
  const videoId = getVideoId();
  if (videoId) {
    notifyVideoChange(videoId);
  }

  // Inject widget
  injectWidget();

  // Watch for URL changes (YouTube SPA navigation)
  let lastUrl = location.href;
  new MutationObserver(() => {
    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      const newVideoId = getVideoId();
      if (newVideoId) {
        notifyVideoChange(newVideoId);
      }
    }
  }).observe(document, { subtree: true, childList: true });
}

// Wait for page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
