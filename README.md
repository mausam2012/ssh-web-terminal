# SSH Web Terminal

A lightweight web-based SSH terminal that reads your `~/.ssh/config` and presents all configured servers in a clean UI. Click any server to open a live terminal session in your browser.

![Node.js](https://img.shields.io/badge/Node.js-20+-green) ![License](https://img.shields.io/badge/License-MIT-blue)

## Features

- **Auto-discovers servers** from `~/.ssh/config` — no manual setup
- **One-click connect** — click a server to open a full SSH session
- **Tabbed sessions** — connect to multiple servers simultaneously
- **Real terminal** — powered by xterm.js with 256-color support, clickable links
- **Copy & Paste** — `Ctrl+Z` to copy selection, `Ctrl+V` to paste, plus right-click context menu
- **Search** — filter servers by name, IP, or user (`Ctrl+K` to focus)
- **Proxy support** — works with `ProxyCommand` (e.g., cloudflared) out of the box
- **Auto-resize** — terminal adapts to window size

## Quick Start

```bash
# Clone the repo
git clone https://github.com/<your-username>/ssh-web-terminal.git
cd ssh-web-terminal

# Install dependencies
npm install

# Start the server
npm start
```

Open **http://localhost:3456** in your browser.

## Requirements

- **Node.js** 18+
- **SSH client** installed and configured (`~/.ssh/config`)
- Your SSH keys should already be set up for passwordless login (recommended)

## Configuration

| Environment Variable | Default | Description |
|---|---|---|
| `PORT` | `3456` | Port the web server listens on |

```bash
PORT=8080 npm start
```

## How It Works

1. The server parses `~/.ssh/config` and exposes the host list via a REST API
2. The frontend displays servers in a sidebar with hostname, user, and proxy badges
3. When you click a server, a WebSocket connection is established
4. The backend spawns `ssh <host-alias>` using `node-pty`, piping I/O over the WebSocket
5. xterm.js renders the terminal in the browser with full color and resize support

Since it uses your SSH config aliases directly, all your identity files, proxy commands, port settings, and other SSH options work exactly as they do from your local terminal.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Z` | Copy selected text |
| `Ctrl+V` | Paste from clipboard |
| `Ctrl+C` | Send interrupt (SIGINT) to terminal |
| `Ctrl+K` | Focus search bar |
| Right-click | Context menu (copy, paste, select all, clear) |

## Security Notes

- This app runs SSH sessions as the local user — **do not expose to the public internet**
- No credentials are stored or transmitted; it relies entirely on your existing SSH config and keys
- Intended for local/private network use only

## Tech Stack

- **Backend:** Node.js, Express, ws, node-pty, ssh-config
- **Frontend:** xterm.js, vanilla HTML/CSS/JS

## License

MIT
