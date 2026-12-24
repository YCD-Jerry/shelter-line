import sys,pathlib,json,logging,basic_pitch
logging.disable(50)
from basic_pitch.inference import predict
M=pathlib.Path(basic_pitch.__file__).parent/'saved_models/icassp_2022/nmp.onnx'
k,s=sys.argv[1:3];off={'A':26,'B':118,'C':420}[k];a={'vocals':(.45,.3,90,100,900),'other':(.5,.3,80,70,2100),'bass':(.45,.3,100,30,400)}[s]
_,_,ev=predict(f'st/{k}_{s}.wav',M,onset_threshold=a[0],frame_threshold=a[1],minimum_note_length=a[2],minimum_frequency=a[3],maximum_frequency=a[4],melodia_trick=True)
json.dump(sorted([round(float(x)+off,3),round(float(e)+off,3),int(p),round(float(v),3)] for x,e,p,v,_ in ev),open(f'n_{k}_{s}.json','w'));print(k,s,len(ev))
