const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const { db, initDb } = require('./db');

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

initDb();

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());
app.use('/uploads', express.static(uploadDir));

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(new Error('Only PDF files are allowed.'));
    }
    cb(null, true);
  }
});

let clients = [];

function broadcastNotification(notification) {
  const payload = `event: notification\ndata: ${JSON.stringify(notification)}\n\n`;
  clients.forEach((client) => {
    client.res.write(payload);
  });
}

function createNotification(message, type = 'info') {
  const timestamp = new Date().toISOString();
  const stmt = db.prepare(
    'INSERT INTO notifications (message, type, timestamp, read) VALUES (?, ?, ?, 0)'
  );
  stmt.run(message, type, timestamp, function (err) {
    if (err) {
      console.error('Failed to insert notification', err);
      return;
    }
    const notification = {
      id: this.lastID,
      message,
      type,
      timestamp,
      read: 0
    };
    broadcastNotification(notification);
  });
  stmt.finalize();
}

app.get('/api/files', (req, res) => {
  db.all('SELECT id, original_name, size, mime_type, upload_date FROM files ORDER BY upload_date DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to list files.' });
    }
    res.json(rows);
  });
});

app.get('/api/files/:id/download', (req, res) => {
  const { id } = req.params;
  db.get('SELECT stored_name, original_name FROM files WHERE id = ?', [id], (err, file) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to retrieve file.' });
    }
    if (!file) {
      return res.status(404).json({ error: 'File not found.' });
    }
    res.download(path.join(uploadDir, file.stored_name), file.original_name);
  });
});

app.post('/api/upload', upload.array('files', 50), (req, res) => {
  if (!req.files || !req.files.length) {
    return res.status(400).json({ error: 'No files were uploaded.' });
  }

  const insertStmt = db.prepare(
    'INSERT INTO files (original_name, stored_name, size, mime_type, upload_date) VALUES (?, ?, ?, ?, ?)'
  );
  const uploadDate = new Date().toISOString();

  req.files.forEach((file) => {
    insertStmt.run(file.originalname, file.filename, file.size, file.mimetype, uploadDate);
  });

  insertStmt.finalize((err) => {
    if (err) {
      console.error('Error saving upload metadata', err);
      return res.status(500).json({ error: 'Upload completed but failed to save metadata.' });
    }

    res.json({ success: true, count: req.files.length });
  });
});

app.get('/api/notifications', (req, res) => {
  db.all('SELECT id, message, type, timestamp, read FROM notifications ORDER BY timestamp DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to fetch notifications.' });
    }
    res.json(rows);
  });
});

app.post('/api/notifications', (req, res) => {
  const { message, type = 'info' } = req.body;
  if (!message) {
    return res.status(400).json({ error: 'Notification message is required.' });
  }
  createNotification(message, type);
  res.json({ success: true });
});

app.post('/api/notifications/bulk-complete', (req, res) => {
  const { count } = req.body;
  if (!count || typeof count !== 'number') {
    return res.status(400).json({ error: 'count is required and must be a number.' });
  }
  createNotification(`${count} files uploaded successfully.`, 'success');
  res.json({ success: true });
});

app.post('/api/notifications/mark-read', (req, res) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'Notification id is required.' });
  }
  db.run('UPDATE notifications SET read = 1 WHERE id = ?', [id], function (err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to mark notification as read.' });
    }
    res.json({ success: true });
  });
});

app.post('/api/notifications/mark-all-read', (req, res) => {
  db.run('UPDATE notifications SET read = 1 WHERE read = 0', [], function (err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to mark notifications as read.' });
    }
    res.json({ success: true });
  });
});

app.get('/api/notifications/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const clientId = Date.now();
  const newClient = { id: clientId, res };
  clients.push(newClient);

  req.on('close', () => {
    clients = clients.filter((client) => client.id !== clientId);
  });
});

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: err.message || 'Internal server error.' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`Backend running on http://localhost:${port}`);
});
