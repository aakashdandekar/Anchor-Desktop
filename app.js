(() => {
  const API_BASE = 'http://localhost:8000';

  const ICONS = {
    host: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3.5" y="3.5" width="9" height="9" rx="1.5"></rect><path d="M6 1.5v2M10 1.5v2M6 12.5v2M10 12.5v2M1.5 6h2M1.5 10h2M12.5 6h2M12.5 10h2"></path></svg>`
  };

  const STORAGE_KEYS = {
    accessToken: 'anchor_access_token',
    refreshToken: 'anchor_refresh_token',
    deviceId: 'anchor_device_id',
    clientDeviceId: 'anchor_client_device_id',
  };

  function getOrCreateClientDeviceId() {
    let id = localStorage.getItem(STORAGE_KEYS.clientDeviceId);
    if (!id) {
      id = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `desktop-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(STORAGE_KEYS.clientDeviceId, id);
    }
    return id;
  }

  const state = {
    view: 'workspace',
    user: null,
    accessToken: localStorage.getItem(STORAGE_KEYS.accessToken) || null,
    refreshToken: localStorage.getItem(STORAGE_KEYS.refreshToken) || null,
    deviceToken: null,
    deviceId: localStorage.getItem(STORAGE_KEYS.deviceId) || null,
    clientDeviceId: getOrCreateClientDeviceId(),
    heartbeatTimer: null,
    devices: [],
    workspaces: [],
    activeWorkspaceId: null,
    activeTabId: null,
    renamingDeviceId: null,
    pendingRevokeDeviceId: null,
  };

  function saveAuth() {
    if (state.accessToken) localStorage.setItem(STORAGE_KEYS.accessToken, state.accessToken);
    else localStorage.removeItem(STORAGE_KEYS.accessToken);
    if (state.refreshToken) localStorage.setItem(STORAGE_KEYS.refreshToken, state.refreshToken);
    else localStorage.removeItem(STORAGE_KEYS.refreshToken);
    if (state.deviceId) localStorage.setItem(STORAGE_KEYS.deviceId, state.deviceId);
    else localStorage.removeItem(STORAGE_KEYS.deviceId);
  }

  function clearAuth() {
    state.accessToken = null;
    state.refreshToken = null;
    state.deviceId = null;
    localStorage.removeItem(STORAGE_KEYS.accessToken);
    localStorage.removeItem(STORAGE_KEYS.refreshToken);
    localStorage.removeItem(STORAGE_KEYS.deviceId);
  }

  const el = {
    viewLogin: document.getElementById('view-login'),
    viewSignup: document.getElementById('view-signup'),
    appShell: document.getElementById('app-shell'),
    paneWorkspace: document.getElementById('pane-workspace'),
    paneDevices: document.getElementById('pane-devices'),
    paneSettings: document.getElementById('pane-settings'),
    workspaceList: document.getElementById('workspace-list'),
    navWorkspacesCount: document.getElementById('nav-workspaces-count'),
    navDevicesCount: document.getElementById('nav-devices-count'),
    emptyWorkspace: document.getElementById('empty-workspace'),
    workspaceDetail: document.getElementById('workspace-detail'),
    detailTitle: document.getElementById('detail-title'),
    workspaceMenuBtn: document.getElementById('workspace-menu-btn'),
    workspaceMenu: document.getElementById('workspace-menu'),
    actionTogglePause: document.getElementById('action-toggle-pause'),
    actionDeleteWorkspace: document.getElementById('action-delete-workspace'),
    pauseBanner: document.getElementById('pause-banner'),
    pauseBannerText: document.getElementById('pause-banner-text'),
    terminalShell: document.getElementById('terminal-shell'),
    terminalTabs: document.getElementById('terminal-tabs'),
    addTerminalTab: document.getElementById('add-terminal-tab'),
    terminalScroll: document.getElementById('terminal-scroll'),
    xtermStage: document.getElementById('xterm-stage'),
    devicesList: document.getElementById('devices-list'),
    sidebarAvatar: document.getElementById('sidebar-avatar'),
    sidebarUserName: document.getElementById('sidebar-user-name'),
    sidebarUserEmail: document.getElementById('sidebar-user-email'),
    openSettingsBtn: document.getElementById('open-settings-btn'),
    settingsAvatar: document.getElementById('settings-avatar'),
    settingsName: document.getElementById('settings-name'),
    settingsEmail: document.getElementById('settings-email'),
    modalNewWorkspace: document.getElementById('modal-new-workspace'),
    newWorkspaceForm: document.getElementById('new-workspace-form'),
    newWorkspaceName: document.getElementById('new-workspace-name'),
    newWorkspaceSandboxWrap: document.getElementById('new-workspace-sandbox-wrap'),
    newWorkspaceSandbox: document.getElementById('new-workspace-sandbox'),
    newWorkspacePath: document.getElementById('new-workspace-path'),
    newWorkspaceError: document.getElementById('new-workspace-error'),
    submitNewWorkspace: document.getElementById('submit-new-workspace'),
    modalRevoke: document.getElementById('modal-revoke'),
    revokeCopy: document.getElementById('revoke-copy'),
    setPauseOnClose: document.getElementById('set-pause-on-close'),
    setTrayMode: document.getElementById('set-tray-mode'),
    sidebarResizer: document.getElementById('sidebar-resizer'),
  };

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function badgeHtml(kind, text) {
    return `<span class="role-badge role-${kind}">${ICONS[kind] || ''}${escapeHtml(text)}</span>`;
  }

  async function apiRequest(path, opts = {}, retry = true) {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (state.accessToken) headers['Authorization'] = `Bearer ${state.accessToken}`;
    if (state.clientDeviceId) headers['X-Device-ID'] = state.clientDeviceId;
    const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
    if (res.status === 401 && retry && state.refreshToken) {
      const ok = await refreshAccess();
      if (ok) return apiRequest(path, opts, false);
    }
    return res;
  }

  async function refreshAccess() {
    if (!state.refreshToken) return false;
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${state.refreshToken}`,
        },
      });
      if (!res.ok) throw new Error('refresh failed');
      const data = await res.json();
      state.accessToken = data.access_token;
      state.refreshToken = data.refresh_token;
      saveAuth();
      return true;
    } catch (e) {
      clearAuth();
      return false;
    }
  }

  async function apiJson(path, opts = {}) {
    const res = await apiRequest(path, opts);
    if (!res.ok) {
      let detail = `API ${res.status}`;
      try {
        const errBody = await res.json();
        if (typeof errBody.detail === 'string') detail = errBody.detail;
        else if (Array.isArray(errBody.detail) && errBody.detail[0]?.msg) detail = errBody.detail[0].msg;
      } catch (_) {}
      throw new Error(detail);
    }
    return res.json();
  }

  async function login(email, password) {
    const data = await apiJson('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    state.accessToken = data.access_token;
    state.refreshToken = data.refresh_token;
    saveAuth();
    await registerDevice();
    return data;
  }

  async function signup(name, email, password) {
    const data = await apiJson('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
    state.accessToken = data.access_token;
    state.refreshToken = data.refresh_token;
    saveAuth();
    await registerDevice();
    return data;
  }

  function stopHeartbeat() {
    if (state.heartbeatTimer) {
      clearInterval(state.heartbeatTimer);
      state.heartbeatTimer = null;
    }
  }

  function startHeartbeat() {
    stopHeartbeat();
    if (!state.accessToken || !state.deviceId) return;
    const ping = () => {
      if (!state.accessToken || !state.deviceId) return;
      apiRequest(`/devices/${state.deviceId}/heartbeat`, { method: 'POST' }).catch(() => {});
    };
    ping();
    state.heartbeatTimer = setInterval(ping, 30000);
  }

  function rotateClientDeviceId() {
    const id = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `desktop-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(STORAGE_KEYS.clientDeviceId, id);
    state.clientDeviceId = id;
    state.deviceId = null;
    localStorage.removeItem(STORAGE_KEYS.deviceId);
    return id;
  }

  async function registerDevice(retryOnConflict = true, throwOnError = false) {
    try {
      const res = await apiRequest('/auth/device/register', {
        method: 'POST',
        body: JSON.stringify({
          device_id: state.clientDeviceId,
          name: navigator.platform || 'Linux Desktop',
          device_type: 'desktop',
        }),
      });
      if (res.status === 409 && retryOnConflict) {
        rotateClientDeviceId();
        return registerDevice(false, throwOnError);
      }
      if (!res.ok) {
        let detail = `Device registration failed (${res.status})`;
        try {
          const errBody = await res.json();
          if (typeof errBody.detail === 'string') detail = errBody.detail;
        } catch (_) {}
        throw new Error(detail);
      }
      const data = await res.json();
      state.deviceId = data.id;
      saveAuth();
      startHeartbeat();
      return true;
    } catch (e) {
      console.warn('device register failed', e);
      if (throwOnError) throw e;
      return false;
    }
  }

  async function loadProfile() {
    try {
      state.user = await apiJson('/auth/me');
    } catch (e) {
      state.user = null;
    }
  }

  async function loadDevices() {
    try {
      const devices = await apiJson('/devices');
      state.devices = devices.map(d => ({
        ...d,
        is_current: d.id === state.deviceId || d.device_id === state.clientDeviceId,
      }));
    } catch (e) {
      state.devices = [];
    }
  }

  function createDefaultTab(ws) {
    const cwd = (ws && ws.sandbox_path) || '~';
    return {
      id: `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: 'bash',
      cli: 'bash',
      cwd,
      working: false,
      prompt: 'anchor@localhost:~$',
      history: [],
      historyIndex: -1,
      lines: [{ type: 'sys', text: `Anchor PTY attached · workspace=${(ws && ws.name) || 'Workspace'}` }],
    };
  }

  function normalizeTabs(tabs, ws) {
    if (!Array.isArray(tabs) || tabs.length === 0) {
      return [createDefaultTab(ws)];
    }
    return tabs.map(t => ({
      id: t.id || `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: t.title || t.cli || 'bash',
      cli: t.cli || 'bash',
      cwd: t.cwd || (ws && ws.sandbox_path) || '~',
      working: Boolean(t.working),
      prompt: t.prompt || 'anchor@localhost:~$',
      history: Array.isArray(t.history) ? t.history : [],
      historyIndex: typeof t.historyIndex === 'number' ? t.historyIndex : -1,
      lines: Array.isArray(t.lines) ? t.lines : [],
    }));
  }

  async function loadSessions() {
    try {
      const sessions = await apiJson('/sessions');
      state.workspaces = sessions.map(s => {
        const tabs = normalizeTabs(s.tabs, s);
        return {
          id: s.id,
          name: s.name,
          status: s.status,
          host: s.host_device_id,
          host_online: s.host_online !== false,
          control: null,
          sandbox: null,
          sandbox_path: s.sandbox_path || '~',
          tabs,
          activeTabId: tabs[0].id,
          summary: `${tabs.length} ${tabs.length === 1 ? 'tab' : 'tabs'}`,
        };
      });
    } catch (e) {
      state.workspaces = [];
    }
  }

  async function createSession(name, sandboxPath = '~', retry = true) {
    if (!state.accessToken) {
      throw new Error('Please log in first to create a workspace.');
    }
    if (!state.deviceId) {
      await registerDevice(true, true);
    }
    const res = await apiRequest('/sessions', {
      method: 'POST',
      body: JSON.stringify({
        name,
        device_id: state.clientDeviceId,
        sandbox_path: sandboxPath,
        tabs: [],
      }),
    });
    if (res.status === 404 && retry) {
      await registerDevice(true, true);
      return createSession(name, sandboxPath, false);
    }
    if (!res.ok) {
      let detail = `API ${res.status}`;
      try {
        const errBody = await res.json();
        if (typeof errBody.detail === 'string') detail = errBody.detail;
        else if (Array.isArray(errBody.detail) && errBody.detail[0]?.msg) detail = errBody.detail[0].msg;
      } catch (_) {}
      throw new Error(detail);
    }
    const s = await res.json();
    const tabs = normalizeTabs(s.tabs, s);
    const created = {
      id: s.id,
      name: s.name,
      status: s.status,
      host: s.host_device_id,
      host_online: s.host_online !== false,
      control: null,
      sandbox: null,
      sandbox_path: s.sandbox_path || sandboxPath,
      tabs,
      activeTabId: tabs[0].id,
      summary: `${tabs.length} ${tabs.length === 1 ? 'tab' : 'tabs'}`,
    };
    state.workspaces.unshift(created);
    return created;
  }

  async function pauseSession(id) {
    await apiRequest(`/sessions/${id}/pause`, { method: 'PATCH' });
  }

  async function resumeSession(id) {
    await apiRequest(`/sessions/${id}/resume`, { method: 'POST' });
  }

  async function closeSession(id) {
    await apiRequest(`/sessions/${id}`, { method: 'DELETE' });
  }

  function setView(viewName) {
    state.view = viewName;
    const isAuth = viewName === 'login' || viewName === 'signup';
    el.viewLogin.classList.toggle('hidden', viewName !== 'login');
    el.viewSignup.classList.toggle('hidden', viewName !== 'signup');
    el.appShell.classList.toggle('hidden', isAuth);
    if (!isAuth) {
      el.paneWorkspace.classList.toggle('hidden', viewName !== 'workspace');
      el.paneDevices.classList.toggle('hidden', viewName !== 'devices');
      el.paneSettings.classList.toggle('hidden', viewName !== 'settings');
      document.querySelectorAll('.nav-tab').forEach(t => {
        t.classList.toggle('active', t.getAttribute('data-nav') === viewName);
      });
      if (el.openSettingsBtn) {
        el.openSettingsBtn.classList.toggle('active', viewName === 'settings');
      }
    }
  }

  function activeWorkspace() {
    if (!state.workspaces.length) return null;
    let ws = state.workspaces.find(w => w.id === state.activeWorkspaceId);
    if (!ws) { ws = state.workspaces[0]; state.activeWorkspaceId = ws.id; }
    return ws;
  }

  function activeTab(ws) {
    if (!ws || !ws.tabs.length) return null;
    let tab = ws.tabs.find(t => t.id === ws.activeTabId);
    if (!tab) { tab = ws.tabs[0]; ws.activeTabId = tab.id; }
    return tab;
  }

  function deriveInitials(name) {
    if (!name) return '?';
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return parts.map(p => p[0]).join('').slice(0, 2).toUpperCase();
  }

  function syncUserDisplay() {
    if (!state.user) return;
    const initials = state.user.initials || deriveInitials(state.user.name);
    el.sidebarAvatar.textContent = initials;
    el.sidebarUserName.textContent = state.user.name || '—';
    el.sidebarUserEmail.textContent = state.user.email || '—';
    el.settingsAvatar.textContent = initials;
    el.settingsName.textContent = state.user.name || '—';
    el.settingsEmail.textContent = state.user.email || '—';
  }

  function renderWorkspacesSidebar() {
    const ws = state.workspaces;
    el.navWorkspacesCount.textContent = String(ws.length);
    el.navDevicesCount.textContent = String(state.devices.length);
    if (ws.length === 0) {
      el.workspaceList.innerHTML = '<div style="padding:16px 14px;font-size:12.5px;color:var(--ink-muted);">No open workspaces</div>';
      return;
    }
    el.workspaceList.innerHTML = ws.map(w => {
      const active = w.id === state.activeWorkspaceId ? 'active' : '';
      const actionClass = w.status === 'Waiting for input' ? 'needs-action' : '';
      const titleAttr = w.status === 'Waiting for input' ? ' title="Action required: Waiting for input"' : '';
      return `
        <button type="button" class="session-row ${active} ${actionClass}" data-workspace-id="${w.id}"${titleAttr}>
          <div class="session-row-main">
            <span class="session-row-title">${escapeHtml(w.name)}</span>
          </div>
        </button>
      `;
    }).join('');
    el.workspaceList.querySelectorAll('.session-row').forEach(row => {
      row.addEventListener('click', () => {
        state.activeWorkspaceId = row.getAttribute('data-workspace-id');
        setView('workspace');
        renderAll();
      });
    });
  }

  const XTERM_THEME = {
    background: '#000000',
    foreground: '#ffffff',
    cursor: '#ffffff',
    cursorAccent: '#000000',
    selectionBackground: '#1a1a1a',
    black: '#000000',
    red: '#a4a4a4',
    green: '#b6b6b6',
    yellow: '#cecece',
    blue: '#8d8d8d',
    magenta: '#b0b0b0',
    cyan: '#b0b0b0',
    white: '#ececec',
    brightBlack: '#505050',
    brightRed: '#cecece',
    brightGreen: '#ececec',
    brightYellow: '#ffffff',
    brightBlue: '#b0b0b0',
    brightMagenta: '#cecece',
    brightCyan: '#ececec',
    brightWhite: '#ffffff',
  };

  const xtermMap = new Map();

  function findTabById(tabId) {
    for (const ws of state.workspaces) {
      const tab = (ws.tabs || []).find(t => t.id === tabId);
      if (tab) return { ws, tab };
    }
    return null;
  }

  function ensureXtermTab(tab, isPaused) {
    if (!el.xtermStage || !window.Terminal || !window.FitAddon) return;
    let entry = xtermMap.get(tab.id);
    if (!entry) {
      const container = document.createElement('div');
      container.className = 'xterm-pane';
      container.setAttribute('data-xterm-tab', tab.id);
      el.xtermStage.appendChild(container);

      const term = new window.Terminal({
        fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: 13,
        lineHeight: 1.35,
        cursorBlink: true,
        scrollback: 5000,
        theme: XTERM_THEME,
        disableStdin: isPaused,
      });
      const fitAddon = new window.FitAddon.FitAddon();
      term.loadAddon(fitAddon);
      term.open(container);

      term.attachCustomKeyEventHandler((ev) => {
        if (ev.type !== 'keydown') return true;
        if (ev.ctrlKey && ev.shiftKey && ev.key.toLowerCase() === 'c') {
          const sel = term.getSelection();
          if (sel && navigator.clipboard) navigator.clipboard.writeText(sel).catch(() => {});
          return false;
        }
        if (ev.ctrlKey && ev.shiftKey && ev.key.toLowerCase() === 'v') {
          if (navigator.clipboard) {
            navigator.clipboard.readText().then(txt => {
              if (txt && !term.options.disableStdin) window.anchorApi?.ptyWrite(tab.id, txt);
            }).catch(() => {});
          }
          return false;
        }
        return true;
      });

      term.onData((data) => {
        if (!term.options.disableStdin) {
          window.anchorApi?.ptyWrite(tab.id, data);
        }
      });

      entry = { term, fitAddon, container, spawned: false };
      xtermMap.set(tab.id, entry);
    }

    for (const [id, item] of xtermMap.entries()) {
      item.container.classList.toggle('hidden', id !== tab.id);
    }
    entry.term.options.disableStdin = isPaused;

    requestAnimationFrame(() => {
      try { entry.fitAddon.fit(); } catch (_) {}
      const cols = entry.term.cols || 80;
      const rows = entry.term.rows || 24;
      if (!entry.spawned) {
        entry.spawned = true;
        window.anchorApi?.ptySpawn({ tabId: tab.id, cwd: tab.cwd, cols, rows }).catch(() => {});
      } else {
        window.anchorApi?.ptyResize(tab.id, cols, rows).catch(() => {});
      }
      if (!isPaused) entry.term.focus();
    });
  }

  function disposeXtermTab(tabId) {
    window.anchorApi?.ptyClose(tabId).catch(() => {});
    const entry = xtermMap.get(tabId);
    if (entry) {
      try { entry.term.dispose(); } catch (_) {}
      entry.container.remove();
      xtermMap.delete(tabId);
    }
  }

  if (window.anchorApi?.onPtyData) {
    window.anchorApi.onPtyData(({ tabId, data }) => {
      const entry = xtermMap.get(tabId);
      if (entry && data) entry.term.write(data);
    });
  }

  if (window.anchorApi?.onPtyExit) {
    window.anchorApi.onPtyExit(({ tabId, code }) => {
      const entry = xtermMap.get(tabId);
      if (entry) entry.term.writeln(`\r\n[process exited with code ${code ?? 0}]`);
    });
  }

  if (el.xtermStage && typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      const ws = activeWorkspace();
      const tab = activeTab(ws);
      if (!tab) return;
      const entry = xtermMap.get(tab.id);
      if (!entry || entry.container.classList.contains('hidden')) return;
      try {
        entry.fitAddon.fit();
        window.anchorApi?.ptyResize(tab.id, entry.term.cols || 80, entry.term.rows || 24).catch(() => {});
      } catch (_) {}
    });
    ro.observe(el.xtermStage);
  }

  function renderWorkspaceDetail() {
    const ws = activeWorkspace();
    const tab = activeTab(ws);
    if (!ws || !tab) {
      el.emptyWorkspace.classList.remove('hidden');
      el.workspaceDetail.classList.add('hidden');
      return;
    }
    el.emptyWorkspace.classList.add('hidden');
    el.workspaceDetail.classList.remove('hidden');
    const isPaused = String(ws.status || '').toLowerCase() === 'paused' || ws.host_online === false;
    el.detailTitle.textContent = ws.name;
    el.actionTogglePause.textContent = isPaused ? 'Resume workspace' : 'Pause workspace';
    if (isPaused) {
      el.pauseBanner.classList.remove('hidden');
      el.pauseBannerText.innerHTML = `<strong>Workspace paused</strong> — Host app closed. Reopen Anchor on host to resume.`;
    } else {
      el.pauseBanner.classList.add('hidden');
    }
    el.terminalTabs.innerHTML = ws.tabs.map((t, idx) => `
      <div class="term-tab ${t.id === tab.id ? 'active' : ''}" role="tab" data-tab-id="${t.id}">
        <span class="term-tab-dot ${t.working ? 'live' : ''}"></span>
        <span>${idx + 1}: ${escapeHtml(t.title)}</span>
        <button type="button" class="term-tab-close" data-close-tab="${t.id}" aria-label="Close tab">×</button>
      </div>
    `).join('');
    el.terminalTabs.querySelectorAll('.term-tab').forEach(tabEl => {
      tabEl.addEventListener('click', (e) => {
        if (e.target.closest('[data-close-tab]')) return;
        ws.activeTabId = tabEl.getAttribute('data-tab-id');
        renderWorkspaceDetail();
      });
    });
    el.terminalTabs.querySelectorAll('[data-close-tab]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeTab(ws, btn.getAttribute('data-close-tab'));
      });
    });
    el.addTerminalTab.disabled = isPaused;
    ensureXtermTab(tab, isPaused);
  }

  function closeTab(ws, tabId) {
    disposeXtermTab(tabId);
    if (ws.tabs.length <= 1) {
      const only = ws.tabs[0];
      only.id = `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      only.title = 'bash'; only.cli = 'bash'; only.working = false; only.runningCmd = null;
      ws.activeTabId = only.id;
    } else {
      const idx = ws.tabs.findIndex(t => t.id === tabId);
      ws.tabs = ws.tabs.filter(t => t.id !== tabId);
      if (ws.activeTabId === tabId) {
        const next = ws.tabs[Math.max(0, idx - 1)] || ws.tabs[0];
        ws.activeTabId = next.id;
      }
    }
    renderWorkspaceDetail();
  }

  function addTab(cli = 'bash') {
    const ws = activeWorkspace();
    if (!ws) return;
    const isCli = cli !== 'bash';
    const newTab = {
      id: `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: cli, cli, cwd: ws.sandbox_path || '~',
      working: isCli,
    };
    ws.tabs.push(newTab);
    ws.activeTabId = newTab.id;
    renderWorkspaceDetail();
  }

  function appendOutput(text) {
    const ws = activeWorkspace();
    const tab = activeTab(ws);
    if (!tab) return;
    tab.lines.push({ type: 'out', text, cls: 'ansi-muted' });
    renderWorkspaceDetail();
  }

  function renderDevices() {
    el.devicesList.innerHTML = state.devices.map(d => {
      const hostedCount = state.workspaces.filter(w => w.host === d.id).length;
      const isRenaming = state.renamingDeviceId === d.id;
      return `
        <div class="device-row" data-device-id="${d.id}">
          <div class="device-main">
            <div class="device-title-line">
              ${isRenaming
                ? `<input type="text" class="rename-input" id="rename-input-${d.id}" value="${escapeHtml(d.name)}" />`
                : `<strong>${escapeHtml(d.name)}</strong>`}
              <span class="device-type-tag">${escapeHtml(d.device_type || d.type || 'Desktop')}</span>
              ${d.is_current ? '<span class="harness-chip">This device</span>' : ''}
            </div>
            <div class="device-meta-line">
              <span class="status-pill">
                <span class="status-dot ${d.online ? 'running' : 'idle'}"></span>
                ${d.online ? 'Online' : 'Offline'}
              </span>
              ${badgeHtml('host', `Hosting ${hostedCount} ${hostedCount === 1 ? 'workspace' : 'workspaces'}`)}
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
    }).join('');

    el.devicesList.querySelectorAll('[data-rename-device]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-rename-device');
        state.renamingDeviceId = id;
        renderDevices();
        const input = document.getElementById(`rename-input-${id}`);
        if (input) { input.focus(); input.select(); }
      });
    });

    el.devicesList.querySelectorAll('.rename-input').forEach(input => {
      input.addEventListener('keydown', (e) => {
        const id = input.id.replace('rename-input-', '');
        if (e.key === 'Enter') {
          e.preventDefault();
          const saveBtn = el.devicesList.querySelector(`[data-save-rename="${id}"]`);
          if (saveBtn) saveBtn.click();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          state.renamingDeviceId = null;
          renderDevices();
        }
      });
    });

    el.devicesList.querySelectorAll('[data-cancel-rename]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.renamingDeviceId = null;
        renderDevices();
      });
    });

    el.devicesList.querySelectorAll('[data-save-rename]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-save-rename');
        const input = document.getElementById(`rename-input-${id}`);
        const newName = (input && input.value ? input.value : '').trim();
        const dev = state.devices.find(d => d.id === id);
        if (dev && newName) {
          dev.name = newName;
        }
        state.renamingDeviceId = null;
        renderAll();
      });
    });

    el.devicesList.querySelectorAll('[data-revoke-device]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-revoke-device');
        const dev = state.devices.find(d => d.id === id);
        if (!dev) return;
        state.pendingRevokeDeviceId = id;
        el.revokeCopy.textContent = `Revoking "${dev.name}" signs it out immediately and pauses any workspaces it currently hosts.`;
        el.modalRevoke.classList.remove('hidden');
      });
    });
  }

  function renderSettings() {
    el.setPauseOnClose.checked = true;
    el.setTrayMode.checked = false;
  }

  function renderAll() {
    syncUserDisplay();
    renderWorkspacesSidebar();
    renderWorkspaceDetail();
    renderDevices();
    renderSettings();
  }

  function openNewWorkspace() {
    if (el.newWorkspaceError) {
      el.newWorkspaceError.textContent = '';
      el.newWorkspaceError.classList.add('hidden');
    }
    if (el.submitNewWorkspace) {
      el.submitNewWorkspace.disabled = false;
      el.submitNewWorkspace.textContent = 'Create workspace';
    }
    const isSingle = state.devices.length <= 1;
    el.newWorkspaceSandboxWrap.classList.toggle('hidden', isSingle);
    if (!isSingle) {
      el.newWorkspaceSandbox.innerHTML = state.devices
        .map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)}</option>`)
        .join('');
    }
    el.modalNewWorkspace.classList.remove('hidden');
    el.newWorkspaceName.focus();
  }
  function uniqueWorkspaceName(rawName) {
    const base = String(rawName || '').trim() || 'workspace';
    const existing = new Set(
      state.workspaces.map(w => String(w.name || '').trim().toLowerCase())
    );
    if (!existing.has(base.toLowerCase())) return base;
    let n = 1;
    while (existing.has(`${base} ${n}`.toLowerCase())) {
      n += 1;
    }
    return `${base} ${n}`;
  }

  function closeNewWorkspace() {
    el.modalNewWorkspace.classList.add('hidden');
    el.newWorkspaceName.value = '';
    el.newWorkspacePath.value = '~';
    if (el.newWorkspaceError) {
      el.newWorkspaceError.textContent = '';
      el.newWorkspaceError.classList.add('hidden');
    }
    if (el.submitNewWorkspace) {
      el.submitNewWorkspace.disabled = false;
      el.submitNewWorkspace.textContent = 'Create workspace';
    }
  }

  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      setView(tab.getAttribute('data-nav'));
    });
  });
  if (el.openSettingsBtn) {
    el.openSettingsBtn.addEventListener('click', () => setView('settings'));
  }

  document.getElementById('open-new-workspace').addEventListener('click', openNewWorkspace);
  document.getElementById('empty-new-workspace').addEventListener('click', openNewWorkspace);
  document.getElementById('close-new-workspace').addEventListener('click', closeNewWorkspace);
  document.getElementById('cancel-new-workspace').addEventListener('click', closeNewWorkspace);
  el.modalNewWorkspace.addEventListener('click', (e) => {
    if (e.target === el.modalNewWorkspace) closeNewWorkspace();
  });

  el.newWorkspaceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = uniqueWorkspaceName(el.newWorkspaceName.value);
    const sandboxPath = el.newWorkspacePath.value.trim() || '~';
    if (el.newWorkspaceError) {
      el.newWorkspaceError.textContent = '';
      el.newWorkspaceError.classList.add('hidden');
    }
    if (el.submitNewWorkspace) {
      el.submitNewWorkspace.disabled = true;
      el.submitNewWorkspace.textContent = 'Creating…';
    }
    try {
      const created = await createSession(name, sandboxPath);
      state.activeWorkspaceId = created.id;
      closeNewWorkspace();
      await loadSessions();
      setView('workspace');
      renderAll();
    } catch (err) {
      console.error('create workspace failed', err);
      if (el.newWorkspaceError) {
        el.newWorkspaceError.textContent = err.message || 'Failed to create workspace.';
        el.newWorkspaceError.classList.remove('hidden');
      }
    } finally {
      if (el.submitNewWorkspace) {
        el.submitNewWorkspace.disabled = false;
        el.submitNewWorkspace.textContent = 'Create workspace';
      }
    }
  });

  el.workspaceMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = el.workspaceMenu.classList.toggle('hidden');
    el.workspaceMenuBtn.setAttribute('aria-expanded', String(!isHidden));
  });
  document.addEventListener('click', () => {
    el.workspaceMenu.classList.add('hidden');
    el.workspaceMenuBtn.setAttribute('aria-expanded', 'false');
  });
  el.actionTogglePause.addEventListener('click', async () => {
    const ws = activeWorkspace();
    if (!ws) return;
    const currentlyPaused = String(ws.status || '').toLowerCase() === 'paused';
    if (currentlyPaused) {
      try { await resumeSession(ws.id); } catch (_) {}
      ws.status = 'active';
    } else {
      try { await pauseSession(ws.id); } catch (_) {}
      ws.status = 'paused';
    }
    renderWorkspaceDetail();
  });
  el.actionDeleteWorkspace.addEventListener('click', async () => {
    const ws = activeWorkspace();
    if (!ws) return;
    (ws.tabs || []).forEach(t => disposeXtermTab(t.id));
    await closeSession(ws.id);
    state.workspaces = state.workspaces.filter(w => w.id !== ws.id);
    state.activeWorkspaceId = state.workspaces[0]?.id || null;
    renderAll();
  });
  el.addTerminalTab.addEventListener('click', () => addTab('bash'));
  el.terminalShell.addEventListener('click', (e) => {
    if (e.target.closest('.terminal-tabbar')) return;
    const ws = activeWorkspace();
    const tab = activeTab(ws);
    const entry = tab ? xtermMap.get(tab.id) : null;
    if (entry && !entry.term.options.disableStdin) entry.term.focus();
  });

  function handleLogout() {
    stopHeartbeat();
    clearAuth();
    state.user = null;
    state.devices = [];
    state.workspaces = [];
    state.activeWorkspaceId = null;
    setView('login');
    renderAll();
  }

  document.getElementById('goto-signup').addEventListener('click', () => setView('signup'));
  document.getElementById('goto-login').addEventListener('click', () => setView('login'));
  document.getElementById('logout-btn').addEventListener('click', handleLogout);
  document.getElementById('sidebar-logout-btn').addEventListener('click', handleLogout);

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('login-error');
    errEl.classList.add('hidden');
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    try {
      await login(email, password);
      await loadProfile();
      await loadDevices();
      await loadSessions();
      setView('workspace');
      renderAll();
    } catch (err) {
      errEl.classList.remove('hidden');
      errEl.textContent = err.message || 'Login failed';
    }
  });

  document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const pw = document.getElementById('signup-password').value;
    const confirm = document.getElementById('signup-confirm').value;
    const errEl = document.getElementById('signup-error');
    errEl.classList.add('hidden');
    if (pw !== confirm) { errEl.textContent = 'Passwords do not match.'; errEl.classList.remove('hidden'); return; }
    try {
      await signup(name, email, pw);
      await loadProfile();
      await loadDevices();
      await loadSessions();
      setView('workspace');
      renderAll();
    } catch (err) {
      errEl.textContent = err.message || 'Signup failed';
      errEl.classList.remove('hidden');
    }
  });

  document.getElementById('set-pause-on-close').addEventListener('change', (e) => {});
  document.getElementById('set-tray-mode').addEventListener('change', (e) => {});

  function closeRevoke() {
    state.pendingRevokeDeviceId = null;
    el.modalRevoke.classList.add('hidden');
  }
  document.getElementById('close-revoke').addEventListener('click', closeRevoke);
  document.getElementById('cancel-revoke').addEventListener('click', closeRevoke);
  el.modalRevoke.addEventListener('click', (e) => {
    if (e.target === el.modalRevoke) closeRevoke();
  });
  document.getElementById('confirm-revoke').addEventListener('click', async () => {
    const id = state.pendingRevokeDeviceId;
    if (!id) { closeRevoke(); return; }
    try { await apiRequest(`/devices/${id}/revoke`, { method: 'POST' }); } catch (e) { console.error(e); }
    state.devices = state.devices.filter(d => d.id !== id);
    closeRevoke();
    renderAll();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!el.modalNewWorkspace.classList.contains('hidden')) closeNewWorkspace();
      if (!el.modalRevoke.classList.contains('hidden')) closeRevoke();
      return;
    }
    if (state.view === 'login' || state.view === 'signup') return;
    const inXterm = Boolean(document.activeElement && document.activeElement.closest('.xterm'));
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n' && (!inXterm || e.shiftKey)) { e.preventDefault(); openNewWorkspace(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 't' && state.view === 'workspace' && (!inXterm || e.shiftKey)) { e.preventDefault(); addTab('bash'); }
  });

  let resizing = false;
  el.sidebarResizer.addEventListener('pointerdown', (e) => { resizing = true; el.sidebarResizer.classList.add('dragging'); document.body.classList.add('resizing-sidebar'); e.preventDefault(); });
  document.addEventListener('pointermove', (e) => {
    if (!resizing) return;
    const shellRect = el.appShell.getBoundingClientRect();
    const rawWidth = e.clientX - shellRect.left;
    const maxAllowed = Math.min(520, shellRect.width - 360);
    const clamped = Math.max(220, Math.min(rawWidth, Math.max(220, maxAllowed)));
    el.appShell.style.setProperty('--sidebar-width', `${Math.round(clamped)}px`);
  });
  document.addEventListener('pointerup', () => { if (!resizing) return; resizing = false; el.sidebarResizer.classList.remove('dragging'); document.body.classList.remove('resizing-sidebar'); });
  el.sidebarResizer.addEventListener('dblclick', () => el.appShell.style.setProperty('--sidebar-width', '310px'));

  (async function bootstrap() {
    if (state.accessToken) {
      await loadProfile();
      if (state.user) {
        await registerDevice();
        await loadDevices();
        await loadSessions();
        setView('workspace');
        renderAll();
        return;
      }
      clearAuth();
    }
    setView('login');
    renderAll();
  })();
})();
