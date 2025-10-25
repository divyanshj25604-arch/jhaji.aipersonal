const express = require('express');
const router = express.Router();
const OpenAI = require('openai');
const fs = require('fs');
const path = require('path');
const { addMessage } = require('../db/db');
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || '' });

const multer = require('multer');
const uploadsDir = path.join(process.cwd(), 'backend', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
const storage = multer.diskStorage({
  destination: function (req, file, cb) { cb(null, uploadsDir); },
  filename: function (req, file, cb) { cb(null, `${Date.now()}-${file.originalname}`); }
});
const upload = multer({ storage });

router.post('/', upload.single('file'), async (req, res) => {
  try {
    let fileUrl = null;
    if (req.file) {
      fileUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.url) {
      fileUrl = req.body.url;
    } else {
      return res.status(400).json({ error: 'file or url required' });
    }
    const prompt = `Analyze the following media and give a structured answer with headings, bullets, and a short summary. Media URL: ${fileUrl}`;
    const resp = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [{ role: 'system', content: 'You are an assistant that describes images and videos in structured markdown with emojis.' }, { role: 'user', content: prompt }],
      max_tokens: 600
    });
    const text = resp.choices?.[0]?.message?.content || 'No analysis available.';
    const formatted = require('../utils/formatter').formatResponse(text);
    addMessage('assistant', `Jhaji analyzed the media: ${fileUrl}`, 'text');
    addMessage('assistant', formatted, 'text');
    res.json({ analysis: formatted, url: fileUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Analyze failed', detail: err.message });
  }
});

module.exports = router;
