import json,librosa,numpy as np,subprocess
from faster_whisper import WhisperModel
Y={k:librosa.load(f,sr=16000)[0] for k,f in (('voc','st/vocals.wav'),('mix','st/mix.wav'))}
for k in ('drums','bass','other','voc'):
    y=Y['voc'] if k=='voc' else librosa.load(f'st/{k}.wav',sr=16000)[0]
    print(k,[round(float(np.sqrt((y[i*48000:(i+1)*48000]**2).mean()))*1000) for i in range(43)])
m=WhisperModel('large-v3-turbo',device='cpu',compute_type='int8',cpu_threads=4)
res={}
for n,(a,b) in {'A':(0,28.5),'B':(28.5,56),'C':(55.5,85.5),'D':(85.5,116)}.items():
  for k in Y:
    x=Y[k][int(a*16000):int(b*16000)];x=x/max(1e-3,abs(x).max())*.9
    s,_=m.transcribe(x,language='ja',word_timestamps=True,beam_size=5,condition_on_previous_text=False,no_speech_threshold=.95,log_prob_threshold=-2)
    s=[dict(a=g.start+a,b=g.end+a,p=g.avg_logprob,t=g.text) for g in s];res[n+k]=s
    print(n,k,'chars',sum(len(g['t']) for g in s),'conf',[round(g['p'],2) for g in s][:4],'span',[(round(g['a'],1),round(g['b'],1)) for g in s])
json.dump(res,open('whisper_private.json','w'),ensure_ascii=False)
