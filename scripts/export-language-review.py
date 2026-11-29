#!/usr/bin/env python3
"""Export a complete human-language review queue; never certify translations automatically."""
import csv, json, re, unicodedata, argparse
from pathlib import Path
from collections import Counter
p=argparse.ArgumentParser()
p.add_argument("--out",default="qa-review")
a=p.parse_args()
out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
bank=json.loads(re.search(r'<script type="application/json" id="data">(.*?)</script>',Path("index.html").read_text(encoding="utf-8"),re.S).group(1))["bank"]
def norm(s):return unicodedata.normalize("NFC",str(s or "").strip())
counts=Counter(norm(w.get("de")).casefold() for w in bank)
flags=Counter()
columns=["id","level","type","german","myanmar","english","pronunciation_hint","review_priority","automatic_flags","translation_review","pronunciation_review","cefr_review","reviewer","review_date","correction_notes"]
by_level=Counter()
for level in ("A1","A2","B1","B2","C1","C2"):
    with (out/("review-"+level+".csv")).open("w",encoding="utf-8-sig",newline="") as f:
        writer=csv.DictWriter(f,fieldnames=columns);writer.writeheader()
        for w in bank:
            if w.get("level")!=level:continue
            de,my,en,pron=(norm(w.get("de")),norm(w.get("mm") or w.get("my")),norm(w.get("en")),norm(w.get("pron")))
            reasons=[]
            if counts[de.casefold()]>1:reasons.append("repeated German headword (may be valid)")
            if w.get("type")=="academic collocation":reasons.append("generated collocation; check idiomatic usage")
            if not all((de,my,en,pron)):reasons.append("missing field")
            if any(x.casefold() in {"todo","tbd","unknown","n/a","—","..."} for x in (de,my,en,pron)):reasons.append("possible placeholder")
            if de.casefold()==en.casefold():reasons.append("same German and English; check cognate")
            flags.update(reasons);by_level[level]+=1
            writer.writerow(dict(id=w["id"],level=level,type=w.get("type",""),german=de,myanmar=my,english=en,pronunciation_hint=pron,review_priority="priority" if reasons else "standard",automatic_flags="; ".join(reasons),translation_review="pending",pronunciation_review="pending",cefr_review="pending",reviewer="",review_date="",correction_notes=""))
report={"total_records":len(bank),"queued":sum(by_level.values()),"levels":dict(by_level),"flags":dict(flags),"human_review_status":"pending","note":"Flags are review prompts, not confirmed linguistic errors."}
assert report["total_records"]==report["queued"],"Unmapped vocabulary records"
(out/"summary.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(report,ensure_ascii=False))
