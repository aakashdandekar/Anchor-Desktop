# Anchor Desktop Client

**Multi-Device Agent Desktop Client** — a Vantablack Electron desktop app that runs AI agent and terminal sessions (`xterm.js` PTY tabs) on your Linux machine, with install/uninstall scripts and a roadmap toward a container-isolated Tauri v2 Rust runtime.

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)
[![Platform: Linux](https://img.shields.io/badge/Platform-Linux-black.svg)](https://www.linux.org/)

---

## Table of Contents

- [About Anchor](#about-anchor)
- [Key Features](#key-features)
- [How It Works](#how-it-works)
- [⚠️ Security & Trust Boundary](#security--trust-boundary)
- [Requirements](#requirements)
- [Quick Start — Installation](#quick-start--installation)
- [Usage](#usage)
- [Uninstall](#uninstall)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Roadmap](#roadmap)
- [API Reference](#api-reference)
- [Contributing](#contributing)
- [License](#license)
- [Support](#support)

---

## About Anchor

**Anchor** is a local-first desktop client for managing AI agent and terminal sessions across multiple devices. It opens a native Linux window with a **Vantablack** theme, a multi-tab `xterm.js` terminal, workspace management, device sync, and settings — all packaged as a simple Electron app you install with one script.

Anchor is designed so you can:

- Open multiple terminal tabs, each backed by a real PTY.
- Switch between workspaces while preserving each tab's screen buffer and cursor position.
- Sign in to sync sessions, devices, and presence with your other signed-in Anchor devices.
- Run offline/standalone immediately; connect to the Anchor backend server when available for remote control.

The desktop client lives here (`desktop/`). The broader Anchor project (backend server, API catalog, architecture docs) lives alongside it in the parent `Anchor/` repository.

---

## Key Features

| Feature | Description |
|---------|-------------|
| **Multi-tab PTY terminal** | `xterm.js` tabs with `FitAddon`; switching tabs preserves full TUI screen buffers and cursor positions. |
| **Vantablack UI** | Monochrome `#000000` / `#090909` / `#1a1a1a` theme with the signature three-state badge system (Host / Control / Sandbox). |
| **Workspaces** | Create, pause, resume, and close workspaces; each tab opens in the workspace's directory. |
| **Device sync** | Sign in / register this Linux machine; sync sessions and devices across your Anchor devices via the backend. |
| **Offline-first** | Works immediately without a backend server; sync activates when you sign in and the server is reachable. |
| **One-command install** | `install.sh` copies files to `/opt/anchor`, creates the `/usr/local/bin/anchor` launcher, app icon, and `.desktop` entry. |
| **Keyboard shortcuts** | `Ctrl+T` new tab, `Ctrl+N` new workspace (see `app.js`). |

---

## How It Works

1. Run `install.sh` (as root) — it stages the client files into `/opt/anchor`, installs npm dependencies, and registers the `anchor` command plus an app-launcher entry.
2. Launch `anchor` (or "Anchor" from your app menu). The Electron window opens on the **Vantablack** workspace view.
3. Sign in (or continue offline) to create workspaces and open `xterm.js` terminal tabs.
4. Tabs connect through the client's IPC/PTY layer. When signed in and the Anchor backend is reachable, your session state and presence sync to your other devices; remote devices can view/control attached sessions.

Under the hood the current desktop client is an **Electron** app (`main.js` + `app.js` + `index.html` + `preload.js`) rendering `desktop/design/` (Vantablack UI + `xterm.js`) in a native window with context isolation enabled.

---

## ⚠️ Security & Trust Boundary

> **Read this before installing.** Anchor is a developer tool that executes arbitrary terminal commands and agent sessions on your machine.

- The desktop client runs as your local Linux user with the permissions of your user account.
- Any command or AI agent run inside an Anchor terminal tab has the same filesystem access as you do.
- When signed in and connected to the Anchor backend, remote signed-in devices can **view and control** sessions on this machine while the Anchor app remains open. Only sign in on machines you trust, and revoke devices you no longer use from the Devices view.
- The planned Tauri v2 Rust runtime (see [Roadmap](#roadmap)) bind-mounts the host root filesystem read-write into a persistent Alpine container under your host `UID:GID`. Commands inside that container can read/write your host files with your user's permissions. Understand this trust boundary before enabling container mode.

Anchor is provided **as-is** under the GNU GPL v3 with no warranty. Review `LICENSE` and `plan.md` for full details.

---

## Requirements

- **OS:** Linux (x86_64)
- **Node.js + npm** (for running from source / install)
- **Electron** (installed automatically by `install.sh` via `npm install`)
- Root/sudo access is required only for installation (`install.sh` writes to `/opt`, `/usr/local/bin`, `/usr/share`)

---

## Quick Start — Installation

### Option A: One-line install (recommended)

```bash
curl -fsSL https://raw.githubusercontent.com/<you>/Anchor/main/desktop/install.sh | sudo bash
```

> Replace `<you>/Anchor` and the branch (`main`) with your actual repository and branch. The script needs `ANCHOR_REPO_URL` if run outside a local checkout.

### Option B: From a local checkout

```bash
# Clone the repo (desktop/ is the git root)
git clone <your-repo-url> Anchor
cd Anchor/desktop

# Run the installer as root
sudo ./install.sh
```

The installer:

- Copies client files to `/opt/anchor`
- Runs `npm install` (no audit/fund)
- Creates the launcher at `/usr/local/bin/anchor`
- Installs the app icon and `/usr/share/applications/anchor.desktop`
- Refreshes the desktop database and icon cache (when available)

After installation, run:

```bash
anchor
```

or launch **Anchor** from your application launcher.

---

## Usage

```text
anchor            # Open the Anchor desktop window
```

Inside the app:

- **Login / Create account** — sign in to sync across devices, or skip to work offline.
- **Workspaces** — create a workspace; each workspace holds terminal tabs.
- **+ / Ctrl+T** — open a new terminal tab in the active workspace.
- **× on a tab** — close the tab.
- **Devices** — view and manage your signed-in devices; revoke devices you no longer trust.
- **Settings** — configure pause-on-close, tray mode, default workspace path, and backend URL.

Auth tokens and device identity are stored in `localStorage` (offline mode) or the Linux secret service/keyring when the backend sync path is active.

---

## Uninstall

Run as root:

```bash
sudo ./uninstall.sh
```

This removes `/opt/anchor`, `/usr/local/bin/anchor`, the `.desktop` entry, icons, and user data under `~/.config/anchor-desktop`, `~/.local/share/anchor`, and `~/.cache/anchor`.

---

## Project Structure

```
desktop/                      # ← git repository root (this README)
├── README.md                 # this file
├── LICENSE                   # GNU GPL v3
├── plan.md                   # Implementation plan (Tauri v2 Rust + Alpine container roadmap)
├── .gitignore
├── install.sh                # one-command system installer (run as root)
├── uninstall.sh              # system uninstaller (run as root)
├── main.js                   # Electron main process (window, tab processes, IPC)
├── preload.js                # Electron preload (context-isolated bridge)
├── app.js                    # Renderer app logic (auth, workspaces, tabs, sync UI)
├── index.html                # Native window markup (Vantablack UI shell)
├── styles.css                # Vantablack theme + xterm.js viewport styling
├── package.json              # electron + @xterm/xterm, @xterm/addon-fit
├── package-lock.json
├── pty-helper.py             # PTY helper script
└── design/                   # Reference UI design (preserved untouched)
    ├── DESIGN.md
    ├── index.html
    ├── styles.css
    └── app.js
```

Parent repository (`Anchor/`) also contains: `apis.txt`, `architecture.md`, `description.md`, `plan-backend.md`, `plan-desktop.md`, `server/`.

---

## Tech Stack

- **Runtime:** Electron (desktop window + Node.js IPC)
- **Terminal:** `xterm.js` + `@xterm/addon-fit` (real PTY tabs)
- **UI:** Vanilla HTML/CSS/JS, Vantablack monochrome design system
- **Packaging:** `install.sh` → `/opt/anchor` + `/usr/local/bin/anchor` launcher + `.desktop` entry
- **License:** GNU GPL v3

> **Planned (per `plan.md`):** A Tauri v2 Rust desktop core (`src-tauri/`) backed by a persistent Alpine Linux container (`anchor-runtime-<UID>`) via `bollard`/Docker, with `/host` bind-mount, `rusqlite` local store, `keyring` secrets, `reqwest` + `tokio-tungstenite` backend sync, and release targets including a standalone binary and portable `.AppImage`. This is a roadmap item, not yet implemented in the current Electron client.

---

## Roadmap

The next major step (tracked in `plan.md`) is the **Tauri v2 Rust rewrite** inside `desktop/src-tauri/`:

1. Write `apis.txt` catalog of every REST / WebSocket / Tauri IPC API.
2. Scaffold Tauri v2 Rust core + embedded Alpine image (`Dockerfile.alpine` + `anchor-entrypoint.sh`).
3. Implement the Bollard Docker manager + Exec PTY multiplexer.
4. Implement local SQLite, keyring, and backend REST/WS sync.
5. Build the Vantablack frontend + `xterm.js` multi-tab terminal.
6. Build the release binary & `.AppImage` and run end-to-end verification.

See `plan.md` for the full phase list and verification steps.

---

## API Reference

The complete Anchor API catalog (Backend REST, WebSocket streams, and desktop Tauri IPC commands) is documented in:

- **[apis.txt](https://github.com/<you>/Anchor/blob/main/apis.txt)** — every endpoint/stream/command with a 2–3 line description.

Replace `<you>/Anchor` with your actual repository path.

---

## Contributing

Contributions are welcome. Anchor is licensed under the **GNU GPL v3**, so any derivative work must remain under the same license and provide corresponding source.

Suggested workflow:

1. Fork the repo and create a feature branch from `main` (or `working`).
2. Make your change, keeping the Vantablack design tokens and three-state badge system consistent.
3. Update `plan.md` if the change affects scope or architecture.
4. Open a pull request with a clear description.

Please respect the [Security & Trust Boundary](#security--trust-boundary) when contributing code that executes commands or accesses the filesystem.

---

## License

This program is free software: you can redistribute it and/or modify it under the terms of the **GNU General Public License** as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but **WITHOUT ANY WARRANTY**; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See [LICENSE](LICENSE) for details.

---

## Support

- Bugs, feature requests, and questions: open an issue in this repository.
- For security concerns, please disclose responsibly via a GitHub issue (do not paste secrets, tokens, or credentials).

---

<sub>Maintained by <a href="https://github.com/aakashd">aakashd</a> · Anchor Desktop Client</sub>
