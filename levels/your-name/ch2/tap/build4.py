# The fourth chart: the song whole (Jerry, 2026-12-25). Jerry's 414 taps stay as they are; what the shorter cut had left out is tapped by the
# pattern of Jerry's own edits: every sung syllable, every beat of the guitar's riff, nothing on a held tail.
#   python build4.py ch2.json taps.json rows_d.json syl.json     (ch2.json: the whole song, cut.py; taps.json: the 414)  -> rows_e.json, taps_e.json
# The second verse and refrain are the first ones 264 half beats later, the last refrain 522 later: Jerry's taps there were laid over the new
# words, and where the two differ the ear of step 3 (when does a syllable begin) and the scores decided. That is the list below.
import json, sys
import carry
from build_time import T
from ev import mel, lev, hit, W
cut, old, rows = (json.load(open(f)) for f in sys.argv[1:4]); NM = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split()
SUNG = [('第二段主歌', """328 329.5 330 333.5 334 335 335.5 336.25 | 342 343 344 344.5 345 345.5 346 346.5 347 347.5 348 348.5 349 349.5 350 350.5 351 352
 | 360 361.5 362 365 365.5 366 367 367.5 368 | 374 375 376 376.5 377 377.5 378 378.5 379 379.5 380 380.5 381 381.5 382 383 383.5
 | 390 391 392 392.5 393 393.5 394 394.5 395 395.5 396 396.5 397 397.5 398 398.5 399 399.5
 | 408 408.5 409 409.5 410 410.5 411 411.5 412 412.5 413 413.5 414 414.5 415 415.5 416 419 419.5
 | 424 424.5 425 425.5 426 426.5 427 427.5 428 428.5 429 429.5 430 430.5 431 431.5 432 435 435.5"""),
 ('第二段副歌', """440 441 441.5 442.5 443 445 446 447.5 448 449 449.5 450.5 451.5 452 | 455.5 456 457 457.5 458.5 459 461 462 464 467.5 468 471.5 472 475.5 476
 | 478.5 479 479.5 480 481 482 483 483.5 484 484.5 485.5 486.5 487 487.5 488 488.5 489.5 490 490.5 491 491.5
 | 493.5 494 494.5 495 495.5 496.5 497 497.5 498 498.5 499 499.5 500.5 501 501.5 502 502.5 503 504 505 505.5 506.5 507.5
 | 510.5 511 511.5 512 513 514 515 515.5 516.5 517.5 518.5 519 519.5 520 520.5 521 521.5 522.5 523 523.5
 | 525.5 526.5 527 527.5 528.5 529 529.5 530 530.5 531 531.5 532.5 533 533.5 534 534.5 535 535.75 536.5 537
 | 541 541.5 542 543 543.5 544.5 545 545.5 546 546.5 547 547.5 548.5 549 549.5 550 550.5 551 551.5 552.5 553.25"""),
 ('最后一段副歌', """738 739 740 741 741.5 742 742.5 743.5 744.5 745 745.5 746 746.5 747.5 748 748.5 749 749.5
 | 751.5 752 752.5 753 753.5 754.5 755 755.5 756 756.5 757 757.5 758.5 759 759.5 760 760.5 761 762 763 763.5 764.5 765.5
 | 768.5 769 769.5 770 771 772 773 773.5 774.5 775.5 776.5 777 777.5 778 779 779.5 780.5 781.5
 | 783.5 784.5 785 785.5 786.5 787 787.5 788 788.5 789 789.5 790.5 791 791.5 792 792.5 793 793.5 794.5 795
 | 799.5 800 800.5 801 801.5 802.5 803 803.5 804 804.5 805 805.5 806.5 807 807.5 808 808.5 809 809.5 810.5 811.25""")]
RIFF = [('前奏连复段', range(1, 28)), ('第二段主歌前的连复段', [*range(296, 322), 321.5, 322, 323, 324]), ('尾奏连复段', range(826, 842))]
STAB = [28, 28 + 2 / 3, 28 + 4 / 3, 30, 30 + 2 / 3, 30 + 4 / 3]
heard = [t for o in json.load(open(sys.argv[4])) for t, c, *_ in o['r'] if c > .2]
def votes(q): p, v, m, P = mel(round(q * 4) / 4); return p, v, m, P
def drums(q): return [a for a, i, t in (('底鼓', 0, .5), ('军鼓', 1, .6), ('镲', 2, .7)) if hit('drums', q, i) >= t]
def with_(q): d = drums(q); return f"，同时有{'、'.join(d)}" if d else ''
E = []; weak = []
for name, s in SUNG:
    for i, line in enumerate(s.split('|')):
        for j, q in enumerate(map(float, line.split())):
            p, v, m, P = votes(q); t = 126.9 + T(q); near = min(abs(x - (t - 126.9)) for x in heard); word = near < .075
            n = v[0] if v else round(p) % 12 if p else max(m, key=m.get) if m else None; k = v[1] if v else m.get(n, 0) if m else 0
            if not word and k < 3 or lev('vocals', q) < .3: weak.append((q, name, i + 1, j + 1, 'word' if word else round(near, 3), k, round(lev('vocals', q), 2)))
            E.append(dict(q=q, t=round(t, 4), kind='w', short=NM[n], why=f"{name}第 {i + 1} 句第 {j + 1} 个{'字' if word else '音'}，唱 {NM[n]}" + (f"（{k} 份乐谱都有）" if k else '（跟着唱的走，乐谱没印在这一格）')))
for name, qs in RIFF:
    for q in qs:
        p, v, m, P = votes(q); n = max(m, key=lambda x: (m[x], max(P[x]))) if m else None; d = drums(q)
        if n is None and not d: weak.append((q, name)); continue
        E.append(dict(q=float(q), t=round(126.9 + T(q), 4), kind='m' if n is not None else 'd', short=NM[n] if n is not None else d[0], why=f"{name}，旋律 {NM[n]}（{m[n]} 份乐谱都有）" + with_(q) if n is not None else f"{name}的重拍，{'、'.join(d)}"))
for i, q in enumerate(STAB): E.append(dict(q=q, t=round(126.9 + T(q), 4), kind='m', short='F♯', why=f'前奏收尾，全乐队一起的重音，两拍里平均三下（第 {i + 1} 下）' + with_(q)))
E.append(dict(q=32.0, t=round(126.9 + T(32), 4), kind='m', short='B', why='乐队全部进来的那一下，旋律 B（4 份乐谱都有）' + with_(32)))
new = len(E); was = [dict(t=o['t'], why=o['why']) for o in old]
from bisect import bisect
def count(a, z): return sum(a <= e['q'] < z for e in E)
print('new', new, [(n, count(a, z)) for n, a, z in (('before the first beat', 0, 32.5), ('middle', 296, 560), ('last refrain', 738, 818), ('riff', 826, 842))]); print('look at', *weak, sep='\n  ')
A = sorted([dict(t=e['t'], why=e['why'], q=e['q']) for e in E] + was, key=lambda e: e['t']); g = sorted(((round(b['t'] - a['t'], 3), a.get('q'), b.get('q')) for a, b in zip(A, A[1:])), key=lambda x: x[0]); print(len(A), 'even' if len(A) % 2 == 0 else 'ODD', 'closest', g[:8], 'longest', g[-6:])
json.dump(sorted(E, key=lambda e: e['t']), open('rows_e.json', 'w'), ensure_ascii=False); json.dump([dict(t=e['t'], why=e['why']) for e in A], open('taps_e.json', 'w'), ensure_ascii=False, indent=0)
