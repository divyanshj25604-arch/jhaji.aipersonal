const express = require('express');
const router = express.Router();
const { formatResponse } = require('../utils/formatter');
const OpenAI = require('openai');
const { addMessage, getHistory } = require('../db/db');
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || '' });

router.post('/', async (req, res) => {
  try {
    const { prompt } = req.body;
    const history = getHistory(200).map(r => ({ role: r.role, content: r.content }));
    addMessage('user', prompt, 'text');
    const system = { role: 'system', content: 'You are Jhaji.ai, a helpful assistant. Reply with structured markdown and use emojis.' };
    const messages = [system, ...history.map(h => ({ role: h.role, content: h.content })), { role: 'user', content: prompt }];
    const resp = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: messages.map(m => ({ role: m.role, content: m.content })),
      max_tokens: 800
    });
    const text = resp.choices && resp.choices[0] && resp.choices[0].message && resp.choices[0].message.content ? resp.choices[0].message.content : (resp.output?.[0]?.content || 'Sorry, no response.');
    const formatted = require('../utils/formatter').formatResponse(text);
    addMessage('assistant', formatted, 'text');
    res.json({ text: formatted });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Chat failed', detail: err.message });
  }
});

router.get('/history', (req, res) => {
  const rows = getHistory(500);
  res.json({ history: rows });
});

module.exports = router;
