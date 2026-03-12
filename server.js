const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const pty = require('node-pty');
const fs = require('fs');
const path = require('path');
const SSHConfig = require('ssh-config');
const os = require('os');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Parse SSH config
function getSSHHosts() {
  const configPath = path.join(os.homedir(), '.ssh', 'config');
  const raw = fs.readFileSync(configPath, 'utf-8');
  const config = SSHConfig.parse(raw);
  const hosts = [];

  for (const section of config) {
    if (section.type !== 1 || !section.param || section.param !== 'Host') continue;
    const hostAlias = section.value;
    if (!hostAlias || hostAlias.includes('*')) continue;

    const hostName = config.compute(hostAlias).HostName || hostAlias;
    const user = config.compute(hostAlias).User || 'root';
    const port = config.compute(hostAlias).Port || '22';
    const identityFile = config.compute(hostAlias).IdentityFile || '';
    const proxyCommand = config.compute(hostAlias).ProxyCommand || '';

    hosts.push({
      alias: hostAlias,
      hostName,
      user,
      port,
      identityFile: Array.isArray(identityFile) ? identityFile[0] : identityFile,
      hasProxy: !!proxyCommand,
    });
  }
  return hosts;
}

// API endpoint
app.get('/api/hosts', (req, res) => {
  try {
    res.json(getSSHHosts());
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Serve static frontend
app.use(express.static(path.join(__dirname, 'public')));

// WebSocket terminal
wss.on('connection', (ws, req) => {
  const params = new URL(req.url, 'http://localhost').searchParams;
  const hostAlias = params.get('host');

  if (!hostAlias) {
    ws.close(1008, 'Missing host parameter');
    return;
  }

  console.log(`[SSH] Connecting to: ${hostAlias}`);

  const term = pty.spawn('ssh', [hostAlias], {
    name: 'xterm-256color',
    cols: 120,
    rows: 30,
    cwd: os.homedir(),
    env: { ...process.env, TERM: 'xterm-256color' },
  });

  term.onData((data) => {
    try { ws.send(data); } catch {}
  });

  term.onExit(({ exitCode }) => {
    console.log(`[SSH] ${hostAlias} exited with code ${exitCode}`);
    try { ws.send(`\r\n\x1b[90m--- Session ended (exit ${exitCode}) ---\x1b[0m\r\n`); } catch {}
    try { ws.close(); } catch {}
  });

  ws.on('message', (msg) => {
    const str = msg.toString();
    // Handle resize messages
    if (str.startsWith('\x01RESIZE:')) {
      const [cols, rows] = str.slice(8).split(',').map(Number);
      if (cols > 0 && rows > 0) term.resize(cols, rows);
      return;
    }
    term.write(str);
  });

  ws.on('close', () => {
    console.log(`[SSH] Client disconnected from ${hostAlias}`);
    term.kill();
  });
});

const PORT = process.env.PORT || 3456;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`SSH Terminal running at http://localhost:${PORT}`);
});
