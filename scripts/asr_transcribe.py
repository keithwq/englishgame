import argparse
import json
import os
import sys
import wave
from pathlib import Path

for _proxy_key in ("NO_PROXY", "no_proxy"):
    _val = os.environ.get(_proxy_key)
    if _val:
        _filtered = [
            part.strip()
            for part in _val.split(",")
            if part.strip() and "::" not in part
        ]
        os.environ[_proxy_key] = ",".join(_filtered)

import numpy as np
from faster_whisper import WhisperModel

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CACHE_DIR = str(REPO_ROOT / ".cache" / "whisper")
DEFAULT_MODEL = os.environ.get("ASR_WHISPER_MODEL", "base.en")
VOCAB_INITIAL_PROMPT = (
    "Single English vocabulary word: star, moon, honey, lantern, meadow, breeze, "
    "sparkle, whisper, courage, starlight, serenity, harmony, comet, brook, willow, "
    "forest, river, apple, cloud, clock."
)


def configure_utf8_stdio() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", line_buffering=True)
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", line_buffering=True)


def load_model(model_name: str, cache_dir: str) -> WhisperModel:
    os.makedirs(cache_dir, exist_ok=True)
    try:
        return WhisperModel(
            model_name,
            device="cpu",
            compute_type="int8",
            download_root=cache_dir,
            local_files_only=True,
        )
    except Exception:
        pass

    try:
        return WhisperModel(
            model_name,
            device="cpu",
            compute_type="int8",
            download_root=cache_dir,
        )
    except Exception:
        if not os.environ.get("HF_ENDPOINT"):
            os.environ["HF_ENDPOINT"] = "https://hf-mirror.com"
            return WhisperModel(
                model_name,
                device="cpu",
                compute_type="int8",
                download_root=cache_dir,
            )
        raise


def read_wav_float32_16k(audio_path: str) -> tuple[np.ndarray, bool]:
    with wave.open(audio_path, "rb") as wf:
        channels = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        framerate = wf.getframerate()
        frames = wf.getnframes()
        raw = wf.readframes(frames)

    if sampwidth == 2:
        pcm = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    elif sampwidth == 4:
        pcm = np.frombuffer(raw, dtype=np.int32).astype(np.float32) / 2147483648.0
    elif sampwidth == 1:
        pcm = (np.frombuffer(raw, dtype=np.uint8).astype(np.float32) - 128.0) / 128.0
    else:
        raise ValueError(f"Unsupported WAV sample width: {sampwidth}")

    if channels > 1:
        pcm = pcm.reshape(-1, channels).mean(axis=1)

    if framerate != 16000 and pcm.size > 1:
        target_len = max(1, int(round(pcm.size * 16000.0 / float(framerate))))
        src_x = np.linspace(0.0, 1.0, num=pcm.size, endpoint=False)
        dst_x = np.linspace(0.0, 1.0, num=target_len, endpoint=False)
        pcm = np.interp(dst_x, src_x, pcm).astype(np.float32)

    if pcm.size < 1200:
        return pcm, True

    peak = float(np.max(np.abs(pcm)))
    rms = float(np.sqrt(np.mean(pcm * pcm)))
    if peak < 0.008 or rms < 0.0018:
        return pcm, True

    threshold = max(peak * 0.06, 0.004)
    active_idx = np.flatnonzero(np.abs(pcm) > threshold)
    if active_idx.size > 0:
        start_idx = max(0, int(active_idx[0]) - 2400)
        end_idx = min(int(pcm.size), int(active_idx[-1]) + 2400)
        trimmed = pcm[start_idx:end_idx]
        if trimmed.size >= 800:
            pcm = trimmed

    seg_peak = float(np.max(np.abs(pcm)))
    if seg_peak > 1e-6:
        pcm = np.clip(pcm * (0.85 / seg_peak), -1.0, 1.0).astype(np.float32)

    padded = np.pad(pcm, (5600, 5600), mode="constant").astype(np.float32)
    return padded, False


def transcribe_file(model: WhisperModel, audio_path: str) -> dict:
    if not os.path.isfile(audio_path):
        return {"ok": False, "error": f"Audio file not found: {audio_path}"}

    is_wav = audio_path.lower().endswith(".wav")
    if is_wav:
        audio_input, too_quiet = read_wav_float32_16k(audio_path)
        if too_quiet:
            return {"ok": True, "text": "", "tooQuiet": True}
    else:
        audio_input = audio_path

    segments, _ = model.transcribe(
        audio_input,
        language="en",
        beam_size=5,
        best_of=5,
        temperature=0.0,
        condition_on_previous_text=False,
        without_timestamps=True,
        vad_filter=False,
        initial_prompt=VOCAB_INITIAL_PROMPT,
    )
    text = " ".join(seg.text.strip() for seg in segments if seg.text and seg.text.strip()).strip()
    return {"ok": True, "text": text, "tooQuiet": False}


def run_server(model: WhisperModel) -> None:
    print(json.dumps({"ready": True}, ensure_ascii=False), flush=True)
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        req_id = None
        try:
            payload = json.loads(line)
            req_id = payload.get("id")
            audio_path = str(payload.get("path") or "")
            result = transcribe_file(model, audio_path)
            result["id"] = req_id
        except Exception as exc:
            result = {"id": req_id, "ok": False, "error": str(exc)}
        print(json.dumps(result, ensure_ascii=False), flush=True)


def main() -> int:
    configure_utf8_stdio()
    parser = argparse.ArgumentParser(description="Offline faster-whisper ASR worker")
    parser.add_argument("--model", default=DEFAULT_MODEL)
    parser.add_argument("--cache", default=DEFAULT_CACHE_DIR)
    parser.add_argument("--warmup", action="store_true")
    parser.add_argument("--once", default=None)
    parser.add_argument("--server", action="store_true")
    args = parser.parse_args()

    model = load_model(args.model, args.cache)

    if args.warmup:
        print(
            json.dumps({"ok": True, "ready": True, "model": args.model}, ensure_ascii=False),
            flush=True,
        )
        return 0

    if args.once:
        res = transcribe_file(model, args.once)
        print(json.dumps(res, ensure_ascii=False), flush=True)
        return 0 if res.get("ok") else 1

    run_server(model)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
