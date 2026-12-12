#!/usr/bin/env python3
"""Generate independently decodable neural Burmese speech assets from Nara Mini v1.
Upstream model and frontend: YeeNyunn/nara-mini-v1, Apache-2.0.
Run with the upstream requirements installed. Do not mix eSpeak into this pack.
"""
import argparse, hashlib, io, json, os, re, subprocess, sys, unicodedata, wave
from pathlib import Path
import numpy as np

def load_words():
    data=json.loads(re.search(r'<script type="application/json" id="data">(.*?)</script>',Path("index.html").read_text(encoding="utf-8"),re.S).group(1))
    bylevel={};seen=set();ordered=[]
    for w in data["bank"]:
        text=unicodedata.normalize("NFC",str(w.get("mm") or w.get("my") or "").strip())
        if not re.search(r"[\u1000-\u109f\uaa60-\uaa7f\ua9e0-\ua9ff]",text):continue
        lv=w.get("level","ALL")
        bylevel.setdefault(lv,[])
        if text not in bylevel[lv]:bylevel[lv].append(text)
        if text not in seen:seen.add(text);ordered.append(text)
    return data,ordered,bylevel

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--model",required=True);p.add_argument("--out",required=True)
    p.add_argument("--missing-from");p.add_argument("--sample",action="store_true");p.add_argument("--part",type=int,default=0);p.add_argument("--parts",type=int,default=1)
    args=p.parse_args()
    root=Path(args.model).resolve();sys.path.insert(0,str(root))
    import synthesize as nara
    # The upstream function constructs ONNX sessions on each call.
    # Cache sessions per model path without changing phonemization or inference.
    original=nara.ort.InferenceSession;sessions={}
    def cached_session(path,*pos,**kw):
        if path not in sessions:sessions[path]=original(path,*pos,**kw)
        return sessions[path]
    nara.ort.InferenceSession=cached_session
    data,ordered,bylevel=load_words()
    selected=list(dict.fromkeys(t for level in bylevel.values() for t in level[:20])) if args.sample else ordered[args.part::args.parts]
    if args.missing_from:
        already=set()
        for f in Path(args.missing_from).glob("*/manifest-v1.json"):
            manifest=json.loads(f.read_text())
            if manifest.get("version")!=1 or manifest.get("provider")!="Nara Mini v1 / Shoon (Neural)":continue
            groups={}
            for text,value in manifest.get("entries",{}).items():
                if isinstance(value,list) and len(value)==3:
                    name,offset,length=value
                    if isinstance(name,str) and re.fullmatch(r"pack-[0-9a-f]{20}\.bin",name) and isinstance(offset,int) and isinstance(length,int):
                        groups.setdefault(name,[]).append((text,offset,length))
            for name,group in groups.items():
                try:blob=(f.parent/name).read_bytes()
                except OSError:continue
                if len(blob)!=manifest.get("shards",{}).get(name) or name!="pack-"+hashlib.sha256(blob).hexdigest()[:20]+".bin":continue
                for text,offset,length in group:
                    if offset<0 or length<100 or offset+length>len(blob):continue
                    clip=blob[offset:offset+length]
                    if clip.startswith(b"ID3") or clip[0]==255 and clip[1]&224==224:
                        already.add(text)
        selected=[t for t in selected if t not in already]
        # Prioritize the B1 review vocabulary, then generate every remaining key.
        priority=set(bylevel.get("B1",[]))
        selected.sort(key=lambda t: t not in priority)
        print("Reusing existing audio; remaining",len(selected),"B1 missing",sum(t in priority for t in selected),"of",len(ordered),"current unique translations",flush=True)
    out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
    entries={};shards={};failures={}
    def encode(text):
        # Explicit loanword variants for the upstream frontend; retain original lookup keys.
        variants={"အက်ပလီကေးရှင်း":["အက်ပလီကေးရှင်း","application"],"ကွန်ပျူတာ မောက်စ်":["ကွန်ပျူတာ မောက်စ်","ကွန်ပျူတာ mouse"],"ဝက်ဘ်ဆိုက်":["ဝက်ဘ်ဆိုက်","website"],"အက်ပ်":["အက်ပ်","app"],"မောက်စ်":["မောက်စ်","mouse"],"ဝဘ်ဆိုဒ်":["ဝဘ်ဆိုဒ်","website"]}
        err=None
        for candidate in variants.get(text,[text]):
            try:
                samples=np.asarray(nara.synthesize(root/"onnx"/"shoon",candidate,threads=2),dtype=np.float32).reshape(-1)
                if samples.size<2400 or not np.isfinite(samples).all() or np.max(np.abs(samples))<0.0001:raise ValueError("Invalid or silent audio")
                if candidate!=text: print("Loanword pronunciation variant",repr(text),repr(candidate),flush=True)
                break
            except Exception as exc:err=exc
        else:raise err
        if samples.size<2400 or not np.isfinite(samples).all() or np.max(np.abs(samples))<0.0001:raise ValueError("Invalid or silent audio")
        pcm=io.BytesIO()
        with wave.open(pcm,"wb") as w:
            w.setparams((1,2,24000,0,"NONE","not compressed"))
            w.writeframes((np.clip(samples,-1,1)*32767).astype("<i2").tobytes())
        result=subprocess.run(["lame","--silent","-b","48","-m","m","-","-"],input=pcm.getvalue(),check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=40).stdout
        if len(result)<100 or not (result.startswith(b"ID3") or result[0]==255):raise ValueError("Invalid MP3")
        return result
    for i in range(0,len(selected),50):
        texts=[];clips=[]
        for t in selected[i:i+50]:
            try:clip=encode(t)
            except Exception as e:
                failures[t]=str(e);print("WARNING:",repr(t),str(e),flush=True);continue
            texts.append(t);clips.append(clip)
        if clips:
            blob=b"".join(clips);name="pack-"+hashlib.sha256(blob).hexdigest()[:20]+".bin"
            (out/name).write_bytes(blob);shards[name]=len(blob);offset=0
            for t,clip in zip(texts,clips):entries[t]=[name,offset,len(clip)];offset+=len(clip)
        print(f"{min(i+50,len(selected))}/{len(selected)} processed; {len(entries)} playable; {len(failures)} failed",flush=True)
    if selected and not entries:raise RuntimeError("No neural clips generated")
    manifest={"version":1,"provider":"Nara Mini v1 / Shoon (Neural)","entries":entries,"shards":shards,"wordRecords":len(data["bank"]),"uniqueTranslations":len(entries),"requestedTranslations":len(ordered),"failedTranslations":len(failures),"sample":args.sample,"levelCoverage":{k:{"playable":sum(t in entries for t in v),"total":len(v)} for k,v in bylevel.items()}}
    (out/"manifest-v1.json").write_text(json.dumps(manifest,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    (out/"failures-v1.json").write_text(json.dumps(failures,ensure_ascii=False),encoding="utf-8")
    for f in ["LICENSE","NOTICE"]:
        (out/("NARA-"+f+".txt")).write_bytes((root/f).read_bytes())
    (out/"README.md").write_text("# WortWeg Neural Myanmar Audio\nNara Mini v1 by Nara contributors, a Kokoro-based Burmese and English speech model. https://naraaudio.app — https://huggingface.co/YeeNyunn/nara-mini-v1\nApache 2.0; see accompanying NARA-LICENSE.txt and NARA-NOTICE.txt.\nGenerated audio; pronunciation has not been manually verified for every word.\n")
if __name__=="__main__":main()
