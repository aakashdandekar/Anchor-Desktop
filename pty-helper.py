import fcntl
import json
import os
import pty
import select
import signal
import struct
import sys
import termios


def set_winsize(fd: int, rows: int, cols: int) -> None:
    winsize = struct.pack("HHHH", max(1, rows), max(1, cols), 0, 0)
    fcntl.ioctl(fd, termios.TIOCSWINSZ, winsize)


def has_fd(fd: int) -> bool:
    try:
        os.fstat(fd)
        return True
    except OSError:
        return False


def main() -> int:
    cwd = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~")
    cols = int(sys.argv[2]) if len(sys.argv) > 2 else 80
    rows = int(sys.argv[3]) if len(sys.argv) > 3 else 24

    pid, master_fd = pty.fork()
    if pid == 0:
        try:
            os.chdir(cwd)
        except OSError:
            os.chdir(os.path.expanduser("~"))
        os.environ["TERM"] = "xterm-256color"
        os.environ["COLORTERM"] = "truecolor"
        os.environ.pop("NO_COLOR", None)
        os.environ.pop("FORCE_COLOR", None)
        shell = os.environ.get("SHELL") or "/bin/bash"
        os.execv(shell, [shell, "-i"])
        return 1

    set_winsize(master_fd, rows, cols)

    ctrl_fd = 3 if has_fd(3) else None
    ctrl_buf = b""
    stdin_open = True

    try:
        while True:
            watch = [master_fd]
            if stdin_open:
                watch.append(0)
            if ctrl_fd is not None:
                watch.append(ctrl_fd)

            readable, _, _ = select.select(watch, [], [])

            if master_fd in readable:
                try:
                    data = os.read(master_fd, 65536)
                except OSError:
                    break
                if not data:
                    break
                os.write(1, data)

            if 0 in readable:
                try:
                    data = os.read(0, 65536)
                except OSError:
                    stdin_open = False
                    data = b""
                if not data:
                    stdin_open = False
                else:
                    os.write(master_fd, data)

            if ctrl_fd is not None and ctrl_fd in readable:
                try:
                    chunk = os.read(ctrl_fd, 4096)
                except OSError:
                    ctrl_fd = None
                    chunk = b""
                if not chunk:
                    ctrl_fd = None
                else:
                    ctrl_buf += chunk
                    while b"\n" in ctrl_buf:
                        line, ctrl_buf = ctrl_buf.split(b"\n", 1)
                        try:
                            msg = json.loads(line.decode("utf-8"))
                            new_cols = int(msg.get("cols", cols))
                            new_rows = int(msg.get("rows", rows))
                            set_winsize(master_fd, new_rows, new_cols)
                            os.kill(pid, signal.SIGWINCH)
                        except Exception:
                            pass
    finally:
        try:
            os.close(master_fd)
        except OSError:
            pass
        try:
            wpid, status = os.waitpid(pid, os.WNOHANG)
            if wpid == 0:
                os.kill(pid, signal.SIGHUP)
                os.waitpid(pid, 0)
        except OSError:
            pass

    return 0


if __name__ == "__main__":
    sys.exit(main())
