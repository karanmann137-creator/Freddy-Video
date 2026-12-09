import os, sys, numpy as np, sherpa_onnx, soundfile as sf
D=os.path.expanduser("~/.cache/freddy-voice/kokoro-multi-lang-v1_0")
NAMES=("af_alloy af_aoede af_bella af_heart af_jessica af_kore af_nicole af_nova af_river af_sarah af_sky "
 "am_adam am_echo am_eric am_fenrir am_liam am_michael am_onyx am_puck am_santa "
 "bf_alice bf_emma bf_isabella bf_lily bm_daniel bm_fable bm_george bm_lewis").split()
cfg=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
 model=f"{D}/model.onnx",voices=f"{D}/voices.bin",tokens=f"{D}/tokens.txt",data_dir=f"{D}/espeak-ng-data",dict_dir=f"{D}/dict",lexicon=f"{D}/lexicon-us-en.txt"),num_threads=2))
tts=sherpa_onnx.OfflineTts(cfg)
for v in sys.argv[1:]:
    a=tts.generate("Freddy Fix It.",sid=NAMES.index(v),speed=0.95)
    sf.write(f"src-{v}.wav",np.asarray(a.samples,dtype="float32"),int(a.sample_rate))
