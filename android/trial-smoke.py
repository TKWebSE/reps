"""Interact with the installed trial on a fresh CI emulator only."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET


def adb(*args):
    return subprocess.check_output(["adb", *args], timeout=30)


def find(label, shot):
    for _ in range(15):
        time.sleep(1)
        result = adb("shell", "uiautomator", "dump", "/sdcard/reps.xml")
        if b"dumped" not in result:
            continue
        xml = adb("exec-out", "cat", "/sdcard/reps.xml")
        with open(shot, "wb") as output:
            output.write(adb("exec-out", "screencap", "-p"))
        if not xml.startswith(b"<?xml"):
            continue
        root = ET.fromstring(xml)
        print("UI", [n.get("text", "")[:24] for n in root.iter("node") if n.get("text")][:24])
        # The stock launcher can stall during first boot on a busy CI host.
        # Only acknowledge Wait for that exact system dialog, never an app ANR.
        if any(n.get("text") == "Pixel Launcher isn't responding" for n in root.iter("node")):
            wait = next(n for n in root.iter("node") if n.get("text") == "Wait")
            tap(list(map(int, re.findall(r"\d+", wait.get("bounds")))))
            continue
        for node in root.iter("node"):
            if label == (node.get("text", "") + node.get("content-desc", "")):
                return list(map(int, re.findall(r"\d+", node.get("bounds"))))
    raise RuntimeError("Expected reps control not visible: " + label)


def tap(bounds):
    x, y, right, bottom = bounds
    adb("shell", "input", "tap", str((x+right)//2), str((y+bottom)//2))


time.sleep(12)
tap(find("+50回", "home.png"))
undo = find("取り消す", "recorded.png")
xml = adb("exec-out", "cat", "/sdcard/reps.xml").decode()
assert 'text="50回"' in xml or 'content-desc="50回"' in xml
tap(undo)
find("0回", "undone.png")
xml = adb("exec-out", "cat", "/sdcard/reps.xml").decode()
assert 'text="50回"' not in xml and 'content-desc="50回"' not in xml
