const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function detectPlatform(url) {
  if (url.includes('instagram.com')) return 'instagram';
  if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
  return 'unknown';
}

// Get video info
app.get('/api/info', (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'No URL provided' });

  const platform = detectPlatform(url);
  if (platform === 'unknown') return res.status(400).json({ error: 'Unsupported URL. Use Instagram or YouTube links.' });

  const cmd = `yt-dlp --dump-json --no-playlist "${url}"`;

  exec(cmd, { timeout: 30000 }, (err, stdout, stderr) => {
    if (err) {
      console.error(stderr);
      return res.status(500).json({ error: 'Could not fetch video info. Make sure the URL is valid and the content is public.' });
    }
    try {
      const info = JSON.parse(stdout);
      const formats = (info.formats || []).filter(f => f.vcodec !== 'none' && f.url);
      const best = formats.sort((a, b) => (b.height || 0) - (a.height || 0))[0];

      // For YouTube, build quality options
      const qualities = [];
      if (platform === 'youtube') {
        const seen = new Set();
        (info.formats || [])
          .filter(f => f.vcodec !== 'none' && f.height)
          .sort((a, b) => b.height - a.height)
          .forEach(f => {
            const label = `${f.height}p`;
            if (!seen.has(label)) { seen.add(label); qualities.push({ label, format_id: f.format_id }); }
          });
      }

      res.json({
        platform,
        title: info.title || 'Video',
        thumbnail: info.thumbnail,
        duration: info.duration,
        uploader: info.uploader || info.channel,
        view_count: info.view_count,
        video_url: best?.url || info.url,
        ext: best?.ext || 'mp4',
        qualities,
      });
    } catch (e) {
      res.status(500).json({ error: 'Failed to parse video info.' });
    }
  });
});

// Download and stream
app.get('/api/download', (req, res) => {
  const { url, quality } = req.query;
  if (!url) return res.status(400).json({ error: 'No URL provided' });

  const platform = detectPlatform(url);
  if (platform === 'unknown') return res.status(400).json({ error: 'Unsupported URL.' });

  const tmpFile = `/tmp/video_${Date.now()}.mp4`;

  let formatArg = '';
  if (platform === 'youtube') {
    if (quality) {
      formatArg = `-f "${quality}+bestaudio[ext=m4a]/best[height<=${quality.replace('p','')}]"`;
    } else {
      formatArg = '-f "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best"';
    }
  }

  const cmd = `yt-dlp ${formatArg} -o "${tmpFile}" --merge-output-format mp4 "${url}"`;

  exec(cmd, { timeout: 120000 }, (err) => {
    if (err || !fs.existsSync(tmpFile)) {
      return res.status(500).json({ error: 'Download failed.' });
    }
    res.setHeader('Content-Disposition', 'attachment; filename="video.mp4"');
    res.setHeader('Content-Type', 'video/mp4');
    const stream = fs.createReadStream(tmpFile);
    stream.pipe(res);
    stream.on('end', () => fs.unlink(tmpFile, () => {}));
    stream.on('error', () => fs.unlink(tmpFile, () => {}));
  });
});

app.listen(PORT, () => console.log(`✅ Downloader running at http://localhost:${PORT}`));
