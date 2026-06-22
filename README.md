# Instagram Reels Downloader

A local web app to download Instagram Reels using yt-dlp.

## Requirements
- Node.js (v16+)
- Python 3 + yt-dlp

## Setup

### 1. Install yt-dlp
```bash
pip install yt-dlp
```

### 2. Install Node dependencies
```bash
npm install
```

### 3. Start the server
```bash
node server.js
```

### 4. Open in browser
Go to: http://localhost:3000

## Usage
1. Open any public Instagram Reel
2. Tap ··· → Copy link
3. Paste the URL into the app
4. Click Fetch → then Download MP4

## Notes
- Only works with **public** Instagram accounts
- No API keys or accounts needed
- Videos are never stored — streamed directly to your browser
