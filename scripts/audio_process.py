#!/usr/bin/env python3
"""Trim the outer silence of short TTS clips and match IR recorded-sound loudness.
Passages are only loudness-normalized; their timeline is unchanged.
"""
import math
import re
import subprocess
import sys
from array import array
from pathlib import Path

SR = 24000
PADDING = 0.080
TARGET_LUFS = -17.0  # The 58 IR sound clips together measure -16.8 LUFS.
LUFS_RANGE = (-18.5, -15.5)
MAX_TRAILING = 0.150
SILENCE_DB = -50.0
WINDOW = SR // 100  # 10 ms
PROCESSING = "trim80ms-17lufs-v1"


def is_passage(path):
    return Path(path).name.endswith("_passage.mp3")


def ffmpeg(args, data=None):
    cmd = ["ffmpeg", "-nostdin", "-hide_banner", "-nostats", "-threads", "1",
           "-filter_threads", "1", *args]
    r = subprocess.run(cmd, input=data, capture_output=True)
    if r.returncode:
        raise RuntimeError(f"ffmpeg failed: {r.stderr.decode(errors='replace')[-1000:]}")
    return r


def decode(path):
    r = ffmpeg(["-v", "error", "-i", str(path), "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"])
    samples = array("f")
    samples.frombytes(r.stdout)
    if sys.byteorder != "little":
        samples.byteswap()
    return samples


def pcm(samples):
    if sys.byteorder == "little":
        return samples.tobytes()
    copy = array("f", samples)
    copy.byteswap()
    return copy.tobytes()


RAW = ["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-"]


def loudness(samples):
    data = pcm(samples)
    # EBU R128 needs at least 400 ms. Repeat very short clips for measurement only.
    if 0 < len(samples) < SR // 2:
        data *= math.ceil((SR // 2) / len(samples))
    r = ffmpeg([*RAW, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], data)
    return parse_loudness(r)


def parse_loudness(r):
    s = r.stderr.decode(errors="replace")
    s = s[s.rfind("Summary:"):]
    integrated = re.search(r"I:\s+(-?[\d.]+|-inf)\s+LUFS", s)
    peak = re.search(r"Peak:\s+(-?[\d.]+|-inf)\s+dBFS", s)
    if not integrated or not peak:
        raise RuntimeError("Could not measure audio loudness")
    return float(integrated.group(1)), float(peak.group(1))


def bounds(samples, gain=1.0):
    """First and last audible sample, measured in 10 ms RMS windows from each end."""
    threshold = (10 ** (SILENCE_DB / 20) / gain) ** 2
    n = len(samples)

    def audible(a, b):
        return sum(x * x for x in samples[a:b]) / (b - a) > threshold

    start = None
    for a in range(0, n, WINDOW):
        b = min(n, a + WINDOW)
        if audible(a, b):
            start = a
            break
    if start is None:
        raise RuntimeError("Audio clip is silent")
    end = n
    for b in range(n, start, -WINDOW):
        a = max(start, b - WINDOW)
        if audible(a, b):
            end = b
            break
    return start, end


def trim(samples, gain):
    start, end = bounds(samples, gain)
    pad = round(PADDING * SR)
    left = samples[max(0, start - pad):start]
    right = samples[end:min(len(samples), end + pad)]
    out = array("f", [0.0]) * (pad - len(left))
    out.extend(left)
    out.extend(samples[start:end])
    out.extend(right)
    out.extend(array("f", [0.0]) * (pad - len(right)))
    return out


def render(samples, gain_db, extra=""):
    # No automatic makeup gain; compensate the limiter's lookahead so timing stays fixed.
    filters = (f"{extra}volume={gain_db:.3f}dB,"
               "alimiter=limit=0.794328:attack=5:release=50:level=disabled:latency=1")
    r = ffmpeg([*RAW, "-af", filters, "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], pcm(samples))
    out = array("f")
    out.frombytes(r.stdout)
    if sys.byteorder != "little":
        out.byteswap()
    if len(out) < len(samples):
        # The limiter can hold back the final samples.
        raise RuntimeError(f"Limiter shortened audio: {len(samples)} -> {len(out)}")
    return out[:len(samples)]


def encode(samples, path):
    ffmpeg(["-y", "-v", "error", *RAW, "-c:a", "libmp3lame", "-b:a", "48k",
            "-ar", str(SR), "-ac", "1", "-write_xing", "1", str(path)], pcm(samples))
    if path.stat().st_size <= 400:
        raise RuntimeError(f"Processed audio is empty: {path}")


def analyze(path):
    # Decode and measure loudness in a single ffmpeg process.
    r = ffmpeg([
        "-i", str(path), "-filter_complex",
        "[0:a]asplit=2[a][b];[b]ebur128=peak=true:framelog=quiet[c]",
        "-map", "[a]", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-",
        "-map", "[c]", "-f", "null", "-",
    ])
    samples = array("f")
    samples.frombytes(r.stdout)
    if sys.byteorder != "little":
        samples.byteswap()
    lufs, peak = loudness(samples) if 0 < len(samples) < SR // 2 else parse_loudness(r)
    start, end = bounds(samples)
    return {
        "lufs": lufs,
        "peak": peak,
        "leading": start / SR,
        "trailing": (len(samples) - end) / SR,
        "duration": len(samples) / SR,
    }


def process(path):
    path = Path(path)
    samples = decode(path)
    measured, _ = loudness(samples)
    if measured <= -70:
        raise RuntimeError(f"Audio clip is silent: {path}")
    gain_db = TARGET_LUFS - measured
    if not is_passage(path):
        samples = trim(samples, 10 ** (gain_db / 20))
        measured, _ = loudness(samples)
        gain_db = TARGET_LUFS - measured

    tmp = path.with_suffix(".processing.mp3")
    try:
        # MP3 encoding and peak limiting can lower loudness; measure the encoded result.
        for attempt in range(4):
            out = render(samples, gain_db)
            encode(out, tmp)
            actual, _ = loudness(decode(tmp))
            if abs(actual - TARGET_LUFS) <= 0.5:
                break
            gain_db += TARGET_LUFS - actual
        else:
            if not LUFS_RANGE[0] <= actual <= LUFS_RANGE[1]:
                # A few short words have sharp consonant peaks. Compress those before limiting.
                base = TARGET_LUFS - measured
                extra = (f"volume={base:.3f}dB,"
                         "acompressor=threshold=0.125:ratio=4:attack=1:release=50:makeup=1,")
                gain_db = 3.0
                for _ in range(5):
                    out = render(samples, gain_db, extra)
                    encode(out, tmp)
                    actual, _ = loudness(decode(tmp))
                    if abs(actual - TARGET_LUFS) <= 0.5:
                        break
                    gain_db += TARGET_LUFS - actual
                if not LUFS_RANGE[0] <= actual <= LUFS_RANGE[1]:
                    raise RuntimeError(f"Could not normalize {path}: {actual} LUFS")
        if not is_passage(path):
            # Normalization and MP3 encoding can shift the level of quiet edges.
            # Check the encoded result and trim again at its final level if needed.
            decoded = decode(tmp)
            start, end = bounds(decoded)
            if start / SR > 0.120 or (len(decoded) - end) / SR > 0.120:
                pad = round(PADDING * SR)
                left = max(0, start - pad)
                right = min(len(out), end + pad)
                final = array("f", [0.0]) * max(0, pad - start)
                final.extend(out[left:right])
                final.extend(array("f", [0.0]) * max(0, end + pad - len(out)))
                encode(final, tmp)
                check_lufs, _ = loudness(decode(tmp))
                if not LUFS_RANGE[0] <= check_lufs <= LUFS_RANGE[1]:
                    raise RuntimeError(f"Could not normalize {path}: {check_lufs} LUFS")
        # Some encoded passages can exceed the true-peak limit after MP3 encoding.
        # Reduce gain without changing the timeline when that happens.
        analysis = analyze(tmp)
        if analysis["peak"] > -0.5:
            reduction = -1.0 - analysis["peak"]
            factor = 10 ** (reduction / 20)
            encode(array("f", (x * factor for x in decode(tmp))), tmp)
            analysis = analyze(tmp)
            if analysis["peak"] > -0.5 or not LUFS_RANGE[0] <= analysis["lufs"] <= LUFS_RANGE[1]:
                raise RuntimeError(f"Could not correct audio peak for {path}: {analysis}")
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)
