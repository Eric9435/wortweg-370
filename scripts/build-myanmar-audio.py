#!/usr/bin/env python3
"""Build a downloadable Burmese vocabulary pack. eSpeak NG 1.52+ or optional Azure."""
import argparse, concurrent.futures, hashlib, io, json, os, re, subprocess, tempfile, time, unicodedata, urllib.request, wave
from pathlib import Path
from xml.sax.saxutils import escape

def clean(t): return unicodedata.normalize("NFC",str(t or "").strip())
def is_my(t): return bool(re.search(r"[\u1000-\u109f\uaa60-\uaa7f\ua9e0-\ua9ff]",t))
def espeak_clip(text):
    # Some Burmese input sequences abort the synthesizer. Retry smaller
    # complete-word groups, preserving the original manifest lookup key.
    def synth(t):
        proc=subprocess.run(["espeak-ng","-v","my","-s","145","--stdout","--stdin"],input=t.encode("utf-8"),stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=35)
        if proc.returncode or proc.stdout[:4]!=b"RIFF" or len(proc.stdout)<300:
            raise ValueError(f"eSpeak exit {proc.returncode}: {proc.stderr[:180]!r}")
        result=subprocess.run(["lame","--silent","-b","32","-m","m","-","-"],input=proc.stdout,check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=35).stdout
        if len(result)<100 or not (result.startswith(b"ID3") or result[0]==255):raise ValueError("Invalid MP3")
        return result
    try:return synth(text)
    except Exception as exc:
        # Strip unsupported control and non-Burmese characters, normalize separators.
        simplified=re.sub(r"[^\u1000-\u109f\uaa60-\uaa7f\ua9e0-\ua9ff\s]"," ",text)
        simplified=re.sub(r"\s+"," ",simplified).strip()
        if simplified and simplified!=text:
            try:return synth(simplified)
            except Exception:pass
        parts=(simplified or text).split()
        if len(parts)>1:
            try:return b"".join(synth(p) for p in parts)
            except Exception:pass
        raise ValueError(f"Unable to synthesize Burmese text {text!r}: {exc}") from exc

def safe_clip(text,provider):
    try:return build_clip(text,provider),None
    except Exception as exc:
        if provider=="azure":raise
        return None,str(exc)

def build_clip(text,provider):
    if provider=="azure":
        key=os.environ["AZURE_SPEECH_KEY"];region=os.environ["AZURE_SPEECH_REGION"]
        body=('<speak version="1.0" xml:lang="my-MM"><voice name="my-MM-NilarNeural">'+escape(text)+'</voice></speak>').encode()
        req=urllib.request.Request("https://"+region+".tts.speech.microsoft.com/cognitiveservices/v1",data=body,headers={"Ocp-Apim-Subscription-Key":key,"Content-Type":"application/ssml+xml","X-Microsoft-OutputFormat":"audio-24khz-48kbitrate-mono-mp3","User-Agent":"WortWeg"})
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req,timeout=40) as r: result=r.read()
                break
            except Exception:
                if attempt==3: raise
                time.sleep(2**attempt)
    else:
        result=espeak_clip(text)
    if len(result)<100 or not (result.startswith(b"ID3") or result[0]==255): raise ValueError("Invalid MP3")
    return result

def main():
    p=argparse.ArgumentParser();p.add_argument("--out",required=True);p.add_argument("--provider",choices=["espeak","azure"],default="espeak");a=p.parse_args()
    if a.provider=="espeak":
        voices=subprocess.check_output(["espeak-ng","--voices=my"],text=True)
        if not re.search(r"\bmy\b",voices): raise RuntimeError("Burmese eSpeak voice unavailable")
        print(voices)
    elif not all(os.getenv(k) for k in ("AZURE_SPEECH_KEY","AZURE_SPEECH_REGION")): raise RuntimeError("Azure Speech credentials are not configured")
    html=Path("index.html").read_text(encoding="utf-8")
    data=json.loads(re.search(r'<script type="application/json" id="data">(.*?)</script>',html,re.S).group(1))
    bylevel={};seen=set();ordered=[]
    for w in data["bank"]:
        t=clean(w.get("mm") or w.get("my"))
        if not is_my(t):continue
        bylevel.setdefault(w.get("level","ALL"),set()).add(t)
        if t not in seen:seen.add(t);ordered.append(t)
    if not ordered:raise RuntimeError("No Myanmar translations found")
    out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
    entries={};shards={};failures={}
    # Independently decodable MP3 clips concatenated as byte packs, no per-word requests.
    with concurrent.futures.ThreadPoolExecutor(max_workers=4 if a.provider=="espeak" else 2) as pool:
        for i in range(0,len(ordered),80):
            batch=ordered[i:i+80];results=list(pool.map(lambda t:safe_clip(t,a.provider),batch))
            texts=[];clips=[]
            for text,(clip,error) in zip(batch,results):
                if clip is None:
                    failures[text]=error;print("WARNING:",error,flush=True)
                else:texts.append(text);clips.append(clip)
            if clips:
                blob=b"".join(clips);name="pack-"+hashlib.sha256(blob).hexdigest()[:20]+".bin"
                (out/name).write_bytes(blob);shards[name]=len(blob);offset=0
                for t,clip in zip(texts,clips):entries[t]=[name,offset,len(clip)];offset+=len(clip)
            print(f"{i+len(batch)}/{len(ordered)} processed; {len(entries)} playable; {len(failures)} failed",flush=True)
    manifest={"version":1,"provider":"Azure Nilar Neural" if a.provider=="azure" else "eSpeak NG Burmese","entries":entries,"shards":shards,"levels":{k:len(v) for k,v in bylevel.items()},"wordRecords":len(data["bank"]),"uniqueTranslations":len(entries)}
    if len(entries)<len(ordered)*0.95:raise RuntimeError("Less than 95% of the pack was synthesized; refusing to publish")
    manifest["requestedTranslations"]=len(ordered)
    manifest["failedTranslations"]=len(failures)
    manifest["levelCoverage"]={k:{"playable":sum(t in entries for t in v),"total":len(v)} for k,v in bylevel.items()}
    (out/"failures-v1.json").write_text(json.dumps(failures,ensure_ascii=False),encoding="utf-8")
    (out/"manifest-v1.json").write_text(json.dumps(manifest,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
    (out/"README.md").write_text("# WortWeg Myanmar audio pack\nGenerated from the public WortWeg Word Bank. Provider: "+manifest["provider"]+".\n")
    print("Complete:",len(entries),"unique Burmese translations;",sum(shards.values()),"bytes")
if __name__=="__main__":main()
