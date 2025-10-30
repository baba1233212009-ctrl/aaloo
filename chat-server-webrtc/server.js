const express = require('express');
const session = require('express-session');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const path = require('path');
const { WebSocketServer } = require('ws');

const app = express();
const PORT = process.env.PORT || 3000;

// Сессии
app.use(session({
  secret: 'secret_key',
  resave: false,
  saveUninitialized: true
}));

// Статика
app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Загрузка файлов
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// База данных
const db = new sqlite3.Database('chat.db');
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender TEXT,
    receiver TEXT,
    content TEXT,
    type TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Регистрация
app.post('/register', (req, res) => {
  const { username, password } = req.body;
  db.run('INSERT INTO users(username, password) VALUES(?, ?)', [username, password], function(err) {
    if(err) return res.json({ success: false, message: 'Пользователь существует' });
    req.session.user = username;
    res.json({ success: true });
  });
});

// Логин
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  db.get('SELECT * FROM users WHERE username=? AND password=?', [username, password], (err, row) => {
    if(err || !row) return res.json({ success: false, message: 'Неверные данные' });
    req.session.user = username;
    res.json({ success: true });
  });
});

// Список контактов
app.get('/users', (req, res) => {
  db.all('SELECT username FROM users WHERE username != ?', [req.session.user], (err, rows) => {
    res.json(rows.map(r => r.username));
  });
});

// Загрузка фото
app.post('/upload', upload.single('file'), (req, res) => {
  res.json({ success: true, filename: req.file.filename });
});

// Запуск сервера
const server = app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// WebSocket
const wss = new WebSocketServer({ server });
wss.on('connection', ws => {
  ws.on('message', msg => {
    wss.clients.forEach(client => {
      if(client.readyState === 1) client.send(msg.toString());
    });
  });
});