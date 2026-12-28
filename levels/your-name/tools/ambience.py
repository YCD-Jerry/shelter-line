# Joins real outdoor and train sounds to the end of a chapter's song, for the passage that leads into the next chapter.
# The sounds: Red Library on archive.org, public domain (CC0). SOUNDS names the item and the recording; they are not in the repo.
#   python ambience.py <folder with the .flac files> <folder with chN.mp3> <folder to write to> [chapter ...]
# A layer: (sound, start in the recording, low-pass in Hz or None, [(second of the chapter, dB), ...]). The dB are on top of a
# recording brought to -27 dB RMS, so they compare; between two points the level goes straight. Left and right are taken from
# two places of the same mono recording: it opens out to both sides.
import sys,subprocess,json,os,numpy as np
SR=44100
SOUNDS={'wind':('Nature_Wind','R27-28-Big Cold Winter Wind'),'insects':('Animals_Misc','R24-14-Cricket Chirps Outside'),'night':('Animals_Misc','R01-42-Night Time Crickets'),'birds':('Animals_Birds','R01-24-Birds Chirping Outside'),'train':('Trains','R20-47-Interior of Moving Train')}
OFF=-90
b1=lambda b:124.211+(b-180)*0.672; b2=lambda b:156.9+(b-248.5)*0.626
def ch1():                       # the evening behind the paper door; she shouts and everything holds its breath; night
    s=b1(189.5)
    return b1(206)+0.5,[
      ('wind',4,None,[(122.6,OFF),(b1(181.5),-9),(b1(183.5),-3),(s,-3),(s+0.25,-20),(s+1.6,-20),(s+3,-5),(b1(196),-14),(b1(200),-22),(b1(206),OFF)]),
      ('insects',3,None,[(b1(181),OFF),(b1(183.5),-5),(s,-4),(s+0.12,-45),(s+1.8,-45),(s+3.2,-6),(b1(195),-9),(b1(197),-30),(b1(198),OFF)]),
      ('night',2,2600,[(b1(194.5),OFF),(b1(196.5),-6),(b1(202),-8),(b1(205),-20),(b1(206)+0.4,OFF)])]
def ch2():                       # the fall, the train, her room, out of doors, the rim in the wind
    return b2(291)+0.6,[
      ('wind',22,None,[(b2(245.5),OFF),(b2(247),-14),(b2(249.5),5),(b2(251.2),7),(b2(252.2),-24),(b2(253),OFF)]),
      ('train',1,None,[(b2(251.3),OFF),(b2(252.3),0),(b2(262.5),0),(b2(264),-26),(b2(264.6),OFF)]),
      ('birds',0.5,2600,[(b2(263.6),OFF),(b2(264.8),-3),(b2(269.6),-3),(b2(270.6),OFF)]),
      ('birds',9.5,None,[(b2(269.4),OFF),(b2(270.6),0),(b2(275.5),-4),(b2(278.5),OFF)]),
      ('wind',34,None,[(b2(269.4),OFF),(b2(271),-12),(b2(276),-6),(b2(280),4),(b2(286),4),(b2(289),-8),(b2(291)+0.5,OFF)])]
def ch3():                       # white, nearly silent
    return 234.56,[('wind',8,900,[(224.36,OFF),(226.36,-8),(229.76,-10),(234.36,OFF)])]
def read(f,af=None):
    p=subprocess.run(['ffmpeg','-v','error','-i',f,*(['-af',af] if af else []),'-ac','1' if af else '2','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True); return np.frombuffer(p.stdout,'<f4')
def make(n,rec,songs,out):
    end,layers={1:ch1,2:ch2,3:ch3}[n](); y=read(f'{songs}/ch{n}.mp3').reshape(-1,2); N=int(end*SR); m=np.zeros((N,2),'f4'); k=min(N,len(y)); m[:k]=y[:k]; peak=[]
    for name,at,low,env in layers:
        s=read(f'{rec}/{SOUNDS[name][1]}.flac','highpass=f=70'+(f',lowpass=f={low}' if low else '')); s=s*10**(-27/20)/max(1e-6,np.sqrt(np.mean(s*s)))
        t0,t1=env[0][0],env[-1][0]; a,b=int(t0*SR),min(N,int(t1*SR)); L=b-a; i=int(at*SR); D=int(len(s)*0.37)
        if i+L>len(s): raise SystemExit(f'{name}: {L/SR:.1f} s from {at} s is more than the recording holds')
        r=np.roll(s,-D); X=int(0.5*SR)                       # (where the second take runs past the recording's end the two ends are laid over each other)
        r[len(s)-D-X:len(s)-D]*=np.linspace(1,0,X); r[len(s)-D:len(s)-D+X]*=np.linspace(0,1,X)
        t=np.arange(a,b)/SR; g=10**(np.interp(t,[e[0] for e in env],[max(-60,e[1]) for e in env])/20); g*=np.minimum(1,np.minimum(np.arange(L)/2205,np.arange(L)[::-1]/2205))
        m[a:b,0]+=s[i:i+L]*g; m[a:b,1]+=r[i:i+L]*g; peak.append((name,round(t0,1),round(t1,1)))
    top=float(np.abs(m[k:] if N>k else m).max()); f=f'{out}/ch{n}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-b:a','192k',f],input=np.clip(m,-1,1).tobytes(),check=True)
    j=f'{songs}/ch{n}.json'
    if os.path.exists(j):
        d=json.load(open(j)); B=d['beats_s']; q=np.median(np.diff(B[-40:]))
        while B[-1]+q<end: B.append(round(float(B[-1]+q),4))
        d['song_s']=d.get('song_s',d['length_s']); d['length_s']=round(end,3); json.dump(d,open(f'{out}/ch{n}.json','w'))
    lv=[round(20*np.log10(1e-5+np.sqrt(np.mean(m[int(s*SR):int((s+1)*SR)]**2)))) for s in np.arange(min(e[0][0] for *_,e in layers),end-1,1)]
    print(n,f'{end:.2f} s, loudest after the song {top:.2f}',peak,'dB each second',lv)
if __name__=='__main__':
    rec,songs,out=sys.argv[1:4]
    for n in [int(a) for a in sys.argv[4:]] or [1,2,3]: make(n,rec,songs,out)
