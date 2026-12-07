"""Merge reusable audio parts without mutating input manifests; validate current source coverage."""
import json,sys,shutil,re,unicodedata,hashlib
from pathlib import Path
root=Path(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
manifests=sorted(root.glob("*/manifest-v1.json"))
if not manifests:raise RuntimeError("No neural pack parts")
# Modified for Daily German sentence audio.
rows=[]
for f in ("daily-conversation-core.json","daily-conversation-extra.json"):
    rows.extend(json.loads(Path(f).read_text(encoding="utf-8")))
if len(rows)!=3317 or [r[0] for r in rows]!=list(range(1,3318)):
    raise ValueError("Invalid daily sentence source")
data={"bank":[{"mm":r[4],"level":r[3]} for r in rows]}
norm=lambda t:unicodedata.normalize("NFC",str(t or "").strip())
levels={}
for w in data["bank"]:levels.setdefault(w["level"],set()).add(norm(w.get("mm") or w.get("my")))
expected=set().union(*levels.values())
entries={};shards={}
for path in manifests:
    p=path.parent;j=json.loads(path.read_text())
    if j.get("version")!=1 or j.get("provider")!="Nara Mini v1 / Shoon (Neural)":continue
    groups={}
    for key,value in j.get("entries",{}).items():
        if key not in expected or not isinstance(value,list) or len(value)!=3:continue
        name,offset,length=value
        if isinstance(name,str) and re.fullmatch(r"pack-[0-9a-f]{20}\.bin",name) and isinstance(offset,int) and isinstance(length,int):
            groups.setdefault(name,[]).append((key,value))
    for name,group in groups.items():
        try:blob=(p/name).read_bytes()
        except OSError:continue
        if len(blob)!=j.get("shards",{}).get(name) or name!="pack-"+hashlib.sha256(blob).hexdigest()[:20]+".bin":continue
        valid=[]
        for key,value in group:
            _,offset,length=value
            if offset<0 or length<100 or offset+length>len(blob):continue
            clip=blob[offset:offset+length]
            if clip.startswith(b"ID3") or clip[0]==255 and clip[1]&224==224:valid.append((key,value))
        if valid:
            dest=out/name
            if not dest.exists():dest.write_bytes(blob)
            entries.update(valid);shards[name]=len(blob)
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
