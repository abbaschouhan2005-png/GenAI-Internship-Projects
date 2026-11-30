import argparse
import json
import os
import re
import subprocess
from dataclasses import dataclass, asdict
from typing import List, Dict, Any

FILLER_PATTERNS = [
    r"\bumm+\b",
    r"\buhh+\b",
    r"\berr+\b",
    r"\bso basically\b",
    r"\byou know\b",
    r"\blike,\s*",
]


@dataclass
class Segment:
    start: float
    end: float
    text: str
    words: List[Dict[str, Any]]
    keep: bool = True
    cut_reason: str = ""


def clean_fillers(text: str) -> str:
    cleaned = text
    for pat in FILLER_PATTERNS:
        cleaned = re.sub(pat, "", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s{2,}", " ", cleaned).strip(" ,")
    return cleaned


def build_edit_plan(transcript_segments: List[Dict[str, Any]], max_duration_sec: float = 58.0, min_silence_gap: float = 1.2) -> Dict[str, Any]:
    """
    Analyzes timestamped transcript segments:
    - Marks silences >= min_silence_gap between segments
    - Detects filler-only segments or repeated retakes
    - Selects complete sentences up to max_duration_sec (leaving ~2s for title card)
    """
    plan_segments: List[Segment] = []
    seen_prefixes = set()
    kept_duration = 0.0

    for i, raw in enumerate(transcript_segments):
        start = float(raw["start"])
        end = float(raw["end"])
        text = str(raw["text"]).strip()
        words = raw.get("words", [])

        if i > 0:
            prev_end = float(transcript_segments[i - 1]["end"])
            gap = round(start - prev_end, 2)
            if gap >= min_silence_gap:
                plan_segments.append(
                    Segment(start=prev_end, end=start, text="", words=[], keep=False, cut_reason=f"{gap}s silence")
                )

        cleaned = clean_fillers(text)
        norm_prefix = re.sub(r"[^a-z0-9 ]", "", cleaned.lower())[:36]

        if not cleaned or len(cleaned.split()) <= 1 and re.match(r"^(umm+|uhh+|so|basically)$", text.lower()):
            plan_segments.append(Segment(start, end, text, words, keep=False, cut_reason=f'filler: "{text}"'))
            continue

        if norm_prefix and norm_prefix in seen_prefixes:
            plan_segments.append(Segment(start, end, text, words, keep=False, cut_reason="repeated retake"))
            continue

        if norm_prefix:
            seen_prefixes.add(norm_prefix)

        dur = max(0.2, end - start)
        if kept_duration + dur <= max_duration_sec:
            kept_words = [w for w in words if not re.match(r"^(umm+|uhh+)$", str(w.get("word", "")), re.I)]
            plan_segments.append(Segment(start, end, cleaned, kept_words, keep=True, cut_reason=""))
            kept_duration += dur
        else:
            plan_segments.append(Segment(start, end, text, words, keep=False, cut_reason="trimmed to fit <= 60s"))

    kept = [s for s in plan_segments if s.keep]
    return {
        "maxDurationSec": 60.0,
        "titleCardSec": 1.8,
        "keptSpeechSec": round(kept_duration, 2),
        "estimatedReelSec": round(kept_duration + 1.8, 2),
        "segments": [asdict(s) for s in plan_segments],
        "keptCount": len(kept),
        "cutCount": len(plan_segments) - len(kept),
    }


def fmt_ass_time(sec: float) -> str:
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def generate_ass_subtitles(plan: Dict[str, Any], out_path: str) -> str:
    """Generates ASS subtitle file with active word-by-word highlight (\\k karaoke tags)."""
    header = """[Script Info]
Title: One-Minute Reel Cut
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ReelCap,Arial,64,&H0000D4FF,&H00FFFFFF,&H00111827,&H80000000,-1,0,0,0,100,100,0,0,1,4,1,2,70,70,340,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    cursor = float(plan.get("titleCardSec", 1.8))

    for seg in plan["segments"]:
        if not seg["keep"]:
            continue
        dur = max(0.3, seg["end"] - seg["start"])
        words = seg.get("words") or [{"word": w} for w in seg["text"].split()]
        if not words:
            continue
        cs_per_word = max(10, int((dur * 100) / len(words)))
        karaoke = "".join(f"{{\\k{cs_per_word}}}{w['word']} " for w in words).strip()
        events.append(
            f"Dialogue: 0,{fmt_ass_time(cursor)},{fmt_ass_time(cursor + dur)},ReelCap,,0,0,0,,{karaoke}"
        )
        cursor += dur

    content = header + "\n".join(events) + "\n"
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(content)
    return out_path


def build_ffmpeg_command(video_path: str, plan: Dict[str, Any], ass_path: str, output_path: str, title: str = "GenAI Build") -> List[str]:
    kept = [s for s in plan["segments"] if s["keep"]]
    if not kept:
        raise ValueError("Edit plan has zero kept segments.")

    filters = []
    concat_inputs = []
    title_sec = float(plan.get("titleCardSec", 1.8))

    # Intro 9:16 title card with silent audio
    filters.append(
        f"color=c=#0f172a:s=1080x1920:d={title_sec}[tc_v];"
        f"[tc_v]drawtext=text='{title}':fontcolor=white:fontsize=64:x=(w-text_w)/2:y=(h-text_h)/2[vtitle];"
        f"anullsrc=r=44100:cl=stereo,atrim=0:{title_sec}[atitle]"
    )
    concat_inputs.append("[vtitle][atitle]")

    # Crop 9:16 keeping face centered + audio fade per kept clip
    for idx, seg in enumerate(kept):
        filters.append(
            f"[0:v]trim=start={seg['start']}:end={seg['end']},setpts=PTS-STARTPTS,"
            f"crop=ih*9/16:ih:(iw-ih*9/16)/2:0,scale=1080:1920[v{idx}];"
            f"[0:a]atrim=start={seg['start']}:end={seg['end']},asetpts=PTS-STARTPTS,"
            f"afade=t=in:st=0:d=0.05[a{idx}]"
        )
        concat_inputs.append(f"[v{idx}][a{idx}]")

    n_clips = len(kept) + 1
    safe_ass = ass_path.replace("\\", "/").replace(":", "\\:")
    filters.append(
        f"{''.join(concat_inputs)}concat=n={n_clips}:v=1:a=1[vcat][acat];"
        f"[vcat]ass='{safe_ass}'[vout];"
        f"[acat]afade=t=out:st={max(0.5, plan['estimatedReelSec'] - 0.8)}:d=0.8[aout]"
    )

    return [
        "ffmpeg", "-y", "-i", video_path,
        "-filter_complex", ";".join(filters),
        "-map", "[vout]", "-map", "[aout]",
        "-t", "60",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac",
        output_path,
    ]


def main():
    parser = argparse.ArgumentParser(description="One-Minute Reel Cut — Edit Plan & FFmpeg Reel Builder")
    parser.add_argument("--transcript", default="sample-transcript.json", help="Timestamped transcript JSON")
    parser.add_argument("--video", default="", help="Path to raw video YOU filmed yourself")
    parser.add_argument("--out", default="reel-60s.mp4", help="Output 9:16 reel path")
    parser.add_argument("--plan-out", default="edit-plan.json", help="Save edit plan JSON")
    parser.add_argument("--render", action="store_true", help="Run ffmpeg render after generating edit plan")
    args = parser.parse_args()

    with open(args.transcript, "r", encoding="utf-8") as f:
        transcript = json.load(f)

    plan = build_edit_plan(transcript["segments"])
    with open(args.plan_out, "w", encoding="utf-8") as f:
        json.dump(plan, f, indent=2)

    ass_path = os.path.splitext(args.out)[0] + ".ass"
    generate_ass_subtitles(plan, ass_path)

    print(f"Edit Plan ready: {plan['keptCount']} kept, {plan['cutCount']} cut -> {plan['estimatedReelSec']}s total (<= 60s)")
    if args.render:
        if not args.video:
            raise SystemExit("Error: pass --video <your-self-filmed-video.mp4> to render.")
        cmd = build_ffmpeg_command(args.video, plan, ass_path, args.out, title=transcript.get("title", "60s Reel"))
        subprocess.run(cmd, check=True)


if __name__ == "__main__":
    main()
