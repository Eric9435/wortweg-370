"""Merge reusable audio parts without mutating input manifests; validate current source coverage."""
import json,sys,shutil,re,unicodedata
from pathlib import Path
root=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
manifests=sorted(root.glob("*/manifest-v1.json"))
if not manifests:raise RuntimeError("No neural pack parts")
data=json.loads(re.search(r'<script type="application/json" id="data">(.*?)</script>',Path("index.html").read_text(encoding="utf-8"),re.S).group(1))
norm=lambda t:unicodedata.normalize("NFC",str(t or "").strip())
levels={}
for w in data["bank"]:levels.setdefault(w["level"],set()).add(norm(w.get("mm") or w.get("my")))
expected=set().union(*levels.values())
entries={};shards={}
for path in manifests:
    p=path.parent;j=json.loads(path.read_text())
    for key,value in j["entries"].items():
        if key in expected and value[0] in j["shards"]:
            entries[key]=value
            shards[value[0]]=j["shards"][value[0]]
            dest=out/value[0]
            if not dest.exists():shutil.copyfile(p/value[0],dest)
    for f in p.iterdir():
        if f.name.startswith("NARA-") or f.name=="README.md":shutil.copyfile(f,out/f.name)
missing=expected-set(entries)
if missing:
    print("MISSING",json.dumps(sorted(missing),ensure_ascii=False),flush=True)
    raise RuntimeError(f"Neural coverage incomplete: {len(entries)}/{len(expected)}")
m={"version":1,"provider":"Nara Mini v1 / Shoon (Neural)","entries":entries,"shards":shards,"wordRecords":len(data["bank"]),"uniqueTranslations":len(entries),"requestedTranslations":len(expected),"failedTranslations":0,"sample":False,"levelCoverage":{k:{"playable":len(v & entries.keys()),"total":len(v)} for k,v in levels.items()}}
(out/"manifest-v1.json").write_text(json.dumps(m,ensure_ascii=False,separators=(",",":")))
(out/"failures-v1.json").write_text("{}")
print("Neural coverage",len(entries),"/",len(expected),"failed 0")
