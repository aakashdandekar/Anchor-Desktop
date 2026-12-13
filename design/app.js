(() => {
  const ICONS = {
    host: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3.5" y="3.5" width="9" height="9" rx="1.5"></rect><path d="M6 1.5v2M10 1.5v2M6 12.5v2M10 12.5v2M1.5 6h2M1.5 10h2M12.5 6h2M12.5 10h2"></path></svg>`
  };

  // Virtual Linux filesystem for interactive terminal tabs
  const vfs = {
    "/": { type: "dir", children: ["home", "etc", "usr", "var"] },
    "/etc": { type: "dir", children: ["hosts", "os-release"] },
    "/etc/hosts": { type: "file", content: "127.0.0.1 localhost\n127.0.1.1 current-device\n10.0.0.42 home-workstation\n" },
    "/etc/os-release": { type: "file", content: "NAME=\"Arch Linux\"\nPRETTY_NAME=\"Arch Linux\"\nID=arch\n" },
    "/usr": { type: "dir", children: ["bin"] },
    "/usr/bin": { type: "dir", children: ["bash", "git", "python3", "pytest", "node", "agy", "opencode", "kiro-cli", "pi"] },
    "/var": { type: "dir", children: ["log"] },
    "/var/log": { type: "dir", children: ["anchor.log"] },
    "/var/log/anchor.log": { type: "file", content: "[14:04:12] host=current-device workspace=anchor-core tab=agy\n[14:12:03] host=home-workstation workspace=home-benchmarks tab=kiro-cli\n" },
    "/home": { type: "dir", children: ["aakashd"] },
    "/home/aakashd": { type: "dir", children: ["Projects", "bench", ".bashrc"] },
    "/home/aakashd/.bashrc": { type: "file", content: "export EDITOR=nvim\nexport PATH=\"$HOME/.local/bin:$PATH\"\n" },
    "/home/aakashd/Projects": { type: "dir", children: ["Anchor"] },
    "/home/aakashd/Projects/Anchor": {
      type: "dir",
      children: ["architecture.md", "description.md", "plan-desktop.md", "desktop", "server"]
    },
    "/home/aakashd/Projects/Anchor/architecture.md": {
      type: "file",
      content: "# Anchor Architecture\nLinux desktop client syncing workspaces and PTY terminal tabs across signed-in machines.\n"
    },
    "/home/aakashd/Projects/Anchor/description.md": {
      type: "file",
      content: "# Anchor - Multi-Device Linux Workspace System\nEach workspace holds multiple terminal tabs (agy, opencode, kiro-cli, pi, bash).\n"
    },
    "/home/aakashd/Projects/Anchor/plan-desktop.md": {
      type: "file",
      content: "# plan-desktop.md\nPhase 1: Foundation | Phase 2: Cross-Device Control | Phase 3: Sandbox | Phase 4: Handoff\n"
    },
    "/home/aakashd/Projects/Anchor/desktop": {
      type: "dir",
      children: ["design", "src", "package.json"]
    },
    "/home/aakashd/Projects/Anchor/desktop/design": {
      type: "dir",
      children: ["DESIGN.md", "index.html", "styles.css", "app.js"]
    },
    "/home/aakashd/Projects/Anchor/desktop/src": {
      type: "dir",
      children: ["main", "ui"]
    },
    "/home/aakashd/Projects/Anchor/desktop/package.json": {
      type: "file",
      content: "{\n  \"name\": \"anchor-desktop\",\n  \"version\": \"0.1.0\",\n  \"private\": true\n}\n"
    },
    "/home/aakashd/Projects/Anchor/server": {
      type: "dir",
      children: ["pyproject.toml", "README.md", "src"]
    },
    "/home/aakashd/Projects/Anchor/server/pyproject.toml": {
      type: "file",
      content: "[project]\nname = \"anchor-server\"\nversion = \"0.1.0\"\nrequires-python = \">=3.12\"\n"
    },
    "/home/aakashd/Projects/Anchor/server/README.md": {
      type: "file",
      content: "# Anchor Server\nCommon FastAPI backend for workspace sync and PTY command routing.\n"
    },
    "/home/aakashd/Projects/Anchor/server/src": {
      type: "dir",
      children: ["server"]
    },
    "/home/aakashd/bench": { type: "dir", children: ["anchor"] },
    "/home/aakashd/bench/anchor": {
      type: "dir",
      children: ["bench-results.log", "config.toml", "README.md"]
    },
    "/home/aakashd/bench/anchor/bench-results.log": {
      type: "file",
      content: "[WARN] worker_threads=4 (16 cores available on Home Workstation)\n[INFO] ws_msg_per_sec=14280 p99_latency=4.2ms\n"
    },
    "/home/aakashd/bench/anchor/config.toml": {
      type: "file",
      content: "worker_threads = 4\nbind = \"0.0.0.0:8443\"\n"
    },
    "/home/aakashd/bench/anchor/README.md": {
      type: "file",
      content: "# Anchor Benchmarks\nRun `pytest` or inspect `bench-results.log`.\n"
    }
  };

  const CLI_AGENTS = ["agy", "opencode", "kiro-cli", "pi", "claude", "codex"];

  const SHELL_COMMANDS = [
    "ls", "cd", "pwd", "cat", "head", "tail", "wc", "mkdir", "touch", "rm",
    "cp", "mv", "echo", "grep", "find", "tree", "du", "stat", "file", "chmod",
    "chown", "ln", "sort", "uniq", "tr", "cut", "sed", "awk", "whoami", "id",
    "hostname", "uname", "date", "uptime", "which", "type", "env", "export",
    "printenv", "ps", "pgrep", "kill", "pkill", "killall", "top", "htop",
    "free", "df", "ss", "ip", "ping", "curl", "wget", "systemctl", "journalctl",
    "sudo", "pacman", "apt", "uv", "pip", "npm", "cargo", "docker", "git",
    "pytest", "python3", "node", "clear", "history", "help", "man", "exit",
    "true", "false", "sleep",
    ...CLI_AGENTS
  ];

  const state = {
    view: "workspace", // login | signup | workspace | devices | settings
    remoteOnline: true,
    singleDeviceMode: false,
    emptyMode: false,
    activeWorkspaceId: "ws-1",
    pendingRevokeDeviceId: null,
    renamingDeviceId: null,
    user: {
      name: "Aakash Dev",
      email: "aakash@anchor.dev",
      initials: "AD"
    },
    devices: [
      { id: "d-1", name: "Current device", type: "Laptop", online: true, isCurrent: true },
      { id: "d-2", name: "Home Workstation", type: "Desktop", online: true, isCurrent: false },
      { id: "d-3", name: "Studio Mac", type: "Desktop", online: false, isCurrent: false }
    ],
    workspaces: [
      {
        id: "ws-1",
        name: "Anchor Core",
        status: "Running",
        lastActive: "Just now",
        host: "Current device",
        control: "Current device",
        sandbox: "Current device",
        summary: "2 tabs · agy, opencode",
        activeTabId: "t-1",
        tabs: [
          {
            id: "t-1",
            title: "agy",
            cli: "agy",
            cwd: "/home/aakashd/Projects/Anchor",
            working: true,
            env: { USER: "aakashd", HOME: "/home/aakashd", SHELL: "/bin/bash", TERM: "xterm-256color" },
            history: ["agy", "git status --short", "pytest server/tests/auth/ -q"],
            historyIndex: -1,
            lines: [
              { type: "sys", text: "Anchor PTY attached · workspace=Anchor Core · host=current-device" },
              { type: "cmd", prompt: "aakashd@current-device:~/Projects/Anchor$", text: "agy" },
              { type: "out", text: "Antigravity CLI (agy) attached to ~/Projects/Anchor", cls: "ansi-cyan" },
              { type: "cmd", prompt: "aakashd@current-device:~/Projects/Anchor$", text: "git status --short" },
              { type: "out", text: " M server/src/server/auth/middleware.py\n M desktop/design/index.html", cls: "ansi-amber" },
              { type: "cmd", prompt: "aakashd@current-device:~/Projects/Anchor$", text: "pytest server/tests/auth/ -q" },
              { type: "out", text: "14 passed in 1.28s", cls: "ansi-green" }
            ]
          },
          {
            id: "t-2",
            title: "opencode",
            cli: "opencode",
            cwd: "/home/aakashd/Projects/Anchor/desktop/design",
            working: false,
            env: { USER: "aakashd", HOME: "/home/aakashd", SHELL: "/bin/bash", TERM: "xterm-256color" },
            history: ["opencode", "ls -la"],
            historyIndex: -1,
            lines: [
              { type: "sys", text: "Anchor PTY attached · workspace=Anchor Core · host=current-device" },
              { type: "cmd", prompt: "aakashd@current-device:~/Projects/Anchor/desktop/design$", text: "opencode" },
              { type: "out", text: "OpenCode CLI ready in ~/Projects/Anchor/desktop/design", cls: "ansi-cyan" },
              { type: "cmd", prompt: "aakashd@current-device:~/Projects/Anchor/desktop/design$", text: "ls -la" },
              { type: "out", text: "-rw-r--r--  aakashd   7100  DESIGN.md\n-rw-r--r--  aakashd  25400  app.js\n-rw-r--r--  aakashd  26100  index.html\n-rw-r--r--  aakashd  25900  styles.css" }
            ]
          }
        ]
      },
      {
        id: "ws-2",
        name: "Home Benchmarks",
        status: "Waiting for input",
        lastActive: "4m ago",
        host: "Home Workstation",
        control: "Current device",
        sandbox: "Home Workstation",
        summary: "2 tabs · kiro-cli, bash",
        activeTabId: "t-3",
        tabs: [
          {
            id: "t-3",
            title: "kiro-cli",
            cli: "kiro-cli",
            cwd: "/home/aakashd/bench/anchor",
            working: false,
            env: { USER: "aakashd", HOME: "/home/aakashd", SHELL: "/bin/bash", TERM: "xterm-256color" },
            history: ["kiro-cli", "cat bench-results.log"],
            historyIndex: -1,
            lines: [
              { type: "sys", text: "Anchor PTY attached · workspace=Home Benchmarks · host=home-workstation" },
              { type: "cmd", prompt: "aakashd@home-workstation:~/bench/anchor$", text: "kiro-cli" },
              { type: "out", text: "Kiro CLI ready in ~/bench/anchor", cls: "ansi-cyan" },
              { type: "cmd", prompt: "aakashd@home-workstation:~/bench/anchor$", text: "cat bench-results.log" },
              { type: "out", text: "[WARN] worker_threads=4 (16 cores available on Home Workstation)\n[INFO] ws_msg_per_sec=14280 p99_latency=4.2ms", cls: "ansi-amber" }
            ]
          },
          {
            id: "t-4",
            title: "bash",
            cli: "bash",
            cwd: "/home/aakashd/bench/anchor",
            working: false,
            env: { USER: "aakashd", HOME: "/home/aakashd", SHELL: "/bin/bash", TERM: "xterm-256color" },
            history: ["cat config.toml"],
            historyIndex: -1,
            lines: [
              { type: "sys", text: "Anchor PTY attached · workspace=Home Benchmarks · host=home-workstation" },
              { type: "cmd", prompt: "aakashd@home-workstation:~/bench/anchor$", text: "cat config.toml" },
              { type: "out", text: "worker_threads = 4\nbind = \"0.0.0.0:8443\"" }
            ]
          }
        ]
      },
      {
        id: "ws-3",
        name: "Cache Sync",
        status: "Idle",
        lastActive: "19m ago",
        host: "Current device",
        control: "Current device",
        sandbox: "Current device",
        summary: "1 tab · pi",
        activeTabId: "t-5",
        tabs: [
          {
            id: "t-5",
            title: "pi",
            cli: "pi",
            cwd: "/home/aakashd/Projects/Anchor/desktop",
            working: false,
            env: { USER: "aakashd", HOME: "/home/aakashd", SHELL: "/bin/bash", TERM: "xterm-256color" },
            history: ["pi", "ls -la"],
            historyIndex: -1,
            lines: [
              { type: "sys", text: "Anchor PTY attached · workspace=Cache Sync · host=current-device" },
              { type: "cmd", prompt: "aakashd@current-device:~/Projects/Anchor/desktop$", text: "pi" },
              { type: "out", text: "Pi CLI attached in ~/Projects/Anchor/desktop", cls: "ansi-cyan" },
              { type: "cmd", prompt: "aakashd@current-device:~/Projects/Anchor/desktop$", text: "ls -la" },
              { type: "out", text: "drwxr-xr-x  design\n-rw-r--r--  package.json\ndrwxr-xr-x  src", cls: "ansi-blue" }
            ]
          }
        ]
      }
    ]
  };

  const el = {
    viewLogin: document.getElementById("view-login"),
    viewSignup: document.getElementById("view-signup"),
    appShell: document.getElementById("app-shell"),
    sidebarResizer: document.getElementById("sidebar-resizer"),

    paneWorkspace: document.getElementById("pane-workspace"),
    paneDevices: document.getElementById("pane-devices"),
    paneSettings: document.getElementById("pane-settings"),

    workspaceList: document.getElementById("workspace-list"),
    navWorkspacesCount: document.getElementById("nav-workspaces-count"),
    navDevicesCount: document.getElementById("nav-devices-count"),
    emptyWorkspace: document.getElementById("empty-workspace"),
    workspaceDetail: document.getElementById("workspace-detail"),

    detailTitle: document.getElementById("detail-title"),

    workspaceMenuBtn: document.getElementById("workspace-menu-btn"),
    workspaceMenu: document.getElementById("workspace-menu"),
    actionTogglePause: document.getElementById("action-toggle-pause"),
    actionDeleteWorkspace: document.getElementById("action-delete-workspace"),

    pauseBanner: document.getElementById("pause-banner"),
    pauseBannerText: document.getElementById("pause-banner-text"),

    terminalShell: document.getElementById("terminal-shell"),
    terminalTabs: document.getElementById("terminal-tabs"),
    addTerminalTab: document.getElementById("add-terminal-tab"),
    terminalScroll: document.getElementById("terminal-scroll"),
    terminalOutput: document.getElementById("terminal-output"),
    terminalForm: document.getElementById("terminal-form"),
    terminalPrompt: document.getElementById("terminal-prompt"),
    terminalInput: document.getElementById("terminal-input"),
    workingIndicator: document.getElementById("working-indicator"),
    workingIndicatorText: document.getElementById("working-indicator-text"),

    devicesList: document.getElementById("devices-list"),

    sidebarAvatar: document.getElementById("sidebar-avatar"),
    sidebarUserName: document.getElementById("sidebar-user-name"),
    sidebarUserEmail: document.getElementById("sidebar-user-email"),
    openSettingsBtn: document.getElementById("open-settings-btn"),
    settingsAvatar: document.getElementById("settings-avatar"),
    settingsName: document.getElementById("settings-name"),
    settingsEmail: document.getElementById("settings-email"),

    modalNewWorkspace: document.getElementById("modal-new-workspace"),
    newWorkspaceForm: document.getElementById("new-workspace-form"),
    newWorkspaceName: document.getElementById("new-workspace-name"),
    newWorkspaceSandboxWrap: document.getElementById("new-workspace-sandbox-wrap"),
    newWorkspaceSandbox: document.getElementById("new-workspace-sandbox"),
    newWorkspacePath: document.getElementById("new-workspace-path"),

    modalRevoke: document.getElementById("modal-revoke"),
    revokeCopy: document.getElementById("revoke-copy"),

    simRemoteOnline: document.getElementById("sim-remote-online"),
    simSingleDevice: document.getElementById("sim-single-device"),
    simEmptyWorkspaces: document.getElementById("sim-empty-workspaces")
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function badgeHtml(kind, text) {
    return `<span class="role-badge role-${kind}">${ICONS[kind]}${escapeHtml(text)}</span>`;
  }

  function loggedInDevices() {
    return state.singleDeviceMode ? state.devices.slice(0, 1) : state.devices;
  }

  function sandboxOptionsForDevices(devs) {
    return devs.map((d) => ({ value: d.name, label: d.name }));
  }

  function populateSandboxSelect(selectEl, selectedValue) {
    const opts = sandboxOptionsForDevices(loggedInDevices());
    selectEl.innerHTML = opts
      .map((o) => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`)
      .join("");
    const hasSelected = opts.some((o) => o.value === selectedValue);
    selectEl.value = hasSelected ? selectedValue : opts[0].value;
  }

  function visibleWorkspaces() {
    if (state.emptyMode) return [];
    if (state.singleDeviceMode) {
      return state.workspaces.filter((w) => w.host === "Current device");
    }
    return state.workspaces;
  }

  function activeWorkspace() {
    const list = visibleWorkspaces();
    if (list.length === 0) return null;
    let ws = list.find((w) => w.id === state.activeWorkspaceId);
    if (!ws) {
      ws = list[0];
      state.activeWorkspaceId = ws.id;
    }
    return ws;
  }

  function activeTab(ws) {
    if (!ws || ws.tabs.length === 0) return null;
    let tab = ws.tabs.find((t) => t.id === ws.activeTabId);
    if (!tab) {
      tab = ws.tabs[0];
      ws.activeTabId = tab.id;
    }
    return tab;
  }

  function effectiveStatus(ws) {
    if (ws.host === "Home Workstation" && !state.remoteOnline) {
      return "Paused";
    }
    return ws.status;
  }

  function statusDotClass(status) {
    if (status === "Running") return "running";
    if (status === "Waiting for input") return "waiting";
    if (status === "Paused") return "paused";
    return "idle";
  }

  function hostSlug(hostName) {
    return hostName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "localhost";
  }

  function formatTilde(absPath) {
    if (absPath === "/home/aakashd") return "~";
    if (absPath.startsWith("/home/aakashd/")) return "~/" + absPath.slice("/home/aakashd/".length);
    return absPath;
  }

  function tabPrompt(ws, tab) {
    return `aakashd@${hostSlug(ws.host)}:${formatTilde(tab.cwd)}$`;
  }

  function workspaceSummaryText(ws) {
    const names = ws.tabs.map((t) => t.title).join(", ");
    return `${ws.tabs.length} ${ws.tabs.length === 1 ? "tab" : "tabs"} · ${names}`;
  }

  function resolvePath(cwd, inputPath) {
    if (!inputPath || inputPath === "~") return "/home/aakashd";
    let raw = inputPath;
    if (raw.startsWith("~/")) raw = "/home/aakashd/" + raw.slice(2);
    const base = raw.startsWith("/") ? [] : cwd.split("/").filter(Boolean);
    const parts = raw.split("/").filter(Boolean);
    for (const p of parts) {
      if (p === ".") continue;
      if (p === "..") base.pop();
      else base.push(p);
    }
    return "/" + base.join("/");
  }

  function parentAndName(absPath) {
    const parts = absPath.split("/").filter(Boolean);
    const name = parts.pop() || "";
    const parent = "/" + parts.join("/");
    return { parent, name };
  }

  function tokenizeCommand(str) {
    const tokens = [];
    let cur = "";
    let quote = null;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (quote) {
        if (ch === quote) quote = null;
        else cur += ch;
      } else if (ch === "\"" || ch === "'") {
        quote = ch;
      } else if (/\s/.test(ch)) {
        if (cur) {
          tokens.push(cur);
          cur = "";
        }
      } else {
        cur += ch;
      }
    }
    if (cur) tokens.push(cur);
    return tokens;
  }

  function runSingleCommand(ws, tab, rawCmd) {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;

    let redirectMode = null;
    let redirectTarget = null;
    let cmdPart = trimmed;
    const appendMatch = trimmed.match(/^(.*?)\s*>>\s*(\S+)$/);
    const writeMatch = !appendMatch && trimmed.match(/^(.*?)\s*>\s*(\S+)$/);
    if (appendMatch) {
      cmdPart = appendMatch[1];
      redirectTarget = resolvePath(tab.cwd, appendMatch[2]);
      redirectMode = "append";
    } else if (writeMatch) {
      cmdPart = writeMatch[1];
      redirectTarget = resolvePath(tab.cwd, writeMatch[2]);
      redirectMode = "write";
    }

    const args = tokenizeCommand(cmdPart);
    if (args.length === 0) return;
    let cmd = args[0].replace(/^\\/, "");
    let rest = args.slice(1);
    if (cmd === "sudo" && rest.length > 0) {
      cmd = rest[0].replace(/^\\/, "");
      rest = rest.slice(1);
    }

    const emit = (text, styleClass = "") => {
      if (redirectTarget) {
        const { parent, name } = parentAndName(redirectTarget);
        const parentNode = vfs[parent];
        if (!parentNode || parentNode.type !== "dir") {
          tab.lines.push({ type: "out", text: `bash: ${redirectTarget}: No such file or directory`, cls: "ansi-red" });
          return;
        }
        if (!parentNode.children.includes(name)) parentNode.children.push(name);
        const existing = vfs[redirectTarget]?.content || "";
        vfs[redirectTarget] = {
          type: "file",
          content: redirectMode === "append" ? existing + text + "\n" : text + "\n"
        };
        return;
      }
      if (text !== "") {
        tab.lines.push({ type: "out", text, cls: styleClass });
      }
    };

    if (CLI_AGENTS.includes(cmd)) {
      tab.cli = cmd;
      tab.title = cmd;
      tab.working = true;
      emit(`${cmd} started in ${formatTilde(tab.cwd)} (host: ${ws.host})`, "ansi-cyan");
      return;
    }

    switch (cmd) {
      case "clear":
        tab.lines = [];
        return;

      case "pwd":
        emit(tab.cwd);
        return;

      case "whoami":
        emit(tab.env.USER || "aakashd");
        return;

      case "id":
        emit(`uid=1000(${tab.env.USER || "aakashd"}) gid=1000(aakashd) groups=1000(aakashd),998(wheel)`);
        return;

      case "hostname":
        emit(hostSlug(ws.host));
        return;

      case "uname":
        if (rest.includes("-a")) {
          emit(`Linux ${hostSlug(ws.host)} 6.12.4-arch1-1 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`);
        } else if (rest.includes("-r")) {
          emit("6.12.4-arch1-1");
        } else {
          emit("Linux");
        }
        return;

      case "date":
        emit(new Date().toString());
        return;

      case "uptime":
        emit(" 16:07:09 up 4 days,  7:20,  1 user,  load average: 0.42, 0.38, 0.31");
        return;

      case "echo": {
        const expanded = rest.map((t) =>
          t.replace(/\$(\w+)/g, (_, k) => tab.env[k] ?? "")
        );
        emit(expanded.join(" "));
        return;
      }

      case "env":
      case "printenv":
        emit(Object.entries(tab.env).map(([k, v]) => `${k}=${v}`).join("\n"));
        return;

      case "export":
        for (const item of rest) {
          const eq = item.indexOf("=");
          if (eq > 0) {
            tab.env[item.slice(0, eq)] = item.slice(eq + 1);
          }
        }
        return;

      case "which":
        if (!rest[0]) {
          emit("which: missing argument", "ansi-red");
        } else if (SHELL_COMMANDS.includes(rest[0])) {
          emit(`/usr/bin/${rest[0]}`);
        } else {
          emit(`${rest[0]} not found`, "ansi-red");
        }
        return;

      case "cd": {
        const target = resolvePath(tab.cwd, rest[0] || "~");
        const node = vfs[target];
        if (!node) {
          emit(`bash: cd: ${rest[0]}: No such file or directory`, "ansi-red");
        } else if (node.type !== "dir") {
          emit(`bash: cd: ${rest[0]}: Not a directory`, "ansi-red");
        } else {
          tab.cwd = target;
        }
        return;
      }

      case "ls": {
        const flags = rest.filter((a) => a.startsWith("-")).join("");
        const pathArg = rest.find((a) => !a.startsWith("-"));
        const target = resolvePath(tab.cwd, pathArg || ".");
        const node = vfs[target];
        if (!node) {
          emit(`ls: cannot access '${pathArg || target}': No such file or directory`, "ansi-red");
          return;
        }
        if (node.type === "file") {
          emit(pathArg || target);
          return;
        }
        const showAll = flags.includes("a");
        const longFmt = flags.includes("l");
        let items = [...node.children].sort();
        if (showAll) items = [".", "..", ...items];
        else items = items.filter((n) => !n.startsWith("."));

        if (longFmt) {
          const lines = items.map((name) => {
            if (name === "." || name === "..") return `drwxr-xr-x  aakashd  4096  ${name}`;
            const childPath = (target === "/" ? "" : target) + "/" + name;
            const child = vfs[childPath];
            const isDir = child?.type === "dir";
            const size = isDir ? 4096 : (child?.content?.length || 128);
            return `${isDir ? "drwxr-xr-x" : "-rw-r--r--"}  aakashd  ${String(size).padStart(5)}  ${name}${isDir ? "/" : ""}`;
          });
          emit(lines.join("\n"));
        } else {
          emit(items.join("  "), "ansi-blue");
        }
        return;
      }

      case "cat": {
        if (!rest[0]) {
          emit("cat: missing file operand", "ansi-red");
          return;
        }
        const target = resolvePath(tab.cwd, rest[0]);
        const node = vfs[target];
        if (!node) emit(`cat: ${rest[0]}: No such file or directory`, "ansi-red");
        else if (node.type === "dir") emit(`cat: ${rest[0]}: Is a directory`, "ansi-red");
        else emit(node.content.replace(/\n$/, ""));
        return;
      }

      case "head":
      case "tail": {
        const fileArg = rest.find((a) => !a.startsWith("-"));
        if (!fileArg) {
          emit(`${cmd}: missing file operand`, "ansi-red");
          return;
        }
        const target = resolvePath(tab.cwd, fileArg);
        const node = vfs[target];
        if (!node || node.type !== "file") {
          emit(`${cmd}: cannot open '${fileArg}' for reading: No such file`, "ansi-red");
          return;
        }
        const lines = node.content.replace(/\n$/, "").split("\n");
        const slice = cmd === "head" ? lines.slice(0, 10) : lines.slice(-10);
        emit(slice.join("\n"));
        return;
      }

      case "wc": {
        const fileArg = rest.find((a) => !a.startsWith("-"));
        if (!fileArg) {
          emit("wc: missing file operand", "ansi-red");
          return;
        }
        const target = resolvePath(tab.cwd, fileArg);
        const node = vfs[target];
        if (!node || node.type !== "file") {
          emit(`wc: ${fileArg}: No such file`, "ansi-red");
          return;
        }
        const lines = node.content.split("\n").length - 1;
        const words = node.content.trim().split(/\s+/).filter(Boolean).length;
        const bytes = node.content.length;
        emit(`  ${lines}  ${words}  ${bytes} ${fileArg}`);
        return;
      }

      case "mkdir": {
        const dirArg = rest.find((a) => !a.startsWith("-"));
        if (!dirArg) {
          emit("mkdir: missing operand", "ansi-red");
          return;
        }
        const target = resolvePath(tab.cwd, dirArg);
        if (vfs[target]) {
          emit(`mkdir: cannot create directory '${dirArg}': File exists`, "ansi-red");
          return;
        }
        const { parent, name } = parentAndName(target);
        if (!vfs[parent] || vfs[parent].type !== "dir") {
          emit(`mkdir: cannot create directory '${dirArg}': No such file or directory`, "ansi-red");
          return;
        }
        vfs[parent].children.push(name);
        vfs[target] = { type: "dir", children: [] };
        return;
      }

      case "touch": {
        const fileArg = rest[0];
        if (!fileArg) {
          emit("touch: missing file operand", "ansi-red");
          return;
        }
        const target = resolvePath(tab.cwd, fileArg);
        if (!vfs[target]) {
          const { parent, name } = parentAndName(target);
          if (!vfs[parent] || vfs[parent].type !== "dir") {
            emit(`touch: cannot touch '${fileArg}': No such file or directory`, "ansi-red");
            return;
          }
          vfs[parent].children.push(name);
          vfs[target] = { type: "file", content: "" };
        }
        return;
      }

      case "rm": {
        const recursive = rest.some((a) => a.includes("r") || a.includes("R"));
        const targetArg = rest.find((a) => !a.startsWith("-"));
        if (!targetArg) {
          emit("rm: missing operand", "ansi-red");
          return;
        }
        const target = resolvePath(tab.cwd, targetArg);
        const node = vfs[target];
        if (!node) {
          emit(`rm: cannot remove '${targetArg}': No such file or directory`, "ansi-red");
          return;
        }
        if (node.type === "dir" && !recursive) {
          emit(`rm: cannot remove '${targetArg}': Is a directory`, "ansi-red");
          return;
        }
        const { parent, name } = parentAndName(target);
        if (vfs[parent]) {
          vfs[parent].children = vfs[parent].children.filter((c) => c !== name);
        }
        delete vfs[target];
        return;
      }

      case "cp":
      case "mv": {
        if (rest.length < 2) {
          emit(`${cmd}: missing file operand`, "ansi-red");
          return;
        }
        const src = resolvePath(tab.cwd, rest[0]);
        const dst = resolvePath(tab.cwd, rest[1]);
        const srcNode = vfs[src];
        if (!srcNode || srcNode.type !== "file") {
          emit(`${cmd}: cannot stat '${rest[0]}': No such file`, "ansi-red");
          return;
        }
        const { parent, name } = parentAndName(dst);
        if (!vfs[parent] || vfs[parent].type !== "dir") {
          emit(`${cmd}: cannot create '${rest[1]}': No such file or directory`, "ansi-red");
          return;
        }
        if (!vfs[parent].children.includes(name)) vfs[parent].children.push(name);
        vfs[dst] = { type: "file", content: srcNode.content };
        if (cmd === "mv") {
          const srcParent = parentAndName(src);
          if (vfs[srcParent.parent]) {
            vfs[srcParent.parent].children = vfs[srcParent.parent].children.filter((c) => c !== srcParent.name);
          }
          delete vfs[src];
        }
        return;
      }

      case "grep": {
        const pattern = rest.find((a) => !a.startsWith("-"));
        const fileArg = rest.filter((a) => !a.startsWith("-"))[1];
        if (!pattern || !fileArg) {
          emit("Usage: grep [-in] <pattern> <file>", "ansi-muted");
          return;
        }
        const target = resolvePath(tab.cwd, fileArg);
        const node = vfs[target];
        if (!node || node.type !== "file") {
          emit(`grep: ${fileArg}: No such file`, "ansi-red");
          return;
        }
        const insensitive = rest.some((a) => a.includes("i"));
        const regex = new RegExp(pattern, insensitive ? "i" : "");
        const matches = node.content
          .split("\n")
          .map((line, idx) => ({ line, idx: idx + 1 }))
          .filter((x) => regex.test(x.line));
        if (matches.length) {
          emit(matches.map((m) => `${m.idx}:${m.line}`).join("\n"), "ansi-cyan");
        }
        return;
      }

      case "find": {
        const base = resolvePath(tab.cwd, rest[0] || ".");
        const results = Object.keys(vfs)
          .filter((k) => k === base || k.startsWith(base === "/" ? "/" : base + "/"))
          .sort()
          .map((k) => (k === base ? "." : "." + k.slice(base.length)));
        emit(results.join("\n"));
        return;
      }

      case "ps":
        emit(
          "  PID TTY          TIME CMD\n" +
          " 1042 pts/0    00:00:00 bash\n" +
          (tab.cli !== "bash" ? ` 1088 pts/0    00:00:04 ${tab.cli}\n` : "") +
          " 1205 pts/0    00:00:00 ps"
        );
        return;

      case "pgrep": {
        const pat = rest.find((a) => !a.startsWith("-")) || "";
        if (pat && tab.cli !== "bash" && tab.cli.includes(pat)) {
          emit(`1088 ${tab.cli}`);
        } else if (pat && "bash".includes(pat)) {
          emit("1042 bash");
        }
        return;
      }

      case "kill":
      case "pkill":
      case "killall": {
        const target = rest.find((a) => !a.startsWith("-"));
        if (!target) {
          emit(`${cmd}: not enough arguments`, "ansi-red");
          return;
        }
        if (tab.cli !== "bash" && (target === "1088" || target === tab.cli || tab.cli.includes(target))) {
          const stopped = tab.cli;
          tab.working = false;
          tab.cli = "bash";
          tab.title = "bash";
          emit(`[1]+  Terminated              ${stopped}`, "ansi-amber");
        } else if (target === "1042" || target === "bash") {
          emit(`${cmd}: cannot kill active shell pts/0`, "ansi-muted");
        } else {
          emit(`${cmd}: (${target}) - No such process`, "ansi-muted");
        }
        return;
      }

      case "top":
      case "htop":
        emit(
          `top - 16:33:26 up 4 days,  7:46,  1 user,  load average: 0.42, 0.38, 0.31\n` +
          `Tasks: 142 total,   1 running, 141 sleeping\n` +
          `%Cpu(s):  6.4 us,  1.8 sy,  0.0 ni, 91.5 id\n` +
          `MiB Mem :  31840.0 total,  14210.4 free,   8612.2 used\n` +
          `  1088 aakashd   20   0  412m  84m S   4.2  0.3  0:04.12 ${tab.cli}\n` +
          `  1042 aakashd   20   0   14m   6m S   0.0  0.0  0:00.14 bash`
        );
        return;

      case "tree": {
        const base = resolvePath(tab.cwd, rest[0] || ".");
        const entries = Object.keys(vfs)
          .filter((k) => k === base || k.startsWith(base === "/" ? "/" : base + "/"))
          .sort();
        emit(entries.map((k) => (k === base ? "." : k.slice(base.length + 1))).join("\n"), "ansi-blue");
        return;
      }

      case "du":
        emit(`4.0K\t${rest[0] || "."}\n128K\ttotal`);
        return;

      case "stat":
      case "file": {
        const f = rest.find((a) => !a.startsWith("-")) || ".";
        const target = resolvePath(tab.cwd, f);
        const node = vfs[target];
        if (!node) {
          emit(`${cmd}: cannot stat '${f}': No such file or directory`, "ansi-red");
        } else if (cmd === "file") {
          emit(`${f}: ${node.type === "dir" ? "directory" : "ASCII text"}`);
        } else {
          emit(`  File: ${f}\n  Size: ${node.type === "dir" ? 4096 : node.content.length}\tType: ${node.type}`);
        }
        return;
      }

      case "chmod":
      case "chown":
      case "ln":
      case "true":
      case "sleep":
        return;

      case "false":
        return;

      case "sort":
      case "uniq":
      case "tr":
      case "cut":
      case "sed":
      case "awk": {
        const f = rest.find((a) => !a.startsWith("-") && vfs[resolvePath(tab.cwd, a)]?.type === "file");
        if (f) {
          const lines = vfs[resolvePath(tab.cwd, f)].content.replace(/\n$/, "").split("\n");
          emit((cmd === "sort" ? lines.sort() : lines).join("\n"));
        } else {
          emit(`${cmd}: executed`, "ansi-muted");
        }
        return;
      }

      case "type":
        if (!rest[0]) emit("type: missing argument", "ansi-red");
        else if (SHELL_COMMANDS.includes(rest[0])) emit(`${rest[0]} is /usr/bin/${rest[0]}`);
        else emit(`bash: type: ${rest[0]}: not found`, "ansi-red");
        return;

      case "ip":
        emit("1: lo: <LOOPBACK,UP> inet 127.0.0.1/8\n2: wlan0: <BROADCAST,MULTICAST,UP> inet 192.168.1.42/24");
        return;

      case "ss":
        emit("Netid  State   Local Address:Port   Peer Address:Port\ntcp    LISTEN  0.0.0.0:8443         0.0.0.0:*");
        return;

      case "ping": {
        const host = rest.find((a) => !a.startsWith("-")) || "localhost";
        emit(`PING ${host} (127.0.0.1) 56(84) bytes of data.\n64 bytes from ${host}: icmp_seq=1 ttl=64 time=0.24 ms\n--- ${host} ping statistics ---\n1 packets transmitted, 1 received, 0% packet loss`);
        return;
      }

      case "curl":
      case "wget":
        emit(`HTTP/1.1 200 OK\nContent-Type: application/json\n{"status":"ok","host":"${hostSlug(ws.host)}"}`, "ansi-cyan");
        return;

      case "systemctl":
        emit("anchor-daemon.service  loaded active running  Anchor Host Agent Daemon", "ansi-green");
        return;

      case "journalctl":
        emit(`Dec 13 16:33:00 ${hostSlug(ws.host)} anchor[1042]: PTY session active in ${formatTilde(tab.cwd)}`);
        return;

      case "pacman":
      case "apt":
      case "uv":
      case "pip":
      case "npm":
      case "cargo":
      case "docker":
        emit(`${cmd} ${rest.join(" ")}: ok`, "ansi-cyan");
        return;

      case "free":
        emit(
          "               total        used        free      shared  buff/cache   available\n" +
          "Mem:            31Gi       8.4Gi        14Gi       412Mi       8.6Gi        22Gi\n" +
          "Swap:          8.0Gi          0B       8.0Gi"
        );
        return;

      case "df":
        emit(
          "Filesystem      Size  Used Avail Use% Mounted on\n" +
          "/dev/nvme0n1p2  930G  214G  669G  25% /\n" +
          "tmpfs            16G  1.2M   16G   1% /tmp"
        );
        return;

      case "git": {
        const sub = rest[0] || "status";
        if (sub === "status") {
          emit("On branch main\nChanges not staged for commit:\n  modified:   server/src/server/auth/middleware.py\n  modified:   desktop/design/index.html", "ansi-amber");
        } else if (sub === "branch") {
          emit("* main\n  feat/desktop-terminal", "ansi-green");
        } else if (sub === "log") {
          emit("a4f91c2 (HEAD -> main) Add multi-tab Linux workspace terminal\n82d10e4 Sync FastAPI workspace router\n19c7b01 Initial Anchor setup", "ansi-cyan");
        } else {
          emit(`git ${sub}: clean working tree`);
        }
        return;
      }

      case "pytest":
        emit("14 passed in 1.28s", "ansi-green");
        return;

      case "python3":
        emit("Python 3.12.7");
        return;

      case "node":
        emit("v22.11.0");
        return;

      case "history":
        emit(tab.history.map((h, i) => `  ${String(i + 1).padStart(3)}  ${h}`).join("\n"));
        return;

      case "help":
      case "man":
        emit(
          "Available Linux & CLI commands:\n" +
          "  CLIs:    agy, opencode, kiro-cli, pi, claude, codex\n" +
          "  Files:   ls, cd, pwd, cat, head, tail, wc, mkdir, touch, rm, cp, mv, grep, find\n" +
          "  System:  whoami, id, hostname, uname, date, uptime, env, export, which, ps, free, df\n" +
          "  Dev:     git, pytest, python3, node\n" +
          "  Shell:   echo, clear, history, help, exit  (Ctrl+T new tab, Ctrl+L clear, Ctrl+C interrupt)",
          "ansi-cyan"
        );
        return;

      case "exit":
        emit("exit (close tab with × or open another tab with +)", "ansi-muted");
        return;

      default:
        emit(`bash: ${cmd}: command not found (type 'help' for available commands)`, "ansi-red");
    }
  }

  function executeCommandLine(ws, tab, rawLine) {
    const promptStr = tabPrompt(ws, tab);
    tab.lines.push({ type: "cmd", prompt: promptStr, text: rawLine });
    if (rawLine.trim()) {
      tab.history.push(rawLine.trim());
    }
    tab.historyIndex = -1;

    const segments = rawLine.split(/\s*(?:&&|;)\s*/).filter(Boolean);
    for (const seg of segments) {
      runSingleCommand(ws, tab, seg);
    }

    ws.lastActive = "Just now";
    ws.summary = workspaceSummaryText(ws);
    if (ws.status === "Waiting for input" || ws.status === "Idle") {
      ws.status = "Running";
    }
  }

  function addTabToWorkspace(ws, cli = "bash") {
    if (!ws) return;
    const isCli = cli !== "bash";
    const newTab = {
      id: `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: cli,
      cli,
      cwd: ws.tabs[0]?.cwd || "/home/aakashd/Projects/Anchor",
      working: isCli,
      env: { USER: "aakashd", HOME: "/home/aakashd", SHELL: "/bin/bash", TERM: "xterm-256color" },
      history: isCli ? [cli] : [],
      historyIndex: -1,
      lines: [
        { type: "sys", text: `New terminal tab opened · workspace=${ws.name} · host=${hostSlug(ws.host)}` }
      ]
    };
    if (isCli) {
      newTab.lines.push({
        type: "cmd",
        prompt: tabPrompt(ws, newTab),
        text: cli
      });
      newTab.lines.push({
        type: "out",
        text: `${cli} started in ${formatTilde(newTab.cwd)}`,
        cls: "ansi-cyan"
      });
    }
    ws.tabs.push(newTab);
    ws.activeTabId = newTab.id;
    ws.summary = workspaceSummaryText(ws);
    ws.lastActive = "Just now";
    renderAll();
    el.terminalInput.focus();
  }

  function closeTabInWorkspace(ws, tabId) {
    if (!ws) return;
    if (ws.tabs.length <= 1) {
      // Reset single remaining tab to clean bash
      const only = ws.tabs[0];
      only.title = "bash";
      only.cli = "bash";
      only.working = false;
      only.lines = [{ type: "sys", text: `Terminal reset · workspace=${ws.name}` }];
    } else {
      const idx = ws.tabs.findIndex((t) => t.id === tabId);
      ws.tabs = ws.tabs.filter((t) => t.id !== tabId);
      if (ws.activeTabId === tabId) {
        const next = ws.tabs[Math.max(0, idx - 1)] || ws.tabs[0];
        ws.activeTabId = next.id;
      }
    }
    ws.summary = workspaceSummaryText(ws);
    renderAll();
  }

  function syncInspectorButtons() {
    document.querySelectorAll(".inspector-btn").forEach((btn) => {
      const target = btn.getAttribute("data-jump");
      btn.classList.toggle("active", target === state.view);
    });
  }

  function syncUserDisplay() {
    el.sidebarAvatar.textContent = state.user.initials;
    el.sidebarUserName.textContent = state.user.name;
    el.sidebarUserEmail.textContent = state.user.email;
    el.settingsAvatar.textContent = state.user.initials;
    el.settingsName.textContent = state.user.name;
    el.settingsEmail.textContent = state.user.email;
  }

  function renderWorkspacesSidebar() {
    const list = visibleWorkspaces();
    el.navWorkspacesCount.textContent = String(list.length);
    el.navDevicesCount.textContent = String(loggedInDevices().length);

    if (list.length === 0) {
      el.workspaceList.innerHTML = `<div style="padding:16px 14px;font-size:12.5px;color:var(--ink-muted);">No open workspaces</div>`;
      return;
    }

    el.workspaceList.innerHTML = list.map((w) => {
      const st = effectiveStatus(w);
      const activeClass = w.id === state.activeWorkspaceId ? "active" : "";
      const actionClass = st === "Waiting for input" ? "needs-action" : "";
      const titleAttr = st === "Waiting for input" ? ` title="Action required: Waiting for input"` : "";
      return `
        <button type="button" class="session-row ${activeClass} ${actionClass}" data-workspace-id="${w.id}"${titleAttr}>
          <div class="session-row-main">
            <span class="session-row-title">${escapeHtml(w.name)}</span>
          </div>
        </button>
      `;
    }).join("");

    el.workspaceList.querySelectorAll(".session-row").forEach((row) => {
      row.addEventListener("click", () => {
        state.activeWorkspaceId = row.getAttribute("data-workspace-id");
        setView("workspace");
        renderAll();
      });
    });
  }

  function renderWorkspaceDetail() {
    const ws = activeWorkspace();
    if (!ws) {
      el.emptyWorkspace.classList.remove("hidden");
      el.workspaceDetail.classList.add("hidden");
      return;
    }

    const tab = activeTab(ws);
    el.emptyWorkspace.classList.add("hidden");
    el.workspaceDetail.classList.remove("hidden");

    const st = effectiveStatus(ws);
    const isHostOfflinePaused = ws.host === "Home Workstation" && !state.remoteOnline;
    const isPaused = st === "Paused";

    el.detailTitle.textContent = ws.name;
    el.actionTogglePause.textContent = ws.status === "Paused" ? "Resume workspace" : "Pause workspace";

    if (isPaused) {
      el.pauseBanner.classList.remove("hidden");
      el.pauseBannerText.innerHTML = isHostOfflinePaused
        ? `<strong>Workspace paused</strong> — Home Workstation's Anchor app is closed. Reopen Anchor on Home Workstation to resume terminal input.`
        : `<strong>Workspace paused</strong> — Paused manually. Use the workspace menu to resume.`;
    } else {
      el.pauseBanner.classList.add("hidden");
    }

    // Terminal tabs bar
    el.terminalTabs.innerHTML = ws.tabs.map((t, idx) => {
      const active = t.id === tab.id ? "active" : "";
      return `
        <div class="term-tab ${active}" role="tab" aria-selected="${t.id === tab.id}" data-tab-id="${t.id}">
          <span class="term-tab-dot ${t.working ? "live" : ""}"></span>
          <span>${idx + 1}: ${escapeHtml(t.title)}</span>
          <button type="button" class="term-tab-close" data-close-tab="${t.id}" title="Close tab" aria-label="Close ${escapeHtml(t.title)} tab">×</button>
        </div>
      `;
    }).join("");

    el.terminalTabs.querySelectorAll(".term-tab").forEach((tabEl) => {
      tabEl.addEventListener("click", (e) => {
        if (e.target.closest("[data-close-tab]")) return;
        ws.activeTabId = tabEl.getAttribute("data-tab-id");
        renderWorkspaceDetail();
        if (!isPaused) el.terminalInput.focus();
      });
    });

    el.terminalTabs.querySelectorAll("[data-close-tab]").forEach((closeBtn) => {
      closeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeTabInWorkspace(ws, closeBtn.getAttribute("data-close-tab"));
      });
    });

    el.addTerminalTab.disabled = isPaused;

    // Terminal scrollback for active tab
    el.terminalOutput.innerHTML = tab.lines.map((line) => {
      if (line.type === "sys") {
        return `<div class="term-line term-sys">${escapeHtml(line.text)}</div>`;
      }
      if (line.type === "cmd") {
        return `<div class="term-line term-cmd-line"><span class="term-prompt">${escapeHtml(line.prompt)}</span><span class="term-cmd-text">${escapeHtml(line.text)}</span></div>`;
      }
      return `<div class="term-line ${line.cls || ""}">${escapeHtml(line.text)}</div>`;
    }).join("");

    const showWorking = tab.working && !isPaused && tab.cli !== "bash";
    el.workingIndicator.classList.toggle("hidden", !showWorking);
    el.workingIndicatorText.textContent = `${tab.cli} running in background…`;

    el.terminalPrompt.textContent = isPaused ? `[paused]$` : tabPrompt(ws, tab);
    el.terminalPrompt.classList.toggle("term-prompt-paused", isPaused);
    el.terminalInput.disabled = isPaused;
    el.terminalInput.placeholder = isPaused
      ? (isHostOfflinePaused ? "Terminal locked while Home Workstation's Anchor app is closed" : "Terminal paused")
      : "Run Linux commands or launch agy, opencode, kiro-cli, pi…";

    el.terminalScroll.scrollTop = el.terminalScroll.scrollHeight;
  }

  function renderDevices() {
    el.devicesList.innerHTML = loggedInDevices().map((d) => {
      const online = d.id === "d-2" ? state.remoteOnline : d.online;
      const hostedCount = state.workspaces.filter((w) => w.host === d.name).length;
      const isRenaming = state.renamingDeviceId === d.id;

      return `
        <div class="device-row" data-device-id="${d.id}">
          <div class="device-main">
            <div class="device-title-line">
              ${isRenaming
                ? `<input type="text" class="rename-input" id="rename-input-${d.id}" value="${escapeHtml(d.name)}" />`
                : `<strong>${escapeHtml(d.name)}</strong>`}
              <span class="device-type-tag">${escapeHtml(d.type)}</span>
              ${d.isCurrent ? `<span class="harness-chip">This device</span>` : ""}
            </div>
            <div class="device-meta-line">
              <span class="status-pill">
                <span class="status-dot ${online ? "running" : "idle"}"></span>
                ${online ? "Online" : "Offline"}
              </span>
              ${badgeHtml("host", `Hosting ${hostedCount} ${hostedCount === 1 ? "workspace" : "workspaces"}`)}
            </div>
          </div>
          <div class="device-actions">
            ${isRenaming
              ? `<button type="button" class="btn-primary" data-save-rename="${d.id}">Save</button>
                 <button type="button" class="btn-secondary" data-cancel-rename="${d.id}">Cancel</button>`
              : `<button type="button" class="btn-secondary" data-rename-device="${d.id}">Rename</button>
                 <button type="button" class="btn-danger" data-revoke-device="${d.id}">Revoke</button>`}
          </div>
        </div>
      `;
    }).join("");

    el.devicesList.querySelectorAll("[data-rename-device]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.renamingDeviceId = btn.getAttribute("data-rename-device");
        renderDevices();
      });
    });

    el.devicesList.querySelectorAll("[data-cancel-rename]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.renamingDeviceId = null;
        renderDevices();
      });
    });

    el.devicesList.querySelectorAll("[data-save-rename]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-save-rename");
        const input = document.getElementById(`rename-input-${id}`);
        const newName = (input?.value || "").trim();
        const dev = state.devices.find((d) => d.id === id);
        if (dev && newName) {
          const oldName = dev.name;
          dev.name = newName;
          state.workspaces.forEach((w) => {
            if (w.host === oldName) w.host = newName;
            if (w.control === oldName) w.control = newName;
            if (w.sandbox === oldName) w.sandbox = newName;
          });
        }
        state.renamingDeviceId = null;
        renderAll();
      });
    });

    el.devicesList.querySelectorAll("[data-revoke-device]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-revoke-device");
        const dev = state.devices.find((d) => d.id === id);
        state.pendingRevokeDeviceId = id;
        el.revokeCopy.textContent = `Revoking "${dev?.name}" signs it out immediately and pauses any workspaces it currently hosts.`;
        el.modalRevoke.classList.remove("hidden");
      });
    });
  }

  function setView(viewName) {
    state.view = viewName;
    const isAuth = viewName === "login" || viewName === "signup";

    el.viewLogin.classList.toggle("hidden", viewName !== "login");
    el.viewSignup.classList.toggle("hidden", viewName !== "signup");
    el.appShell.classList.toggle("hidden", isAuth);

    if (!isAuth) {
      el.paneWorkspace.classList.toggle("hidden", viewName !== "workspace");
      el.paneDevices.classList.toggle("hidden", viewName !== "devices");
      el.paneSettings.classList.toggle("hidden", viewName !== "settings");

      document.querySelectorAll(".nav-tab").forEach((tab) => {
        tab.classList.toggle("active", tab.getAttribute("data-nav") === viewName);
      });
      el.openSettingsBtn.classList.toggle("active", viewName === "settings");
    }

    syncInspectorButtons();
  }

  function renderAll() {
    syncUserDisplay();
    renderWorkspacesSidebar();
    renderWorkspaceDetail();
    renderDevices();
  }

  // Inspector jumps
  document.querySelectorAll(".inspector-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-jump");
      if (target === "new-workspace") {
        setView("workspace");
        openNewWorkspace();
        return;
      }
      el.modalNewWorkspace.classList.add("hidden");
      setView(target);
    });
  });

  // Sidebar nav
  document.querySelectorAll(".nav-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      setView(tab.getAttribute("data-nav"));
    });
  });

  el.openSettingsBtn.addEventListener("click", () => {
    setView("settings");
  });

  // Scenario toggles
  el.simRemoteOnline.addEventListener("change", () => {
    state.remoteOnline = el.simRemoteOnline.checked;
    renderAll();
  });

  el.simSingleDevice.addEventListener("change", () => {
    state.singleDeviceMode = el.simSingleDevice.checked;
    renderAll();
  });

  el.simEmptyWorkspaces.addEventListener("change", () => {
    state.emptyMode = el.simEmptyWorkspaces.checked;
    renderAll();
  });

  // Workspace menu
  el.workspaceMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = el.workspaceMenu.classList.toggle("hidden");
    el.workspaceMenuBtn.setAttribute("aria-expanded", String(!isHidden));
  });

  document.addEventListener("click", () => {
    el.workspaceMenu.classList.add("hidden");
    el.workspaceMenuBtn.setAttribute("aria-expanded", "false");
  });

  el.actionTogglePause.addEventListener("click", () => {
    const ws = activeWorkspace();
    if (!ws) return;
    ws.status = ws.status === "Paused" ? "Running" : "Paused";
    renderAll();
  });

  el.actionDeleteWorkspace.addEventListener("click", () => {
    const ws = activeWorkspace();
    if (!ws) return;
    state.workspaces = state.workspaces.filter((w) => w.id !== ws.id);
    state.activeWorkspaceId = state.workspaces[0]?.id || null;
    renderAll();
  });

  // Add terminal tab button (+)
  el.addTerminalTab.addEventListener("click", () => {
    const ws = activeWorkspace();
    if (!ws || effectiveStatus(ws) === "Paused") return;
    addTabToWorkspace(ws, "bash");
  });

  // Terminal interactions
  el.terminalShell.addEventListener("click", (e) => {
    if (e.target.closest(".terminal-tabbar")) return;
    if (!el.terminalInput.disabled) {
      el.terminalInput.focus();
    }
  });

  el.terminalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const ws = activeWorkspace();
    const tab = activeTab(ws);
    if (!ws || !tab || effectiveStatus(ws) === "Paused") return;
    const raw = el.terminalInput.value;
    el.terminalInput.value = "";
    executeCommandLine(ws, tab, raw);
    renderAll();
    el.terminalInput.focus();
  });

  el.terminalInput.addEventListener("keydown", (e) => {
    const ws = activeWorkspace();
    const tab = activeTab(ws);
    if (!ws || !tab) return;

    if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      tab.lines = [];
      renderWorkspaceDetail();
      return;
    }

    if (e.ctrlKey && e.key.toLowerCase() === "c") {
      e.preventDefault();
      tab.lines.push({
        type: "cmd",
        prompt: tabPrompt(ws, tab),
        text: `${el.terminalInput.value}^C`
      });
      el.terminalInput.value = "";
      renderWorkspaceDetail();
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (tab.history.length === 0) return;
      if (tab.historyIndex === -1) tab.historyIndex = tab.history.length - 1;
      else if (tab.historyIndex > 0) tab.historyIndex--;
      el.terminalInput.value = tab.history[tab.historyIndex] || "";
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (tab.historyIndex === -1) return;
      if (tab.historyIndex < tab.history.length - 1) {
        tab.historyIndex++;
        el.terminalInput.value = tab.history[tab.historyIndex] || "";
      } else {
        tab.historyIndex = -1;
        el.terminalInput.value = "";
      }
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const val = el.terminalInput.value;
      const parts = val.split(/\s+/);
      const last = parts[parts.length - 1] || "";
      if (parts.length === 1) {
        const match = SHELL_COMMANDS.find((c) => c.startsWith(last));
        if (match) el.terminalInput.value = match + " ";
      } else {
        const dirNode = vfs[tab.cwd];
        const match = dirNode?.children?.find((c) => c.startsWith(last));
        if (match) {
          parts[parts.length - 1] = match;
          el.terminalInput.value = parts.join(" ");
        }
      }
    }
  });

  // New workspace modal
  function syncNewWorkspaceSandboxUI() {
    const devs = loggedInDevices();
    const isSingle = devs.length <= 1;
    el.newWorkspaceSandboxWrap.classList.toggle("hidden", isSingle);
    if (!isSingle) {
      populateSandboxSelect(el.newWorkspaceSandbox, "Current device");
    }
  }

  function openNewWorkspace() {
    syncNewWorkspaceSandboxUI();
    el.modalNewWorkspace.classList.remove("hidden");
    el.newWorkspaceName.focus();
  }

  function closeNewWorkspace() {
    el.modalNewWorkspace.classList.add("hidden");
  }

  document.getElementById("open-new-workspace").addEventListener("click", openNewWorkspace);
  document.getElementById("empty-new-workspace").addEventListener("click", openNewWorkspace);
  document.getElementById("close-new-workspace").addEventListener("click", closeNewWorkspace);
  document.getElementById("cancel-new-workspace").addEventListener("click", closeNewWorkspace);

  el.newWorkspaceForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = el.newWorkspaceName.value.trim();
    if (!name) return;

    const cli = "bash";
    const isSingle = loggedInDevices().length <= 1;
    const sandbox = isSingle ? "Current device" : el.newWorkspaceSandbox.value;
    const rawPath = el.newWorkspacePath.value.trim() || "~/Projects/Anchor";
    const resolvedCwd = resolvePath("/home/aakashd", rawPath);
    const validCwd = vfs[resolvedCwd]?.type === "dir" ? resolvedCwd : "/home/aakashd/Projects/Anchor";
    const isCli = cli !== "bash";
    const tabId = `t-${Date.now()}`;

    const initialTab = {
      id: tabId,
      title: cli,
      cli,
      cwd: validCwd,
      working: isCli,
      env: { USER: "aakashd", HOME: "/home/aakashd", SHELL: "/bin/bash", TERM: "xterm-256color" },
      history: isCli ? [cli] : [],
      historyIndex: -1,
      lines: [
        { type: "sys", text: `Anchor PTY workspace created · host=current-device · sandbox=${sandbox}` }
      ]
    };

    if (isCli) {
      initialTab.lines.push({ type: "cmd", prompt: `aakashd@current-device:${formatTilde(validCwd)}$`, text: cli });
      initialTab.lines.push({ type: "out", text: `${cli} started in ${formatTilde(validCwd)}`, cls: "ansi-cyan" });
    }

    const created = {
      id: `ws-${Date.now()}`,
      name,
      status: isCli ? "Running" : "Idle",
      lastActive: "Just now",
      host: "Current device",
      control: "Current device",
      sandbox,
      summary: `1 tab · ${cli}`,
      activeTabId: tabId,
      tabs: [initialTab]
    };

    state.emptyMode = false;
    el.simEmptyWorkspaces.checked = false;
    state.workspaces.unshift(created);
    state.activeWorkspaceId = created.id;
    el.newWorkspaceName.value = "";
    closeNewWorkspace();
    setView("workspace");
    renderAll();
    el.terminalInput.focus();
  });

  // Revoke modal
  function closeRevoke() {
    state.pendingRevokeDeviceId = null;
    el.modalRevoke.classList.add("hidden");
  }

  document.getElementById("close-revoke").addEventListener("click", closeRevoke);
  document.getElementById("cancel-revoke").addEventListener("click", closeRevoke);
  document.getElementById("confirm-revoke").addEventListener("click", () => {
    const dev = state.devices.find((d) => d.id === state.pendingRevokeDeviceId);
    if (dev) {
      if (dev.id === "d-2") {
        state.remoteOnline = false;
        el.simRemoteOnline.checked = false;
      }
      state.devices = state.devices.filter((d) => d.id !== dev.id);
    }
    closeRevoke();
    renderAll();
  });

  // Auth flows
  document.getElementById("goto-signup").addEventListener("click", () => setView("signup"));
  document.getElementById("goto-login").addEventListener("click", () => setView("login"));
  document.getElementById("logout-btn").addEventListener("click", () => setView("login"));
  document.getElementById("sidebar-logout-btn").addEventListener("click", () => setView("login"));

  document.getElementById("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    if (email) state.user.email = email;
    setView("workspace");
    renderAll();
  });

  document.getElementById("signup-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("signup-name").value.trim();
    const email = document.getElementById("signup-email").value.trim();
    const pw = document.getElementById("signup-password").value;
    const confirm = document.getElementById("signup-confirm").value;
    const errEl = document.getElementById("signup-error");

    if (pw !== confirm) {
      errEl.textContent = "Passwords do not match.";
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");
    state.user.name = name || "Aakash Dev";
    state.user.email = email || "aakash@anchor.dev";
    state.user.initials = state.user.name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "AD";
    setView("workspace");
    renderAll();
  });

  // Keyboard shortcuts: Ctrl+N (new workspace), Ctrl+T (new terminal tab)
  document.addEventListener("keydown", (e) => {
    if (state.view === "login" || state.view === "signup") return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
      e.preventDefault();
      openNewWorkspace();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "t" && state.view === "workspace") {
      e.preventDefault();
      const ws = activeWorkspace();
      if (ws && effectiveStatus(ws) !== "Paused") {
        addTabToWorkspace(ws, "bash");
      }
    }
  });

  // Sidebar drag resize (220px..520px, double-click to reset)
  let resizingSidebar = false;

  el.sidebarResizer.addEventListener("pointerdown", (e) => {
    resizingSidebar = true;
    el.sidebarResizer.classList.add("dragging");
    document.body.classList.add("resizing-sidebar");
    e.preventDefault();
  });

  document.addEventListener("pointermove", (e) => {
    if (!resizingSidebar) return;
    const shellRect = el.appShell.getBoundingClientRect();
    const rawWidth = e.clientX - shellRect.left;
    const maxAllowed = Math.min(520, shellRect.width - 360);
    const clamped = Math.max(220, Math.min(rawWidth, Math.max(220, maxAllowed)));
    el.appShell.style.setProperty("--sidebar-width", `${Math.round(clamped)}px`);
  });

  document.addEventListener("pointerup", () => {
    if (!resizingSidebar) return;
    resizingSidebar = false;
    el.sidebarResizer.classList.remove("dragging");
    document.body.classList.remove("resizing-sidebar");
  });

  el.sidebarResizer.addEventListener("dblclick", () => {
    el.appShell.style.setProperty("--sidebar-width", "310px");
  });

  // Initial render
  setView("workspace");
  renderAll();
})();
