# from "everything that is sung or played" to the taps: only what carries the song
import json,numpy as np
from ev import T,hit,lev
E=json.load(open('voc.json'));OFF=lambda q:0 if q<722 else 2       # the bar line moves by two beats before the last chorus
N='C C# D D# E F F# G G# A A# B'.split()
L=[[]]
for e in E:
    if L[-1] and (e['q']-L[-1][-1]['q']>=1.5 ):L.append([])
    L[-1].append(e)
CH=[(191,296),(738,818)]
def imp(l,j):
    e=l[j];q=e['q'];w=0;why=[];ch=any(a<=q<z for a,z in CH)
    nx=l[j+1]['q']-q if j+1<len(l) else 2;
    if j==0:w+=1.1;why.append('句首')
    if nx>=1:w+=.45+.25*(nx>=1.5);why.append('长音')
    if 0<j and q-l[j-1]['q']>=1:w+=.35;why.append('空一拍后再起')
    if j+1==len(l) and j:w+=.35;why.append('句尾')
    p=[x['p'] for x in l]
    if 0<j and p[j]-p[j-1]>=2.5:w+=.35;why.append('往上跳')
    if len(l)>3 and p[j]>=max(p)-.6 and (j==0 or p[j-1]<p[j]-.6):w+=.4;why.append('最高音')
    m=np.median([x['l'] for x in l]);
    if e['l']>1.12*m or e['fx']>1:w+=.4;why.append('重音')
    b=q-OFF(q)
    if q%1==0:w+=.12 if ch else .35+(.3 if b%4==0 else .15 if b%2==0 else 0)
    if not e['w']:w-=.35
    return w,why
def choose(l,th):
    n=len(l);I=[imp(l,j) for j in range(n)];best=[None]*n   # state: last taken j, whether it closed a half-beat pair
    st={(-1,0):(0,[])}
    for j in range(n):
        ns=dict(st)
        for (a,r),(v,p) in st.items():
            g=l[j]['q']-l[a]['q'] if a>=0 else 9
            if g<.5:continue
            if g<=.5:
                if r:continue
                c=.95;k=1
            else:c=.1 if g<=1 else 0;k=0
            x=v+I[j][0]-th-c
            if (j,k) not in ns or x>ns[(j,k)][0]:ns[(j,k)]=(x,p+[j])
        st=ns
    p=max(st.values(),key=lambda z:z[0])[1] or [0];return [(j,I[j][1]) for j in p]
def main():
    out=[]
    for i,l in enumerate(L):
        c=any(a<=l[0]['q']<z for a,z in CH);th=(-.12 if l[0]["q"]>=738 else .1) if c else .5
        if 560<=l[0]['q']<576:th=.3
        for j,y in choose(l,th):
            e=l[j];out.append(dict(q=e['q'],k='字' if e['w'] else '音',line=i+1,no=j+1,note=e['n'],votes=e['votes'],why=y))
    out.sort(key=lambda x:x['q']);r=[]
    for x in out:      # two lines that touch: the first word of the new line stays
        if r and x['q']-r[-1]['q']<.5:r.pop()
        r.append(x)
    return r
if __name__=='__main__':
    o=main();json.dump(o,open('pick.json','w'),ensure_ascii=False)
    q=[x['q'] for x in o];print(len(o),'of',len(E))
    for l in range(len(L)):print(l+1,' '.join(('[%g]'%e['q'] if e['q'] in q else '%g'%e['q']) for e in L[l]))
    g=np.diff(q);print('half-beat pairs',int((g<=.5).sum()))
