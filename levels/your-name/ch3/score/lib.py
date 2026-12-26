import json,numpy as np,pretty_midi
C=json.load(open('/mnt/project-files/your-name/songs/ch3.json'));V0=407.0
BE=np.array(C['beats_s']);PB=np.minimum(np.cumsum([0]+[p['beats'] for p in C['pieces']]),len(BE))
def beat_video():   # video second of every cut beat
    o=[]
    for i,p in enumerate(C['pieces']):
        for b in BE[PB[i]:PB[i+1]]: o.append(p['from']+b-p['at']-.012)
    return np.array(o)
BV=beat_video()
SC={'5291159':1.0,'3389166':.75,'3224229':.75,'4312036':.75,'5155783':1.5}  # quarters per beat
def score(f,drums=False):
    p=pretty_midi.PrettyMIDI(f'scores/os_{f}.mid');k=SC[f];return sorted((p.time_to_tick(n.start)/p.resolution/k,p.time_to_tick(n.end)/p.resolution/k,n.pitch,i.program,i.is_drum,i.name) for i in p.instruments if drums or not i.is_drum for n in i.notes)
