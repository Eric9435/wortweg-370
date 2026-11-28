"""Download exact files from the pinned upstream tree; fail early if incomplete."""
import sys
from pathlib import Path
from huggingface_hub import HfApi, hf_hub_download
repo="YeeNyunn/nara-mini-v1"
revision="3bb6734"
root=Path(sys.argv[1])
files=HfApi().list_repo_files(repo,revision=revision)
print("Upstream ONNX files:",[f for f in files if f.startswith("onnx/")],flush=True)
wanted=[f for f in files if f.startswith("frontend/") or f.startswith("onnx/shoon/") or f in {"synthesize.py","requirements.txt","LICENSE","NOTICE","config.json","inference_config.json"}]
if not any(f.endswith("/voice.json") and f.startswith("onnx/shoon/") for f in wanted):
    # Some releases ship nested model assets in the .nara archive.
    import zipfile
    name="packages/nara-mini-1-shoon.nara"
    path=hf_hub_download(repo,filename=name,revision=revision,local_dir=root)
    dest=root/"onnx"/"shoon";dest.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(path) as z:
        for member in z.namelist():
            if Path(member).name=="voice.json" or member.endswith(".onnx"):
                (dest/Path(member).name).write_bytes(z.read(member))
for name in wanted:
    print("Downloading",name,flush=True)
    hf_hub_download(repo,filename=name,revision=revision,local_dir=root)
dest=root/"onnx"/"shoon"
if not (dest/"voice.json").is_file() or len(list(dest.glob("*.onnx")))<2:
    raise RuntimeError(f"Incomplete Shoon voice directory: {list(dest.glob('*'))}")
print("Verified Shoon voice files:",[(f.name,f.stat().st_size) for f in dest.iterdir() if f.is_file()],flush=True)
