"""Build short, silent opening shots from the existing web encodes."""
import json
from pathlib import Path
import subprocess
from imageio_ffmpeg import get_ffmpeg_exe, count_frames_and_secs

shots = json.loads(Path("intro.json").read_text())
films = {p["slug"]:p for p in json.loads(Path("projects.json").read_text())}
output = Path("public/intro")
output.mkdir(exist_ok=True, parents=True)
for slug, start in shots.items():
    if films[slug]["ratio"] != "16:9" or start < 0:
        raise ValueError(slug)
    target = output / f"{slug}.mp4"
    subprocess.run([get_ffmpeg_exe(), "-nostdin", "-v", "error", "-y",
        "-ss", str(start), "-i", f"media/{slug}.mp4", "-t", "7.5",
        "-map", "0:v:0", "-an", "-map_metadata", "-1", "-map_chapters", "-1",
        "-vf", "fps=24,scale=960:540:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=960:540:(ow-iw)/2:(oh-ih)/2,setsar=1",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast",
        "-crf", "22", "-maxrate", "1150k", "-bufsize", "1500k",
        "-movflags", "+faststart", str(target)], check=True)
    frames, seconds = count_frames_and_secs(str(target))
    if frames < 175 or target.stat().st_size > 1500000:
        raise ValueError(f"{slug} has a missing or oversized preview")
    print(f"{slug}: {frames} frames, {seconds}s, {target.stat().st_size} bytes")
