#!/usr/bin/env bash
set -euo pipefail

INSTALL_DIR="/opt/anchor"
BIN_PATH="/usr/local/bin/anchor"
DESKTOP_FILE="/usr/share/applications/anchor.desktop"
ICON_FILE="/usr/share/icons/hicolor/scalable/apps/anchor.svg"
REPO_URL="${ANCHOR_REPO_URL:-}"
BRANCH="${ANCHOR_BRANCH:-main}"

if [ "${EUID}" -ne 0 ]; then
  echo "Error: Please run with sudo (e.g. curl -fsSL <url>/install.sh | sudo bash)" >&2
  exit 1
fi

for cmd in node npm python3; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: '$cmd' is required but not installed." >&2
    echo "On Arch Linux: sudo pacman -S nodejs npm python" >&2
    exit 1
  fi
done

TMP_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

SCRIPT_DIR=""
if [ -n "${BASH_SOURCE[0]:-}" ] && [ -f "$(dirname "${BASH_SOURCE[0]}")/package.json" ]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
fi

SRC_DIR=""
if [ -n "$SCRIPT_DIR" ]; then
  SRC_DIR="$SCRIPT_DIR"
else
  if [ -z "$REPO_URL" ]; then
    echo "Error: Running outside a local checkout. Set ANCHOR_REPO_URL to your git repo URL." >&2
    echo "Example: curl -fsSL <url>/install.sh | sudo ANCHOR_REPO_URL=https://github.com/you/Anchor.git bash" >&2
    exit 1
  fi
  if ! command -v git >/dev/null 2>&1; then
    echo "Error: 'git' is required to clone ANCHOR_REPO_URL." >&2
    exit 1
  fi
  git clone --depth 1 --branch "$BRANCH" "$REPO_URL" "$TMP_DIR/repo"
  SRC_DIR="$TMP_DIR/repo/desktop"
fi

STAGE_DIR="$TMP_DIR/stage"
mkdir -p "$STAGE_DIR"
for f in main.js preload.js pty-helper.py index.html styles.css app.js package.json; do
  cp "$SRC_DIR/$f" "$STAGE_DIR/$f"
done
if [ -f "$SRC_DIR/package-lock.json" ]; then
  cp "$SRC_DIR/package-lock.json" "$STAGE_DIR/package-lock.json"
fi

rm -rf "$INSTALL_DIR"
mv "$STAGE_DIR" "$INSTALL_DIR"
chmod 755 "$INSTALL_DIR/pty-helper.py"

npm --prefix "$INSTALL_DIR" install --no-audit --no-fund

cat > "$BIN_PATH" <<'EOF'
#!/usr/bin/env bash
exec /opt/anchor/node_modules/.bin/electron /opt/anchor "$@"
EOF
chmod 755 "$BIN_PATH"

mkdir -p "$(dirname "$ICON_FILE")"
cat > "$ICON_FILE" <<'EOF'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <rect width="24" height="24" rx="5" fill="#090909" stroke="#505050" stroke-width="1"/>
  <circle cx="12" cy="5.5" r="2"/>
  <path d="M12 7.5v11.5"/>
  <path d="M6.5 12h11"/>
  <path d="M6 13.5c0 3.6 2.7 6 6 6s6-2.4 6-6"/>
</svg>
EOF
chmod 644 "$ICON_FILE"

mkdir -p "$(dirname "$DESKTOP_FILE")"
cat > "$DESKTOP_FILE" <<'EOF'
[Desktop Entry]
Name=Anchor
Comment=Multi-Device Agent Desktop Client
Exec=/usr/local/bin/anchor %U
Icon=anchor
Type=Application
Categories=Development;Utility;
Terminal=false
StartupWMClass=anchor-desktop
EOF
chmod 644 "$DESKTOP_FILE"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database /usr/share/applications >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -f /usr/share/icons/hicolor >/dev/null 2>&1 || true
fi

echo "Anchor installed successfully:"
echo "  App files : $INSTALL_DIR"
echo "  CLI binary: $BIN_PATH"
echo "  Desktop   : $DESKTOP_FILE"
echo "  Icon      : $ICON_FILE"
echo "Run 'anchor' or launch 'Anchor' from your app launcher."
