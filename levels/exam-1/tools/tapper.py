# tapper.py OUT.html: the page to tap this song by hand, from tapper.src.html and the chart. Run in levels/exam-1; put song.mp3 beside OUT (never into the repo)
import json, sys
c=json.load(open('starter/level/chart.json'))
names={'room':'老屋','town':'小镇','flight':'铁路','tokyo':'东京','station':'站台','white':'站台','crater':'陨石坑','cave':'洞里','fall':'坠落','rim':'黄昏的坑沿','night':'彗星夜','after':'多年以后'}
S=[[(s['bars'][0]-1)*4,names.get(s['id'],s['id'])] for s in c['sections']]
print(S)
h=open('tools/tapper.src.html').read().replace('/*MAP*/',json.dumps(c['audio']['map'])).replace('/*TAPS*/',json.dumps([t if not isinstance(t,dict) else t['beat'] for t in c['taps']])).replace('/*SEC*/',json.dumps(S,ensure_ascii=False))
open(sys.argv[1],'w').write(h)
