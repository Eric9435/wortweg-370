#!/usr/bin/env python3
"""Build a Standard German neural speech pack using Piper Thorsten CC0."""
import argparse,hashlib,io,json,re,subprocess,unicodedata,wave
from pathlib import Path
from piper import PiperVoice
from huggingface_hub import hf_hub_download
def reuse_published(out, expected):
 """Reuse only content-addressed, valid clips from the published German pack."""
 entries={};shards={}
 ref="refs/heads/german-neural-audio"
 remote=subprocess.run(["git","ls-remote","--heads","origin",ref],check=True,stdout=subprocess.PIPE).stdout
 if not remote.strip():return entries,shards
 subprocess.run(["git","fetch","--depth=1","origin",ref],check=True)
 head=subprocess.check_output(["git","rev-parse","FETCH_HEAD"],text=True).strip()
 old=json.loads(subprocess.check_output(["git","show",head+":manifest-v1.json"]))
 if old.get("version")!=1 or old.get("sample") or old.get("provider")!="Piper Thorsten CC0 German Neural":return entries,shards
 groups={}
 for t,v in old.get("entries",{}).items():
  if t in expected and isinstance(v,list) and len(v)==4:
   name,o,n,ipa=v
   if isinstance(name,str) and re.fullmatch(r"pack-[0-9a-f]{20}\.bin",name) and isinstance(o,int) and isinstance(n,int) and isinstance(ipa,str) and ipa.strip():
    groups.setdefault(name,[]).append((t,v))
 for name,group in groups.items():
  try:blob=subprocess.check_output(["git","show",head+":"+name])
  except subprocess.CalledProcessError:continue
  if len(blob)!=old.get("shards",{}).get(name) or name!="pack-"+hashlib.sha256(blob).hexdigest()[:20]+".bin":continue
  valid=[]
  for t,v in group:
   _,o,n,_=v
   if o<0 or n<100 or o+n>len(blob):continue
   clip=blob[o:o+n]
   if not (clip.startswith(b"ID3") or clip[0]==255 and clip[1]&224==224):continue
   valid.append((t,v))
  if valid:
   (out/name).write_bytes(blob);shards[name]=len(blob);entries.update(valid)
 return entries,shards

def main():
 p=argparse.ArgumentParser();p.add_argument("--out",required=True);p.add_argument("--sample",action="store_true");a=p.parse_args()
 repo="Thorsten-Voice/Piper-Thorsten-CC0"
 model="onnx/de_DE-thorsten_cc0-medium.onnx"
 path=hf_hub_download(repo,model);config=hf_hub_download(repo,model+".json")
 voice=PiperVoice.load(path,config_path=config)
 data=json.loads(re.search(r'<script type="application/json" id="data">(.*?)</script>',Path("index.html").read_text(encoding="utf-8"),re.S).group(1))
 words={};levels={}
 for w in data["bank"]:
  t=unicodedata.normalize("NFC",str(w.get("de") or "").strip())
  if not t:continue
  words.setdefault(t,None);levels.setdefault(w["level"],{}).setdefault(t,None)
 all_words=list(words)
 selected=list(dict.fromkeys(t for lv in levels.values() for t in list(lv)[:20])) if a.sample else all_words
 out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
 expected=set(selected)
 entries,shards=({}, {}) if a.sample else reuse_published(out,expected)
 failures={}
 selected=[t for t in selected if t not in entries]
 print(f"Reused {len(entries)} validated German clips; generating {len(selected)} missing clips",flush=True)
 for i in range(0,len(selected),80):
  clips=[];texts=[]
  for t in selected[i:i+80]:
   try:
    buf=io.BytesIO()
    with wave.open(buf,"wb") as wav:voice.synthesize_wav(t,wav)
    with wave.open(io.BytesIO(buf.getvalue()),"rb") as wav:
     if wav.getnframes()<1000:raise ValueError("Empty audio")
    mp3=subprocess.run(["lame","--silent","-b","48","-m","m","-","-"],input=buf.getvalue(),check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=30).stdout
    if len(mp3)<100 or not(mp3.startswith(b"ID3") or mp3[0]==255):raise ValueError("Invalid MP3")
    ipa=subprocess.run(["espeak-ng","-q","--ipa=1","-v","de","--stdin"],input=t.encode(),stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=10).stdout.decode("utf-8").strip().replace("\n"," ")
    if not ipa:raise ValueError("Empty IPA")
    texts.append((t,ipa));clips.append(mp3)
   except Exception as e:failures[t]=str(e);print("WARNING",repr(t),str(e),flush=True)
  if clips:
   blob=b"".join(clips);name="pack-"+hashlib.sha256(blob).hexdigest()[:20]+".bin";(out/name).write_bytes(blob);shards[name]=len(blob);offset=0
   for (t,ipa),clip in zip(texts,clips):entries[t]=[name,offset,len(clip),ipa];offset+=len(clip)
  print(f"{min(i+80,len(selected))}/{len(selected)} processed; {len(entries)} playable; {len(failures)} failed",flush=True)
 if set(entries)!=expected:raise RuntimeError(f"Incomplete German pack: {len(entries)}/{len(expected)}")
 m={"version":1,"provider":"Piper Thorsten CC0 German Neural","entries":entries,"shards":shards,"sample":a.sample,"requestedTranslations":len(all_words),"uniqueTranslations":len(entries),"failedTranslations":len(failures),"levelCoverage":{k:{"playable":sum(t in entries for t in v),"total":len(v)} for k,v in levels.items()}}
 (out/"manifest-v1.json").write_text(json.dumps(m,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
 (out/"failures-v1.json").write_text(json.dumps(failures,ensure_ascii=False),encoding="utf-8")
 (out/"README.md").write_text("# WortWeg German neural audio\nVoice: Thorsten CC0 (https://huggingface.co/Thorsten-Voice/Piper-Thorsten-CC0). IPA is automatically generated by eSpeak NG, not manually verified.\n")
if __name__=="__main__":main()
