import json,librosa,sys
from faster_whisper import WhisperModel
Y={k:librosa.load(f'st/{n}.wav',sr=16000)[0] for k,n in (('voc','vocals'),('mix','mix'))}
P=[(88.6,93.4),(92.9,99.1),(98.4,104.5),(104.2,109.2),(109.9,114.9),(115.2,118),(88.6,99.1),(98.4,109.2)]
res={}
name=sys.argv[1]
m=WhisperModel(name,device='cpu',compute_type='int8',cpu_threads=4)
for a,b in P:
  for k in Y:
    x=Y[k][int(a*16000):int(b*16000)];x=x/abs(x).max()*.9
    s,_=m.transcribe(x,language='ja',beam_size=5,condition_on_previous_text=False,no_speech_threshold=.95,log_prob_threshold=-2)
    s=[dict(a=a,b=b,p=g.avg_logprob,t=g.text) for g in s];res[f'{a}|{b}|{k}|{name}']=s
    print(a,b,k,sum(len(g['t']) for g in s),[round(g['p'],2) for g in s],flush=True)
json.dump(res,open(f'whD_{name}.json','w'),ensure_ascii=False)
