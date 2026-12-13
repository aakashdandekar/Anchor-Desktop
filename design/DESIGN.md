# Anchor Desktop Client — UI Design Specification

**Scope:** Desktop client UI (`desktop/design/`)  
**Core Mental Model:** Every agent session has three independent properties that can point to different devices at the same time: **Host** (CPU/runtime), **Control** (command input), and **Sandbox** (filesystem/environment access).

---

## 1. Signature Visual System: Host, Control, and Sandbox

These three states are **never collapsed** into a single "device" label. Everywhere they appear — Sessions Sidebar, Session Control header, New Session dialog, and Devices view — they use a fixed pairing of **shape + icon + hue**:

| Concept | Meaning | Badge Geometry | Icon | Color Role |
|---|---|---|---|---|
| **Host** | Device CPU running the agent | Sharp-cornered square (`4px` radius) | Processor / core square | `#ececec` ink, `#090909` fill, `#505050` border |
| **Control** | Device(s) sending commands | Full pill (`999px` radius) | Directional cursor / arrow | `#b0b0b0` ink, `#090909` fill, `#505050` border |
| **Sandbox** | Device files & environment exposed | Dashed frame (`6px` radius, `1px dashed` border) | Folder / boundary bracket | `#cecece` ink, `#090909` fill, `#7a7a7a` border |

- **No decorative monospace:** Role badges, timestamps, and labels use the UI sans-serif family. Monospace is reserved strictly for actual commands, file paths, and code diffs inside the conversation thread or sandbox path allowlist.
- **No tracked-out all-caps eyebrows:** Hierarchy uses weight, spacing, and hairline structure in sentence case.

---

## 2. Color & Surface Architecture

**Vantablack** monochrome true-black palette (`color-scheme: dark`, sourced from `/usr/share/omarchy/themes/vantablack/colors.toml`):

- **Background (Studio / Canvas / Primary Surface / Terminal):** `#000000`
- **Elevated Surface (`dark_background`):** `#090909`
- **Selection / Subtle Surface (`lighter_background`):** `#1a1a1a`
- **Hairline Divider:** `#1a1a1a`
- **Strong Hairline (`dark_foreground`):** `#505050`
- **Primary Ink (`foreground`):** `#ffffff`
- **Secondary Ink (`light_foreground`):** `#ececec`
- **Muted Ink (`muted`):** `#7a7a7a`
- **Accent (`accent`):** `#8d8d8d`
- **Terminal ANSI Monochrome:** green `#b6b6b6`, cyan `#b0b0b0`, yellow `#cecece`, red `#a4a4a4`, blue `#8d8d8d`

---

## 3. Typography Scale

- **UI Family:** `Inter`, `-apple-system`, `BlinkMacSystemFont`, `"Segoe UI"`, sans-serif
- **Code / Path Family:** `JetBrains Mono`, `ui-monospace`, monospace (code/diff/path/CLI command blocks only)

| Role | Size / Weight | Tracking / Line Height |
|---|---|---|
| Window / View Title | `20px` / `650` | `-0.02em` / `1.2` |
| Section Header | `15px` / `600` | `-0.01em` / `1.3` |
| Row / Session Name | `14.5px` / `600` | `-0.01em` / `1.3` |
| Thread Body & Input | `14px` / `400` | `0` / `1.5` |
| Status & Metadata | `12.5px` / `500` | `0` / `1.35` |
| Role Badges (`Host` / `Control` / `Sandbox`) | `12px` / `600` | `0` / `1.2` |

---

## 4. Desktop Layout & Screen Specifications

### 4.0 Persistent Navigation
- **Left Sidebar (`310px` default, draggable resize):**
  - Anchor mark + `Anchor` wordmark above the primary `+ New workspace` action button.
  - Primary view switcher: `Workspaces`, `Devices`.
  - Under `Workspaces`: scrollable hairline-divided list of all workspaces across signed-in Linux machines.
  - Bottom account footer (`Avatar initials + Name + Email`): clicking opens `Settings`.

### 4.1 Login & Create Account
- **Login:** Centered card inside the desktop window (sidebar hidden) with Anchor logo mark, `Email`, `Password`, **Login** button, and **Create account** link.
- **Create Account:** `Full name`, `Email`, `Password`, `Confirm password`, inline mismatch validation, and **Create account** / **Login instead** actions.

### 4.2 Workspaces & Multi-Tab Terminal (Home)
- **Workspaces Sidebar Rows:**
  - Single minimal line per workspace: workspace name only. Workspaces with `Waiting for input` (action required) display a pulsing left-edge bar with an `"Action required: Waiting for input"` hover tooltip.
- **Main Detail Pane (Workspace Terminal):**
  - **Header Strip:** Workspace title and `⋮` menu (`Pause workspace`, `Close workspace`).
  - **Host-Paused Banner:** When the host device's Anchor app is closed (e.g., a workspace hosted on `Home Workstation` while that machine's app is closed), a `#FEF9EC` banner explains which host closed and how to resume, and terminal input locks cleanly.
  - **Terminal Tab Bar + `+` Button:** Top bar inside the terminal viewport listing open terminal tabs/sessions within the workspace (e.g., `1: agy`, `2: opencode`, `3: kiro-cli`, `4: pi`), with a `+` button in the top-right corner (`Ctrl+T`) to spawn additional terminal tabs inside the same workspace.
  - **Terminal Session Viewport:** Full-height monospace Linux PTY terminal (`#000000` surface, `JetBrains Mono` `13px`) with scrollback output, live `user@host:cwd$` prompt, command history (`↑` / `↓`), `Tab` completion, `Ctrl+L` clear, and `Ctrl+C` interrupt.
- **Empty State:** Plain explanation with direct next steps (*"No workspaces open. Create a workspace on this Linux machine or open Anchor on another signed-in computer to attach to its workspaces."*).

### 4.3 New Workspace Dialog
- **Goal:** Completable in under 10 seconds; creates a workspace and its initial terminal tab.
- **Fields:**
  1. **Workspace name** (single text input).
  2. **Sandbox** — Dynamically lists only the signed-in devices (`Current device`, `Home Workstation`, `Studio Mac`) when multiple devices are signed in. When only one device is signed in, Sandbox is omitted from the dialog and defaults to `Current device`. **Sandbox is fixed at creation and cannot be changed once the workspace is created.**
  3. **Workspace path** (monospace Linux path input, e.g., `~/Projects/Anchor`).
- **Action:** Single **"Create workspace"** button.

### 4.4 Devices View
- **Header:** `Devices` title with online device count.
- **Contents:** Signed-in devices list with **name**, **type** (`Laptop`, `Desktop`), **online/offline state**, and **sessions-hosted count** (paired with the cobalt Host icon/shape).
- **Actions per device:** **Rename** (inline edit) and **Revoke** (with plain confirmation explaining that revoking signs the device out and pauses any sessions it hosts).

### 4.5 Settings View
- **Account:** Signed-in user info (avatar initials, name, email, and **Logout**).
- **Host Runtime:**
  - *Pause hosted sessions when window closes* (reflects the Host-Must-Stay-Running rule).
  - *Keep local agent running in system tray* (optional background host mode).
  - *Default sandbox allowlist* (monospace path display).
- **Keyboard Shortcuts:** Quick reference (`Ctrl/Cmd + N` New workspace, `Ctrl/Cmd + T` New terminal tab, `Ctrl + L` Clear terminal, `Ctrl + C` Interrupt, `↑ / ↓` History).
