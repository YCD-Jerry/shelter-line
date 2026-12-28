# The voice, drums, bass and the rest of the three stretches the chapter uses (s3.wav: the song from second 407 of the video)
import torch,soundfile as sf
from demucs.pretrained import get_model
from demucs.apply import apply_model
m=get_model('htdemucs');m.eval();y,sr=sf.read('s3.wav',dtype='float32')
for tag,a,b in (('A',26,66),('B',118,175),('C',420,530)):
    x=torch.tensor(y[a*sr:b*sr].T.copy());mu,sd=x.mean(),x.std();o=apply_model(m,((x-mu)/sd)[None],shifts=0,overlap=.2)[0]*sd
    for k,s in zip(m.sources,o): sf.write(f'st/{tag}_{k}.wav',s.numpy().T,sr,subtype='PCM_16')
