"""What Jerry's own cuts in this song have in common, applied to the places not touched yet (Jerry, 2026-12-24).

usage: python 16_follow_jerrys_cuts.py drafts.js out_taps.json    (edits drafts.js in place, keeps every id)

The five sung taps Jerry cut (37.639, 40.431, 83.606, 89.672, 103.989 s): the voice hardly starts anew there
(attack in the lowest third of all sung taps), and the tap is the last of its line (3 of 5) or an off sixteenth
inside a stretch of eighths (2 of 5). A place is changed only where both hold AND it has a twin among the cuts
or no syllable of its own. The tap stays on the page as a hollow mark. In the interludes Jerry filled the one
hole in a steady half-beat pulse (85.127), so holes there are reported.
"""
import json,sys
F,out=sys.argv[1:3]
CUT={107.875:'last of its line, no syllable of its own (like 40.431, 103.989)',
     95.065:'same place in the melody as 89.672, attack in the lowest 9 %, no clear syllable',
     78.216:'same line ending as 83.606, attack in the lowest 2 %'}
s=open(F,encoding='utf8').read();i=s.index('const CHART=')+12;C,n=json.JSONDecoder().raw_decode(s[i:])
for t in CUT: assert t in C['t'],t
C['drop']=sorted(set(C['drop'])|{C['t'].index(t) for t in CUT})
open(F,'w',encoding='utf8').write(s[:i]+json.dumps(C,ensure_ascii=False,separators=(',',':'))+s[i+n:])
on=[(t,k) for j,(t,k) in enumerate(zip(C['t'],C['k'])) if j not in C['drop']]
json.dump({'song':'ch1.mp3','source':'chart-d + rule from Jerry\'s cuts','taps':[{'t':t,'kind':['voice','instrument','drum'][k]} for t,k in on]},open(out,'w'),indent=0)
print('on',len(on),'hollow',len(C['drop']))
print('holes in the pulse',[(a[0],b[0]) for a,b in zip(on,on[1:]) if a[1]==b[1]!=0 and a[0]>51 and b[0]-a[0]>.36])
