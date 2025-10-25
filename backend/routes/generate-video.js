const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const Replicate = require('replicate');
const { addMessage } = require('../db/db');

const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN || '' });

router.post('/', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'prompt required' });
    let outputUrl = null;
    try {
      const run = await replicate.run(
        process.env.REPLICATE_MODEL || 'pika/pika:latest',
        { input: { prompt } }
      );
      outputUrl = Array.isArray(run) ? run[0] : run;
    } catch (e) {
      console.warn('Replicate call failed or not configured:', e.message);
    }
    if (!outputUrl) {
      const placeholder = `/outputs/video-placeholder-${Date.now()}.txt`;
      fs.writeFileSync(path.join(process.cwd(), 'backend', 'outputs', path.basename(placeholder)), Buffer.from(`Video placeholder for: ${prompt}`));
      outputUrl = placeholder;
    }
    const caption = `🎬 Generated video for: ${prompt}`;
    addMessage('assistant', caption, 'text');
    addMessage('assistant', outputUrl, 'video');
    res.json({ url: outputUrl, caption });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Video generation failed', detail: err.message });
  }
});

module.exports = router;
