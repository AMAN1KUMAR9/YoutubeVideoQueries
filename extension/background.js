// Background script: Handles video detection notifications and badge updates

// Store detected videos
let detectedVideos = [];

// Listen for messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'VIDEO_DETECTED') {
    handleVideoDetection(message.videoId, message.title);
  }
});

// Handle video detection
function handleVideoDetection(videoId, title) {
  // Check if video already detected
  const existing = detectedVideos.find(v => v.videoId === videoId);

  if (!existing) {
    detectedVideos.push({
      videoId: videoId,
      title: title,
      timestamp: Date.now()
    });

    // Update badge to show number of detected videos
    updateBadge();

    // Store in chrome.storage for persistence
    chrome.storage.local.set({
      detectedVideos: detectedVideos
    });
  }
}

// Update extension badge
function updateBadge() {
  const count = detectedVideos.length;

  if (count > 0) {
    chrome.action.setBadgeText({ text: count.toString() });
    chrome.action.setBadgeBackgroundColor({ color: '#667eea' });
  } else {
    chrome.action.setBadgeText({ text: '' });
  }
}

// Load detected videos from storage on startup
chrome.storage.local.get(['detectedVideos'], (result) => {
  if (result.detectedVideos) {
    detectedVideos = result.detectedVideos;
    updateBadge();
  }
});

// Clean up old detected videos (older than 24 hours)
function cleanupOldVideos() {
  const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
  detectedVideos = detectedVideos.filter(v => v.timestamp > oneDayAgo);

  chrome.storage.local.set({ detectedVideos: detectedVideos });
  updateBadge();
}

// Run cleanup every hour
setInterval(cleanupOldVideos, 60 * 60 * 1000);

// Listen for extension icon click (optional: could open popup or perform action)
chrome.action.onClicked.addListener((tab) => {
  // Optional: You could programmatically open the widget here
  console.log('Extension icon clicked');
});
