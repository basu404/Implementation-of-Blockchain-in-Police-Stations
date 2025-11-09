import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(process.cwd());
const port = Number(process.env.PORT || 5173);

const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon'
};

function send(res, code, body, type='text/plain') {
  res.writeHead(code, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const [pathname, queryString] = (req.url || '/').split('?');
  const url = decodeURIComponent(pathname || '/');

  // CORS preflight support
  if (req.method === 'OPTIONS') {
    res.writeHead(200, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  // Simple reverse proxy for JSON-RPC: /rpc?url=<encoded>
  if (url === '/rpc') {
    const params = new URLSearchParams(queryString || '');
    const target = params.get('url');
    if (!target) return send(res, 400, 'Missing url param');
    let body = Buffer.alloc(0);
    req.on('data', (chunk) => { body = Buffer.concat([body, chunk]); });
    req.on('end', () => {
      try {
        const u = new URL(target);
        const client = u.protocol === 'https:' ? https : http;
        const prox = client.request({
          protocol: u.protocol,
          hostname: u.hostname,
          port: u.port,
          path: u.pathname || '/',
          method: req.method === 'POST' ? 'POST' : 'GET',
          headers: { 'Content-Type': 'application/json' }
        }, (pr) => {
          const chunks = [];
          pr.on('data', (c) => chunks.push(c));
          pr.on('end', () => {
            const buf = Buffer.concat(chunks);
            res.writeHead(pr.statusCode || 200, {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*'
            });
            res.end(buf);
          });
        });
        prox.on('error', (e) => send(res, 502, 'Proxy error: ' + e.message));
        if (req.method === 'POST') prox.write(body);
        prox.end();
      } catch (e) {
        return send(res, 500, 'Proxy failed: ' + (e?.message || e));
      }
    });
    return;
  }

  // Simple health endpoint
  if (url === '/health') {
    return send(res, 200, 'ok', 'text/plain');
  }

  const rel = url === '/' ? '/web/index.html' : url;
  const filePath = path.join(root, rel.replace(/^\//,''));
  fs.readFile(filePath, (err, data) => {
    if (err) {
      return send(res, 404, 'Not found');
    }
    const ext = path.extname(filePath).toLowerCase();
    send(res, 200, data, types[ext] || 'application/octet-stream');
  });
});

server.listen(port, () => {
  console.log(`Serving ${root} on http://localhost:${port}`);
  console.log('Open /web/index.html to view the DApp UI');
});
