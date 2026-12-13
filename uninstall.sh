#!/usr/bin/env bash
set -euo pipefail

if [ "${EUID}" -ne 0 ]; then
  echo "Error: Please run with sudo (e.g. sudo ./uninstall.sh or curl -fsSL <url>/uninstall.sh | sudo bash)" >&2
  exit 1
fi

INSTALL_DIR="/opt/anchor"
BIN_PATH="/usr/local/bin/anchor"
DESKTOP_FILE="/usr/share/applications/anchor.desktop"
ICON_SVG="/usr/share/icons/hicolor/scalable/apps/anchor.svg"
ICON_PNG="/usr/share/icons/hicolor/256x256/apps/anchor.png"

for path in "$INSTALL_DIR" "$BIN_PATH" "$DESKTOP_FILE" "$ICON_SVG" "$ICON_PNG"; do
  if [ -e "$path" ] || [ -L "$path" ]; then
    rm -rf "$path"
    echo "Removed $path"
  fi
done

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database /usr/share/applications >/dev/null 2>&1 || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -f /usr/share/icons/hicolor >/dev/null 2>&1 || true
fi

TARGET_USER="${SUDO_USER:-}"
if [ -n "$TARGET_USER" ]; then
  USER_HOME="$(getent passwd "$TARGET_USER" | cut -d: -f6)"
else
  USER_HOME="$HOME"
fi

if [ -n "$USER_HOME" ]; then
  for udir in "$USER_HOME/.config/anchor-desktop" "$USER_HOME/.local/share/anchor" "$USER_HOME/.cache/anchor"; do
    if [ -e "$udir" ]; then
      rm -rf "$udir"
      echo "Removed $udir"
    fi
  done
fi

echo "Anchor and all user data have been removed."
