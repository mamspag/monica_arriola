const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3006;
const JWT_SECRET = 'monica_arriola_podcast_secret_key_2026_982347';

// Middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Authentication Middleware
function authenticateToken(req, res, next) {
  const token = req.cookies.token || (req.headers['authorization'] && req.headers['authorization'].split(' ')[1]);

  if (!token) {
    return res.status(401).json({ error: 'Acceso no autorizado. Por favor inicie sesión.' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Sesión inválida o expirada. Por favor inicie sesión nuevamente.' });
    }
    req.user = user;
    next();
  });
}

// Auth API Endpoints
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  if (username === 'monicaarriola' && password === 'podcast2026') {
    const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '24h' });
    
    // Set cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    return res.json({ success: true, token, username });
  } else {
    return res.status(400).json({ error: 'Usuario o contraseña incorrectos.' });
  }
});

app.post('/api/logout', (req, res) => {
  res.clearCookie('token');
  return res.json({ success: true });
});

app.get('/api/auth/verify', authenticateToken, (req, res) => {
  res.json({ authenticated: true, user: req.user.username });
});

// Link Management API (Protected)
app.get('/api/links', authenticateToken, (req, res) => {
  try {
    const links = db.getAll();
    res.json(links);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener los enlaces.' });
  }
});

app.post('/api/links', authenticateToken, (req, res) => {
  const { longUrl, customCode } = req.body;
  
  if (!longUrl) {
    return res.status(400).json({ error: 'La URL de destino es requerida.' });
  }

  try {
    const newLink = db.create(longUrl, customCode);
    res.status(201).json(newLink);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/links/:code', authenticateToken, (req, res) => {
  const { code } = req.params;
  try {
    const deleted = db.delete(code);
    res.json({ success: true, deleted });
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

// Serve static files (except matching routes or file redirects)
app.use(express.static(path.join(__dirname, 'public')));

// URL Redirection Wildcard Route (Must be last)
app.get('/:code', (req, res, next) => {
  const { code } = req.params;

  // Ignore requests with file extensions (e.g. favicon.ico, styles.css)
  if (code.includes('.') || code === 'api' || code === 'admin') {
    return next();
  }

  const link = db.getByCode(code);
  if (link) {
    db.incrementClicks(code);
    return res.redirect(302, link.longUrl);
  }

  // If link not found, send to custom 404 or index
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(` Acortador de URLs - Mónica Arriola Podcast`);
  console.log(` Servidor corriendo en http://localhost:${PORT}`);
  console.log(`==================================================`);
});
