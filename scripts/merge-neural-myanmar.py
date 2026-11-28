import json,sys,shutil
from pathlib import Path
root=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
manifests=list(root.glob("*/manifest-v1.json"))
if not manifests:raise RuntimeError("No neural pack parts")
m=None;failures={}
for path in manifests:
    p=path.parent;j=json.loads(path.read_text())
    if m is None:
        m=j;m["levelCoverage"]={k:dict(v,playable=0) for k,v in j["levelCoverage"].items()};m["entries"]={};m["shards"]={}
    m["entries"].update(j["entries"]);m["shards"].update(j["shards"])
    for k,v in j["levelCoverage"].items():m["levelCoverage"][k]["playable"]+=v["playable"]
    failures.update(json.loads((p/"failures-v1.json").read_text()))
    for f in p.iterdir():
        if f.name.startswith("pack-") or f.name.startswith("NARA-") or f.name=="README.md":shutil.copyfile(f,out/f.name)
m["uniqueTranslations"]=len(m["entries"]);m["failedTranslations"]=len(failures)
if m["uniqueTranslations"]<0.95*m["requestedTranslations"]:raise RuntimeError("Neural coverage below 95%; retaining existing sample")
(out/"manifest-v1.json").write_text(json.dumps(m,ensure_ascii=False,separators=(",",":")))
(out/"failures-v1.json").write_text(json.dumps(failures,ensure_ascii=False))
print("Neural coverage",m["uniqueTranslations"],"/",m["requestedTranslations"],"failed",len(failures))
