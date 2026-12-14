"""Create browser-compatible MP4 copies from the portfolio's public Drive files."""
from pathlib import Path
import json, os, re, subprocess as sp, sys, tempfile, shutil

out = Path("media")
out.mkdir(exist_ok=True)
projects = json.loads(Path("projects.json").read_text())

def probe(path):
    raw = sp.check_output(["ffprobe", "-v", "error", "-show_entries",
        "stream=codec_type,codec_name,width,height:format=duration", "-of", "json", path])
    data = json.loads(raw)
    video = next(s for s in data["streams"] if s["codec_type"] == "video")
    return video, float(data["format"]["duration"]), any(s["codec_type"] == "audio" for s in data["streams"])

def prepare(p, temp):
    slug, fid = p["slug"], p["driveId"]
    assert re.fullmatch(r"project-\d+", slug) and re.fullmatch(r"[a-zA-Z0-9_-]+", fid)
    src, dst = temp/"original", temp/"output.mp4"
    print("Preparing", slug, flush=True)
    sp.run(["curl","-fsSL","--retry","2","--max-time","360","-o",src,
        "https://drive.usercontent.google.com/download?id="+fid+"&export=download&confirm=t"], check=False)
    if not src.exists() or src.stat().st_size < 100000:
        sp.run(["gdown","--no-cookies","--quiet",f"https://drive.google.com/uc?id={fid}","-O",src],check=True,timeout=420)
    video, seconds, audio = probe(src)
    m,s = map(int,p['duration'].split(':'))
    if abs(seconds-(60*m+s))>3:
        raise ValueError(f"{slug} duration {seconds} disagrees with catalog")
    vertical = p["ratio"] == "9:16"
    rate = 2800 if vertical else (2600 if seconds<200 else 1700)
    size = "720:1280" if vertical else "1280:720"
    args = ["ffmpeg","-v","error","-nostdin","-y","-i",src,"-map","0:v:0","-map","0:a:0?","-map_metadata","-1","-map_chapters","-1"]
    if video["codec_name"]=="h264" and src.stat().st_size*8/seconds < rate*1000 and max(video["width"],video["height"])<=1920:
        args += ["-c:v","copy"]
    else:
        args += ["-vf",f"scale={size}:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1",
            "-c:v","libx264","-preset","veryfast","-pix_fmt","yuv420p","-crf","20",
            "-maxrate",f"{rate}k","-bufsize",f"{2*rate}k","-fpsmax","30","-g","60"]
    sp.run(args+["-c:a","aac","-ac","2","-b:a","128k","-movflags","+faststart",dst],check=True,timeout=900)
    info, length, has_sound = probe(dst)
    if info["codec_name"]!="h264" or abs(seconds-length)>1 or (audio and not has_sound):
        raise ValueError("Invalid export")
    print(f"{slug}: {length:.1f}s, {dst.stat().st_size} bytes, audio={has_sound}",flush=True)
    shutil.move(dst,out/(slug+".mp4"))

failed=[]
for idx in sys.argv[1:]:
    p=projects[int(idx)-1]
    try:
        with tempfile.TemporaryDirectory() as d:
            prepare(p,Path(d))
    except Exception as error:
        print("::error::",p["slug"],str(error),flush=True)
        failed.append(idx)
if failed:
    sys.exit("Failed exports: "+", ".join(failed))
