const express = require('express');
const router = express.Router();
const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');
const { addMessage } = require('../db/db');
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || '' });

router.post('/', async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: 'prompt required' });
    const resp = await openai.images.generate({
      model: process.env.IMAGE_MODEL || 'gpt-image-1',
      prompt,
      size: '1024x1024'
    });
    let imageUrl = null;
    if (resp.data && resp.data[0] && resp.data[0].url) {
      imageUrl = resp.data[0].url;
    } else if (resp.data && resp.data[0] && resp.data[0].b64_json) {
      const b64 = resp.data[0].b64_json;
      const buffer = Buffer.from(b64, 'base64');
      const outPath = path.join(process.cwd(), 'backend', 'outputs', `image-${Date.now()}.png`);
      fs.writeFileSync(outPath, buffer);
      imageUrl = `/outputs/${path.basename(outPath)}`;
    }
    const caption = `🖼️ Generated image for: ${prompt}`;
    addMessage('assistant', caption, 'text');
    addMessage('assistant', imageUrl, 'image');
    res.json({ url: imageUrl, caption });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Image generation failed', detail: err.message });
  }
});

module.exports = router;
