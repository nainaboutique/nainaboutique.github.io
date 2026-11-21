/**
 * Naina Boutique — Lightweight Local Development Server
 * Zero dependencies — runs on standard Node.js
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css':  'text/css; charset=UTF-8',
  '.js':   'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.txt':  'text/plain',
  '.xml':  'application/xml'
};

const server = http.createServer((req, res) => {
  let reqPath = decodeURI(req.url.split('?')[0]);
  if (reqPath === '/') reqPath = '/index.html';
  
  const filePath = path.join(__dirname, reqPath);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=UTF-8' });
    const notFoundPage = path.join(__dirname, '404.html');
    if (fs.existsSync(notFoundPage)) {
      return res.end(fs.readFileSync(notFoundPage));
    }
    return res.end('<h1>404 Not Found</h1>');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-cache'
  });

  res.end(fs.readFileSync(filePath));
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n=============================================================`);
  console.log(`  ✦ NAINA BOUTIQUE — LOCAL PRODUCTION SERVER RUNNING ✦`);
  console.log(`=============================================================`);
  console.log(`  Customer Storefront : http://localhost:${PORT}/`);
  console.log(`  Admin Login Portal  : http://localhost:${PORT}/admin/login.html`);
  console.log(`  Admin Dashboard     : http://localhost:${PORT}/admin/index.html`);
  console.log(`=============================================================`);
  console.log(`  Press Ctrl + C to stop the server\n`);

  // Automatically open browser on Windows
  exec(`start http://localhost:${PORT}/admin/login.html`, () => {});
});
