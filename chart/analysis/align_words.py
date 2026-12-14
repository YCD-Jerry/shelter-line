"""人声轨逐词精细对齐。歌词文字只在内存里用，输出文件只有时间和编号。
1) whisper 逐词识别（拿词的切分和大致位置）
2) wav2vec2 CTC 强制对齐（每个字母落在哪一帧，帧长 20 ms）→ 每个词的起止
3) 词的起点贴到附近（±60 ms）最强的人声起音
用法: python align_words.py vocals.wav out.json [--show]
"""
import sys, json, re
import numpy as np, torch, torchaudio, whisper
from scipy.ndimage import maximum_filter1d

SR = 16000
OFF, SPB = 49.638, 0.6           # 短片版：第 1 小节第 1 拍、每拍秒数
T0, T1 = 49.0, 342.0             # 只看音乐那一段
import subprocess
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout
wav = torch.from_numpy(np.frombuffer(raw, dtype=np.float32).copy())[None, :]
seg_audio = wav[0, int(T0 * SR):int(T1 * SR)]
show = "--show" in sys.argv

# ---------- 1) whisper ----------
wm = whisper.load_model("small.en")
# 只在真正唱歌词的三段里识别（drop 里是切碎的人声，没有词，识别会胡编）
PASSAGES = [(86.0, 127.0), (162.0, 204.0), (257.0, 283.0)]   # 主歌1+副歌1、主歌2+副歌2、最后的副歌（秒）
words = []
for a0, a1 in PASSAGES:
    clip = wav[0, int(a0 * SR):int(a1 * SR)].numpy().astype(np.float32)
    r = wm.transcribe(clip, language="en", word_timestamps=True, condition_on_previous_text=False, temperature=0)
    for s in r["segments"]:
        for w in s["words"]:
            txt = re.sub(r"[^A-Za-z']", "", w["word"]).upper()
            if txt:
                words.append({"txt": txt, "ws": w["start"] + a0, "we": w["end"] + a0, "p": w.get("probability", 0)})

# ---------- 2) 强制对齐 ----------
B = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H
model = B.get_model().eval()
labels = B.get_labels()                # ('-', '|', 'E', ...)
idx = {c: i for i, c in enumerate(labels)}
def align_chunk(ws):
    """ws: 一串连着唱的词；在它们的大致范围前后各放 0.4 s 做强制对齐"""
    a, b = max(T0, ws[0]["ws"] - 0.4), min(T1, ws[-1]["we"] + 0.4)
    x = wav[:, int(a * SR):int(b * SR)]
    with torch.inference_mode():
        em, _ = model(x)
        em = torch.log_softmax(em, -1)
    tr = "|".join(w["txt"] for w in ws)
    tgt = torch.tensor([[idx[c] for c in tr if c in idx]], dtype=torch.int32)
    ali, sc = torchaudio.functional.forced_align(em, tgt, blank=0)
    ali, sc = ali[0].tolist(), sc[0].exp().tolist()
    fdur = x.shape[1] / SR / em.shape[1]
    # 每个目标字符第一次出现的帧 → 字符起止
    spans, k, prev = [], -1, 0
    for f, t in enumerate(ali):
        if t != 0 and (t != prev or f == 0 or ali[f - 1] == 0):
            if t != prev or ali[f - 1] == 0:
                k += 1; spans.append([f, f + 1, [sc[f]]])
        elif t != 0 and spans:
            spans[-1][1] = f + 1; spans[-1][2].append(sc[f])
        prev = t
    chars = [c for c in tr if c in idx]
    wi, out, cur = 0, [], None
    for c, sp in zip(chars, spans):
        if c == "|":
            out.append(cur); cur = None; continue
        if cur is None: cur = [sp[0], sp[1], sp[2][:]]
        else: cur[1] = sp[1]; cur[2] += sp[2]
    out.append(cur)
    res = []
    for w, o in zip(ws, out):
        if o is None: res.append(None); continue
        res.append((a + o[0] * fdur, a + o[1] * fdur, float(np.mean(o[2]))))
    return res

# 按停顿分句：词之间空 >0.6 s 就断开
lines, cur = [], [words[0]]
for w in words[1:]:
    if w["ws"] - cur[-1]["we"] > 0.6: lines.append(cur); cur = [w]
    else: cur.append(w)
lines.append(cur)
for L in lines:
    for w, a in zip(L, align_chunk(L)):
        w["fa"] = a

# ---------- 3) 贴到起音 ----------
x = wav[0].numpy()
N, H = 1024, 80                     # 5 ms
win = np.hanning(N)
def flux_around(t0, t1):
    s0 = max(0, int(t0 * SR) - N); s1 = int(t1 * SR) + N
    y = x[s0:s1]
    fr = np.array([np.abs(np.fft.rfft(y[i:i + N] * win)) for i in range(0, len(y) - N, H)])
    f = np.fft.rfftfreq(N, 1 / SR); edges = np.geomspace(80, 7000, 41)
    M = np.stack([fr[:, (f >= edges[k]) & (f < edges[k + 1])].sum(1) for k in range(40)], 1)
    L = np.log1p(100 * M); ref = maximum_filter1d(L, 3, axis=1)
    fl = np.concatenate([np.zeros(2), np.maximum(0, L[2:] - ref[:-2]).sum(1)])
    ts = (s0 + np.arange(len(fl)) * H + N / 2) / SR
    return ts, fl
out = []
for li, L in enumerate(lines):
    for wi, w in enumerate(L):
        if w["fa"]:
            s, e, conf = w["fa"]
        else:
            s, e, conf = w["ws"], w["we"], 0.0
        ts, fl = flux_around(s - 0.08, s + 0.08)
        m = (ts >= s - 0.06) & (ts <= s + 0.06)
        snap = s
        if m.any() and fl[m].max() > 0.5 * np.percentile(fl, 95):
            snap = float(ts[m][np.argmax(fl[m])])
        out.append({"line": li + 1, "word": wi + 1, "start": round(snap, 3), "end": round(max(e, snap + 0.05), 3),
                    "fa_start": round(s, 3), "conf": round(conf, 2), "asr_p": round(w["p"], 2),
                    "beat": round((snap - OFF) / SPB, 3)})
        if show:
            b = (snap - OFF) / SPB
            print(f"{li+1:2d}-{wi+1:<2d} {w['txt']:<12} {snap:8.3f}s  beat {b:7.2f} (bar {int(b//4)+1} b{b%4+1:5.2f})  dur {e-snap:4.2f}  fa_conf {conf:.2f}  whisper {w['ws']:.2f}")
json.dump({"note": "人声轨逐词对齐，只有时间没有文字。start=词的起点（已贴到人声起音），end=词的终点，单位：短片版秒数；beat 从第 1 小节第 1 拍起算。",
           "method": "whisper small.en 逐词 → wav2vec2 CTC 强制对齐（20 ms 帧）→ ±60 ms 内贴最强起音",
           "words": out}, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print("lines", len(lines), "words", len(out))
