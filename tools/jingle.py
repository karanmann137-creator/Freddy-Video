#!/usr/bin/env python3
"""Pick this video's jingle voice. The owner wants the voices to alternate, one video to the next.

  python3 tools/jingle.py next   # prints jingle/warm-woman or jingle/warm-man and records it
  python3 tools/jingle.py peek   # prints the one the next video would get, records nothing

Use the printed name with <Sfx name="..." at={frame} volume={0.7} />.
Commit tools/jingle-last.txt with the video so the next run gets the other voice.
Sources and how the jingle was made: tools/jingle/ (owner chose the "warm" tune, 2026-12-09).
"""
import sys
from pathlib import Path

LAST = Path(__file__).with_name("jingle-last.txt")
VOICES = ["jingle/warm-woman", "jingle/warm-man"]


def nxt():
    last = LAST.read_text().strip() if LAST.exists() else VOICES[1]
    return VOICES[1] if last == VOICES[0] else VOICES[0]


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "peek"
    v = nxt()
    if cmd == "next":
        LAST.write_text(v + "\n")
    print(v)
