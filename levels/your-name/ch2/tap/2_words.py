# Sung words, heard in short windows (voice alone, and the whole mix). PRIVATE output: it holds lyrics, delete it after step 3.
import json,librosa,numpy as np
from faster_whisper import WhisperModel
b=np.load('g2.npz')['beats'];T=lambda q:float(np.interp(q,np.arange(len(b)),b))
v=librosa.load('st/vocals.wav',sr=16000)[0];np.save('v16.npy',v);mx=librosa.load('s2.wav',sr=16000)[0]
m=WhisperModel('large-v3-turbo',device='cpu',compute_type='int8',cpu_threads=4)
W=[(60,96),(94,128),(124,156),(140,172),(156,188),(172,204),(188,220),(204,236),(220,252),(244,276),(262,296),(558,577),(734,768),(750,784),(766,800),(782,816),(798,832)]
R={}
for a,z in W:
  for k,y in(('v',v),('m',mx)):
    x=y[int(T(a)*16000):int(T(z)*16000)];x=x/max(1e-3,abs(x).max())*.9
    s,_=m.transcribe(x,language='ja',beam_size=5,condition_on_previous_text=False,no_speech_threshold=.95,log_prob_threshold=-2)
    s=list(s);R[f'{a}|{z}|{k}']=[dict(a=g.start+T(a),b=g.end+T(a),p=g.avg_logprob,t=g.text) for g in s];print(a,z,k,sum(len(g.text) for g in s),[round(g.avg_logprob,2) for g in s],flush=True)
json.dump(R,open('words_private.json','w'),ensure_ascii=False)
