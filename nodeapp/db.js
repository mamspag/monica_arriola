const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'database.json');

// Ensure database file and directory exist
function initDB() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify([], null, 2), 'utf8');
  }
}

// Load all links
function loadLinks() {
  initDB();
  try {
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading database file, resetting to empty array:', err);
    return [];
  }
}

// Save all links
function saveLinks(links) {
  initDB();
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(links, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing to database file:', err);
  }
}

// Generate a random 6-character alphanumeric string
function generateRandomCode() {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  const links = loadLinks();
  
  // Try generating until we find a unique one
  while (true) {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (!links.some(l => l.code === code)) {
      break;
    }
  }
  return code;
}

const db = {
  getAll: () => {
    return loadLinks();
  },

  getByCode: (code) => {
    const links = loadLinks();
    return links.find(l => l.code.toLowerCase() === code.toLowerCase());
  },

  create: (longUrl, customCode) => {
    const links = loadLinks();
    let code = customCode ? customCode.trim() : '';

    if (code) {
      // Clean custom code: remove spaces and URL-unsafe chars
      code = code.replace(/[^a-zA-Z0-9-_]/g, '');
      if (!code) {
        throw new Error('El código personalizado contiene caracteres no permitidos.');
      }
      
      // Check for duplicates
      const exists = links.some(l => l.code.toLowerCase() === code.toLowerCase());
      if (exists) {
        throw new Error(`El código corto "${code}" ya está en uso.`);
      }
    } else {
      code = generateRandomCode();
    }

    // Ensure URL has a protocol
    let targetUrl = longUrl.trim();
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = 'https://' + targetUrl;
    }

    const newLink = {
      code,
      longUrl: targetUrl,
      clicks: 0,
      createdAt: new Date().toISOString(),
      lastClickAt: null
    };

    links.push(newLink);
    saveLinks(links);
    return newLink;
  },

  delete: (code) => {
    let links = loadLinks();
    const index = links.findIndex(l => l.code.toLowerCase() === code.toLowerCase());
    if (index === -1) {
      throw new Error(`Enlace con código "${code}" no encontrado.`);
    }
    const deleted = links.splice(index, 1)[0];
    saveLinks(links);
    return deleted;
  },

  incrementClicks: (code) => {
    const links = loadLinks();
    const link = links.find(l => l.code.toLowerCase() === code.toLowerCase());
    if (link) {
      link.clicks += 1;
      link.lastClickAt = new Date().toISOString();
      saveLinks(links);
      return link;
    }
    return null;
  }
};

module.exports = db;
