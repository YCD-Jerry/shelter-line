from dr import *
R=json.load(open('dp.json'));VN={k:json.load(open(f'n_{k}_vocals.json')) for k in 'ABC'}
def onset(r):
    t=bt(r['p'],r['g']);return min(((abs(n[0]-t),n[2]) for n in VN[KS[r['p']]]),default=(9,0))
def base():
    out=[]
    for r in R:
        r=dict(r)
        if r['line']==30 and r['r']=='i' and r['i']==5: r['g']=83.333;r['held']=False;r['m']=[70];r['hit']=True
        if r['line']==23 and r['i']==6: r.update(g=47.667,d=0,hit=True,pit=61,held=False)
        if r['line']==30 and r['i']>=7: r['drop']='held'
        v=r['r'] in list('aiueon') and r['i']>0;o=onset(r)[0]
        if (r['line'],r['i']) in((30,5),(23,6)): v=False
        if v and r['held'] and not(r['hit'] and o<.07): r['drop']='held'
        elif v and not r['held'] and not(r['hit'] or (o<.07 and r['c']>.3)): r['drop']='glide'
        out.append(r)
    return out
if __name__=='__main__':
    B=base();from collections import Counter
    print(Counter(r.get('drop','keep') for r in B));print('dropped',[(r['line'],r['r'],r['g'],r['drop']) for r in B if 'drop' in r])
    k=[r for r in B if 'drop' not in r];t=[bt(r['p'],r['g']) for r in k]
    for p in range(4):
        q=[r for r in k if r['p']==p];g=[r['g'] for r in q];run=1;rs=[]
        for a,b in zip(g,g[1:]+[999]):
            if b-a<.4:run+=1
            else:
                if run>3:rs.append((run,round(a,1)))
                run=1
        print(p,len(q),'per s',round(len(q)/(len(BV[PB[p]:PB[p+1]])*.484),2),'runs>3',rs)
    print('no score note, no voice onset:',[(r['line'],r['r'],r['g'],round(onset(r)[0]*1000)) for r in k if not r['m'] and onset(r)[0]>.08])
    print('rubato',[(r['line'],r['r'],r['g'],r['d']) for r in k if abs(r['d'])>75])
