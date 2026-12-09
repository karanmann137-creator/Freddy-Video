# Jingle sources (2026-12-09)

The owner chose the "warm" tune (bells, ratchet click; woman C#-E-F#-E, man E-G-A-G) and asked for the voice to alternate between a woman and a man.

- `public/sfx/jingle/warm-woman.wav`: Kokoro voice `af_heart` (`say.py af_heart`), sung by `make_jingle_woman.py` (C variant).
- `public/sfx/jingle/warm-man.wav`: the Freddy narrator voice (`tools/tts.py`), sung by `make_jingle.py` (variant C: E-G-A-G). The owner preferred this original over a version in the woman's key, so the two voices are in different keys on purpose.
- Both levelled to -16 LUFS. `make_jingle.py` holds the singing (pyworld), instruments and mix; `SYL` sets the four syllable boundaries of the source recording, which differ per voice.
- Needs: `pip install --break-system-packages pyworld soundfile scipy`.
