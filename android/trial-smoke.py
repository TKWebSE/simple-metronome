"""Interact with the installed trial on a fresh CI emulator only."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET


def adb(*args):
    return subprocess.check_output(["adb", *args], timeout=30)


def find(label, shot):
    for _ in range(10):
        time.sleep(2)
        adb("shell", "uiautomator", "dump", "/sdcard/metronome.xml")
        xml = adb("exec-out", "cat", "/sdcard/metronome.xml")
        with open(shot, "wb") as output:
            output.write(adb("exec-out", "screencap", "-p"))
        for node in ET.fromstring(xml).iter("node"):
            if label in (node.get("text", "") + node.get("content-desc", "")):
                return list(map(int, re.findall(r"\d+", node.get("bounds"))))
    raise RuntimeError("Expected metronome control not visible")


def tap(bounds):
    x, y, right, bottom = bounds
    adb("shell", "input", "tap", str((x+right)//2), str((y+bottom)//2))


tap(find("音 OFF", "home.png"))
find("音 ON", "enabled.png")
tap(find("開始", "enabled.png"))
find("再生中", "playing.png")
adb("shell", "input", "keyevent", "3")
time.sleep(2)
adb("shell", "am", "start", "-W", "-n", "io.github.tkwebse.simplemetronome.trial/.MainActivity")
find("停止中", "returned.png")
find("音 OFF", "returned.png")
