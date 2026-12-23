import sys,pathlib,numpy as np,basic_pitch,logging
logging.disable(50)
from basic_pitch.inference import predict
M=pathlib.Path(basic_pitch.__file__).parent/'saved_models/icassp_2022/nmp.onnx'
import json
k=sys.argv[1];a={'vocals':(.45,.3,90,160,1100),'other':(.5,.3,80,70,2100),'bass':(.45,.3,100,30,400)}[k]
_,_,ev=predict(f'st/{k}.wav',M,onset_threshold=a[0],frame_threshold=a[1],minimum_note_length=a[2],minimum_frequency=a[3],maximum_frequency=a[4],melodia_trick=True)
ev=sorted([round(float(s),3),round(float(e),3),int(p),round(float(v),3)] for s,e,p,v,_ in ev);json.dump(ev,open(f'n_{k}.json','w'));print(k,len(ev),ev[:6])
