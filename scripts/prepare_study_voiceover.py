"""Prepare project-owned author recordings without TTS, trimming or time stretching."""
from __future__ import annotations

import hashlib
import json
import math
import re
import subprocess
import wave
from pathlib import Path

import imageio_ffmpeg

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets/study-voiceover"


def prepare(directory: Path, fps: int = 30) -> tuple[list[Path], dict]:
    directory.mkdir(parents=True, exist_ok=True)
    spec = json.loads((ASSETS / "narration.json").read_text(encoding="utf-8"))
    manifest = {"title": spec["title"], "speaker": spec["speaker"], "syntheticVoice": False, "fps": fps, "sections": []}
    paths = []
    clock = 0.0
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    for index, section in enumerate(spec["sections"]):
        source = ASSETS / section["file"]
        # Measure integrated loudness; apply one constant, peak-limited gain only.
        measurement = subprocess.run([ffmpeg, "-hide_banner", "-i", str(source), "-af", "loudnorm=I=-18:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True, check=True)
        stats = json.loads(re.findall(r'\{[^{}]+\}', measurement.stderr)[-1])
        gain = round(max(-12, min(12, -18 - float(stats["input_i"]), -1.5 - float(stats["input_tp"]))), 3)
        output = directory / f"{index:02d}-narration.wav"
        subprocess.run([ffmpeg, "-y", "-v", "error", "-i", str(source), "-map", "0:a:0", "-af", f"volume={gain}dB", "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(output)], check=True)
        with wave.open(str(output)) as audio:
            audio_duration = audio.getnframes() / audio.getframerate()
        duration = math.ceil(audio_duration * fps) / fps
        item = {**section, "start": round(clock, 6), "duration": duration, "audioDuration": audio_duration, "gainDb": gain, "inputLufs": float(stats["input_i"]), "inputTruePeakDb": float(stats["input_tp"]), "sourceSha256": hashlib.sha256(source.read_bytes()).hexdigest()}
        manifest["sections"].append(item)
        clock += duration
        paths.append(output)
        print(f"{section['originalFilename']}: {audio_duration:.3f}s, constant gain {gain:+.2f}dB", flush=True)
    manifest["duration"] = round(clock, 6)
    manifest["audioProcessing"] = "Constant per-recording gain toward -18 LUFS, capped at +/-12 dB and source true-peak headroom of -1.5 dB. 48 kHz mono PCM preparation, AAC export. No trimming, synthesized speech, time stretching or overlap."
    return paths, manifest
