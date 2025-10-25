require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const bodyParser = require('body-parser');
const { initDb } = require('./db/db');
const chatRoute = require('./routes/chat');
const imageRoute = require('./routes/generate-image');
const videoRoute = require('./routes/generate-video');
const analyzeRoute = require('./routes/analyze-media');
const cleanup = require('./utils/cleanup');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

const uploadsDir = process.env.UPLOADS_DIR || path.join(__dirname, 'uploads');
const outputsDir = process.env.OUTPUTS_DIR || path.join(__dirname, 'outputs');
fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(outputsDir, { recursive: true });

app.use('/uploads', express.static(uploadsDir));
app.use('/outputs', express.static(outputsDir));

initDb(process.env.MEMORY_DB_PATH || path.join(__dirname, 'db', 'jhaji_memory.sqlite'));

app.use('/api/chat', chatRoute);
app.use('/api/generate-image', imageRoute);
app.use('/api/generate-video', videoRoute);
app.use('/api/analyze-media', analyzeRoute);

app.get('/', (req, res) => res.json({ status: 'Jhaji.ai backend running' }));

setInterval(() => cleanup({ uploadsDir, outputsDir }), 1000 * 60 * 60);

app.listen(PORT, () => {
  console.log(`Jhaji.ai backend running on http://localhost:${PORT}`);
});
