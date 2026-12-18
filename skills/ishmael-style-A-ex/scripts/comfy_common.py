"""Shared helpers for gen_stills.py (Z-Image) and gen_motion.py (WAN): start / stop a local ComfyUI on the GPU,
queue a workflow through its HTTP API, wait for it and download the output file.

Settings come from the environment (scripts/config.sh exports them):
  ISHMAEL_COMFY      ComfyUI folder          ISHMAEL_COMFY_PY   python of its virtual environment
  ISHMAEL_COMFY_URL  server address (default http://127.0.0.1:8188)
  ISHMAEL_COMFY_ARGS extra start-up arguments, e.g. "--cpu" to force the CPU (very slow) or "--lowvram"
"""
import json, os, shlex, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

BASE = os.environ.get("ISHMAEL_COMFY_URL", "http://127.0.0.1:8188")
COMFY = os.environ.get("ISHMAEL_COMFY") or os.path.expanduser("~/.ishmael-style-A-ex/ComfyUI")
COMFY_PY = os.environ.get("ISHMAEL_COMFY_PY") or os.path.expanduser(
    "~/.ishmael-style-A-ex/comfy-venv/" + ("Scripts/python.exe" if os.name == "nt" else "bin/python"))
EXTRA_ARGS = shlex.split(os.environ.get("ISHMAEL_COMFY_ARGS", ""))


def node(kind, **inputs):
    return {"class_type": kind, "inputs": inputs}


def get(path, timeout=30):
    return urllib.request.urlopen(BASE + path, timeout=timeout).read()


def server_up():
    try:
        get("/system_stats", 3)
        return True
    except OSError:
        return False


def start_server():
    """Start ComfyUI (GPU unless ISHMAEL_COMFY_ARGS says otherwise) if it is down.
    Returns the process we started, or None when a server was already running (then we leave it running)."""
    if server_up():
        return None
    if not os.path.isfile(os.path.join(COMFY, "main.py")) or not os.path.isfile(COMFY_PY):
        sys.exit(f"ComfyUI not found (ISHMAEL_COMFY={COMFY}, ISHMAEL_COMFY_PY={COMFY_PY}). Run scripts/install_deps.sh")
    port = str(urllib.parse.urlsplit(BASE).port or 8188)
    proc = subprocess.Popen(
        [COMFY_PY, "main.py", "--port", port, *EXTRA_ARGS], cwd=COMFY,
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    start = time.time()
    while time.time() - start < 300:
        if server_up():
            return proc
        if proc.poll() is not None:
            break
        time.sleep(3)
    proc.terminate()
    sys.exit("ComfyUI server did not start (check that the NVIDIA driver and the CUDA PyTorch are installed: scripts/doctor.sh)")


def run(workflow, poll=3):
    """Queue a workflow, wait until it is done and return the list of output files [(subfolder, filename, type), ...]."""
    body = json.dumps({"prompt": workflow}).encode()
    request = urllib.request.Request(BASE + "/prompt", data=body, headers={"Content-Type": "application/json"})
    try:
        job = json.load(urllib.request.urlopen(request))["prompt_id"]
    except urllib.error.HTTPError as error:
        sys.exit(error.read().decode())
    while True:
        history = json.loads(get(f"/history/{job}"))
        if job in history:
            break
        time.sleep(poll)
    status = history[job]["status"]
    files = [(f.get("subfolder", ""), f["filename"], f.get("type", "output"))
             for out in history[job]["outputs"].values() for value in out.values() if isinstance(value, list)
             for f in value if isinstance(f, dict) and "filename" in f]
    if status.get("status_str") != "success" or not files:
        sys.exit("generation failed: " + json.dumps(status)[-1500:])
    return files


def download(subfolder, filename, kind="output"):
    return get("/view?" + urllib.parse.urlencode({"filename": filename, "subfolder": subfolder, "type": kind}), 600)
