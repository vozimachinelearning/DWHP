import json
import os
import shutil
import subprocess
import sys
import time
import webbrowser
from pathlib import Path


ROOT = Path(__file__).resolve().parent


def _require_exe(name: str) -> str:
    candidates = [name]
    if os.name == "nt":
        candidates = [name, f"{name}.cmd", f"{name}.exe", f"{name}.bat"]

    for candidate in candidates:
        exe = shutil.which(candidate)
        if exe:
            return exe

    raise SystemExit(f"Required executable not found in PATH: {name}")


def _run(cmd: list[str], *, check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, cwd=ROOT, check=check)


def _ensure_package_json() -> None:
    package_json = ROOT / "package.json"
    if package_json.exists():
        return

    app_js = ROOT / "app.js"
    if not app_js.exists():
        raise SystemExit(f"package.json not found. Run this from the project folder: {ROOT}")

    pkg = {
        "name": "PeerWebSite",
        "version": "0.0.1",
        "private": True,
        "main": "app.js",
        "scripts": {"start": "node app.js"},
        "dependencies": {
            "jspm": "latest",
            "mime-types": "latest",
            "puppeteer": "^24.36.0",
            "socket.io": "^4.8.3",
        },
    }
    package_json.write_text(json.dumps(pkg, indent=2) + "\n", encoding="utf-8")


def _find_signaling_server_script() -> Path | None:
    muaz_dir = ROOT / "jspm_packages" / "github" / "muaz-khan"
    if not muaz_dir.exists():
        return None

    candidates = sorted(muaz_dir.glob("RTCMultiConnection@*/server.js"))
    if candidates:
        return candidates[0]
    return None


def main() -> int:
    node_exe = _require_exe("node")
    npm_exe = _require_exe("npm")

    if not (ROOT / "package.json").exists():
        _ensure_package_json()

    node_modules = ROOT / "node_modules"
    package_lock = ROOT / "package-lock.json"
    if not node_modules.exists():
        if package_lock.exists():
            _run([npm_exe, "ci"])
        else:
            _run([npm_exe, "install"])
    else:
        try:
            _run([npm_exe, "ls", "--depth=0"], check=True)
        except subprocess.CalledProcessError:
            if package_lock.exists():
                _run([npm_exe, "ci"])
            else:
                _run([npm_exe, "install"])

    signaling_server = _find_signaling_server_script()
    if signaling_server is None:
        print(
            "RTCMultiConnection signaling server script not found under jspm_packages.\n"
            "This repo normally includes it (jspm_packages/github/muaz-khan/RTCMultiConnection@*/server.js).\n"
            "If you're setting up from scratch, run:\n"
            "  npx jspm install",
            file=sys.stderr,
        )
        return 1

    env = os.environ.copy()
    proc = subprocess.Popen([node_exe, "app.js"], cwd=ROOT, env=env)

    url = f"http://127.0.0.1:{env.get('PORT', '3000')}/index.html"
    print(f"Server starting. Open: {url}")
    if env.get("NO_BROWSER", "").strip().lower() not in {"1", "true", "yes", "on"}:
        time.sleep(0.5)
        try:
            webbrowser.open(url)
        except Exception:
            pass
    try:
        return proc.wait()
    except KeyboardInterrupt:
        try:
            proc.terminate()
        except Exception:
            pass
        return proc.wait()


if __name__ == "__main__":
    raise SystemExit(main())
