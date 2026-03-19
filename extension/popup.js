// Popup script: Check backend status and provide info

// Check if backend is running
async function checkBackendStatus() {
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');

  try {
    const response = await fetch('http://127.0.0.1:8000/health', {
      method: 'GET',
      signal: AbortSignal.timeout(3000)
    });

    if (response.ok) {
      statusDot.classList.remove('inactive');
      statusText.textContent = 'Backend connected ✓';
    } else {
      throw new Error('Backend not responding');
    }
  } catch (error) {
    statusDot.classList.add('inactive');
    statusText.textContent = 'Backend offline - Start the server';
  }
}

// Open settings/options page
document.getElementById('open-options').addEventListener('click', () => {
  // Could open an options page or redirect to GitHub
  window.open('http://127.0.0.1:8000/', '_blank');
});

// Check status on popup open
checkBackendStatus();
