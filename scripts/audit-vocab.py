#!/usr/bin/env python3
"""Exhaustive structural audit of the actual bank and exact published audio keys.
Linguistic review is separate; this does not assert semantic or phonetic accuracy.
"""
import argparse,hashlib,json,re,unicodedata
from collections import Counter
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument("--de");p.add_argument("--my");p.add_argument("--require-pronunciation",action="store_true");p.add_argument("--report",default="vocabulary-audit.json");a=p.parse_args()
data=json.loads(re.search(r'<script type="application/json" id="data">(.*?)</script>',Path("index.html").read_text(encoding="utf-8"),re.S).group(1))["bank"]
norm=lambda t:unicodedata.normalize("NFC",str(t or "").strip())
bur=re.compile(r"[\u1000-\u109f\uaa60-\uaa7f\ua9e0-\ua9ff]")
levels={};errors=[];ids=set()
keys={"de":set(),"my":set(),"en":set()}
for w in data:
    lv=w.get("level");i=w.get("id")
    c=levels.setdefault(lv,Counter())
    c["records"]+=1
    if i in ids:errors.append(f"Duplicate ID {i}")
    ids.add(i)
    for lang,t in [("de",norm(w.get("de"))),("my",norm(w.get("mm") or w.get("my"))),("en",norm(w.get("en")))]:
        keys[lang].add(t)
        valid=bool(t) and (bool(bur.search(t)) if lang=="my" else not bur.search(t))
        if valid:c[lang]+=1
        else:errors.append(f"{i} {lv} {lang} invalid: {t}")
    if w.get("type")=="academic collocation" and norm(w.get("mm")).endswith(("ကို","အကြောင်းအရာတစ်ခုအဖြစ်","အခြေအနေဆက်စပ်မှုထဲ","အမျိုးအစားအခြေအနေအလိုက်","ရှုထောင့်စုံမှ")):errors.append(f"{i} incomplete Myanmar collocation")
    if not norm(w.get("pron")):
        if w.get("source")=="goethe-exam-supplement" and w.get("pronSource") and not a.require_pronunciation:c["pendingWrittenPronunciation"]+=1
        else:errors.append(f"{i} missing pronunciation hint")
report={"records":len(data),"unique":{k:len(v) for k,v in keys.items()},"levels":levels,"packs":{}}
for lang,path in [("de",a.de),("my",a.my)]:
    if not path:continue
    root=Path(path);m=json.loads((root/"manifest-v1.json").read_text());entries=m["entries"]
    missing=keys[lang]-entries.keys();extra=entries.keys()-keys[lang]
    if missing:errors.extend(f"{lang} missing clip {t}" for t in sorted(missing))
    if m.get("sample"):errors.append(f"{lang} preview pack is not a full release")
    if m.get("failedTranslations")!=0:errors.append(f"{lang} reports failed clips")
    used={};valid=0;ipa=0
    for t in keys[lang] & entries.keys():
        try:
            name,offset,length,*rest=entries[t]
            if name not in used:
                blob=(root/name).read_bytes()
                if len(blob)!=m["shards"][name] or name!="pack-"+hashlib.sha256(blob).hexdigest()[:20]+".bin":raise ValueError("shard length/hash mismatch")
                used[name]=blob
            blob=used[name]
            if not isinstance(offset,int) or not isinstance(length,int) or offset<0 or length<100 or offset+length>len(blob):raise ValueError("invalid clip bounds")
            clip=blob[offset:offset+length]
            if not (clip.startswith(b"ID3") or clip[0]==255 and clip[1]&224==224):raise ValueError("invalid MP3 frame header")
            if lang=="de":
                if not rest or not norm(rest[0]):raise ValueError("missing German IPA")
                ipa+=1
            valid+=1
        except Exception as e:errors.append(f"{lang} invalid {t}: {e}")
    report["packs"][lang]={"expected":len(keys[lang]),"valid":valid,"missing":len(missing),"obsolete":len(extra),"ipa":ipa,"shards":len(used)}
    for w in data:
        t=norm(w["de"] if lang=="de" else w.get("mm") or w.get("my"))
        if t in entries:levels[w["level"]][lang+"Audio"]+=1
report["errors"]=errors
Path(a.report).write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps({**report,"errors":errors[:20]},ensure_ascii=False,indent=2))
if errors:raise SystemExit(f"FAIL {len(errors)} validation errors")
print("PASS: all records and requested audio packs satisfy structural checks")
