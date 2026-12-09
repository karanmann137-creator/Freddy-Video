#!/usr/bin/env python3
"""Real recorded sounds from the private Freddy-sounds library (Pixabay, owner 2026-12-09).

  python3 tools/sounds.py list [word]        # categories and files, optionally filtered
  python3 tools/sounds.py get <file> [name] [--bed]
      copies one sound to public/sfx/pixabay/<name>.wav (name defaults to the category),
      trimmed of silence and levelled (-18 LUFS for a one-shot, -26 LUFS with --bed for
      room tone or ambience), then play it with <Sfx name="pixabay/<name>" ... />.

The library is a private repo: clone it next to this one first (the run attaches it with
add_repo, read access). public/sfx/pixabay/ is git-ignored: Pixabay's license forbids sharing
the files on their own, and this repo is public. Never commit them here; the finished MP4 may
use them freely.
"""
import json, subprocess, sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
LIB = REPO.parent / "freddy-sounds"
OUT = REPO / "public" / "sfx" / "pixabay"


def catalog():
    if not (LIB / "catalog.json").exists():
        sys.exit(f"sound library not found at {LIB}: attach karanmann137-creator/Freddy-sounds "
                 f"(add_repo) and git clone --depth 1 it there")
    return json.loads((LIB / "catalog.json").read_text())["sounds"]


def main():
    a = sys.argv[1:]
    if not a or a[0] not in ("list", "get"):
        sys.exit(__doc__)
    sounds = catalog()
    if a[0] == "list":
        w = a[1].lower() if len(a) > 1 else ""
        for s in sounds:
            if w in s["file"].lower() or w in s["title"].lower():
                print(f"{s['file']:70} {s['seconds']:6.1f}s  {s['title']}")
        return
    bed = "--bed" in a
    args = [x for x in a[1:] if x != "--bed"]
    s = next((x for x in sounds if x["file"] == args[0]), None)
    if not s:
        sys.exit(f"no such file: {args[0]} (see: python3 tools/sounds.py list)")
    name = args[1] if len(args) > 1 else s["cat"]
    OUT.mkdir(parents=True, exist_ok=True)
    dst = OUT / f"{name}.wav"
    trim = ("silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,"
            "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,")
    level = "loudnorm=I=-26:TP=-3" if bed else "loudnorm=I=-18:TP=-2"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(LIB / "raw" / s["file"]),
                    "-af", ("" if bed else trim) + level, "-ar", "48000", "-ac", "2", str(dst)], check=True)
    print(f"pixabay/{name}  ({s['title']} by {s['author']}, {s['seconds']}s)")


if __name__ == "__main__":
    main()
