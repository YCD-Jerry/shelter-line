from lib import *
import sys
off={0:[(0,72,56)],1:[(0,42,56),(42,120,249)],2:[(0,88,475)],3:[(0,111,575)]}
SEG={0:'A',1:'B',2:'C',3:'C'};N=score('3224229')
nn=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];nm=lambda p:nn[p%12]+str(p//12-1)
def at(p,t): B=BV[PB[p]:PB[p+1]];return np.interp(t,B,np.arange(len(B)),left=-9,right=999)
if __name__=='__main__':
  for p in map(int,sys.argv[1].split(',')):
    V=[(at(p,a+V0),at(p,b+V0),q,v) for a,b,q,v in json.load(open(f'n_{SEG[p]}_vocals.json'))]
    for a,b,o in off[p]:
      for bar in range(a,b,4):
        s={}
        for x,e,q,*_ in N:
            y=x-o
            if bar-.02<=y<bar+4-.02:s.setdefault(round(y-bar,2),[]).append(q)
        print(p,bar,'SCORE',' '.join(f'{k:g}:'+'+'.join(nm(q) for q in sorted(v,reverse=True)[:3]) for k,v in sorted(s.items())))
        print('      VOICE',' '.join(f'{x-bar:.2f}:{nm(q)}~{e-x:.1f}' for x,e,q,v in V if bar-.1<=x<bar+3.9))
