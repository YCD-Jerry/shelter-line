# Makes the runs of shared/places/runs.js: a recorded round (record.py) is laid on the controls of a rigged body (body.py) and what its bones then do is written down.
#   python run.py FOLDER OUT.js [KEEP]      FOLDER: the recordings; KEEP: a folder for the .blend files, to look at them and go on by hand. See README.md
import sys, os, json, math, base64, numpy as np, bpy
from mathutils import Matrix, Quaternion
from body import build, at, C
from record import cycle, mul, inv, norm, turn

# the measures of duo.js (SHE, HE)
SHE = dict(pel=0.86, hip=0.068, hipY=0.835, knee=0.445, ank=0.085, waist=0.985, chest=1.17, sh=0.112, shY=1.210, neck=1.315, up=0.25, fore=0.225, foot=0.225)
HE = dict(pel=0.93, hip=0.082, hipY=0.90, knee=0.485, ank=0.092, waist=1.045, chest=1.26, sh=0.147, shY=1.309, neck=1.425, up=0.282, fore=0.25, foot=0.262)
# arms: [behind, in front], degrees: swing: the upper arm; out: how far the elbow stands off; elbow: its angle, 180 would be a straight arm; inward: how far the forearm turns to the middle;
# wrist: how far the hand comes after. The timing is that of the recording. (left out: the arms as they were recorded.) clavicle, twist: how much is kept of what the collar bones do, of the ribs' turning from side to side; look: how much higher the head is held, apart: how much further out the arms are, degrees
RUNS = {
    'run': dict(file='Female1_C03_Run.bvh', still='Female1_A01_Stand.bvh', body=SHE, clavicle=0.7, twist=0.7, arms=dict(swing=(-52, 22), out=(22, 10), elbow=(80, 74), inward=(-10, 20), wrist=8)),
    'runMan': dict(file='Male2_C3_Run.bvh', still='Male2_A1_Stand.bvh', body=HE, clavicle=0.7, look=8, apart=6),
}
N = 32
OURS = dict(hips='spine', spine='spine.001', chest='spine.002', upperChest='spine.003', neck='spine.004', head='spine.006') | {l + n: f'{m}.{k}' for l, k in (('left', 'L'), ('right', 'R')) for n, m in (('Shoulder', 'shoulder'), ('UpperArm', 'upper_arm'), ('LowerArm', 'forearm'), ('Hand', 'hand'), ('UpperLeg', 'thigh'), ('LowerLeg', 'shin'), ('Foot', 'foot'), ('Toes', 'toe'))}
ORDER = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head'] + [l + n for l in ('left', 'right') for n in ('Shoulder', 'UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot', 'Toes')]       # (as BONES of moves.js)
PARENT = {'spine': 'hips', 'chest': 'spine', 'upperChest': 'chest', 'neck': 'upperChest', 'head': 'neck'} | {l + a: b if b in ('hips', 'upperChest') else l + b for l in ('left', 'right') for a, b in (('Shoulder', 'upperChest'), ('UpperArm', 'Shoulder'), ('LowerArm', 'UpperArm'), ('Hand', 'LowerArm'), ('UpperLeg', 'hips'), ('LowerLeg', 'UpperLeg'), ('Foot', 'LowerLeg'), ('Toes', 'Foot'))}
SIDES = (('Left', 'L', 1), ('Right', 'R', -1))
blend = lambda a, b, t: (lambda q: np.array([q.x, q.y, q.z, q.w]))(Quaternion((a[3], *a[:3])).slerp(Quaternion((b[3], *b[:3])), t))
matrix = lambda q: Quaternion((q[3], *q[:3])).to_matrix()

def soft(v, keep=3): F = np.fft.rfft(v); F[keep + 1:] = 0; return np.fft.irfft(F, len(v))
# upper arm, forearm and hand as three turns. U: where the upper arm points, q: at a right angle to it, the way the elbow bends; b: how far; w: how much further the hand. s: 1 the left arm, -1 the right
def bent(s, U, q, b, w=0): return [Matrix(np.stack([s * x, np.cross(z, s * x), z], 1).tolist()) for c in (0, b, b + w) for x, z in [(math.cos(c) * U + math.sin(c) * q, math.cos(c) * q - math.sin(c) * U)]]
unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
# the arms as they were recorded: only where shoulder, elbow and wrist were (the recordings don't agree on how an arm is turned about itself)
def recorded(X, J, side, s, apart=0): sh, el, wr = (X[:, J[side + n]] for n in ('Arm', 'ForeArm', 'Hand')); a = math.radians(s * apart); out = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); return [bent(s, U, unit(F - U * (F @ U)), math.acos(F @ U)) for U, F in zip(unit(el - sh) @ out.T, unit(wr - el) @ out.T)]
# or as an animator sets them
def swing(X, J, side, s, A):
    u = X[:, J[side + 'ForeArm']] - X[:, J[side + 'Arm']]; fw = np.degrees(np.arctan2(u[:, 2], -u[:, 1])); h = soft((fw - (fw.max() + fw.min()) / 2) / (fw.max() - fw.min()) * 2); k = (h + 1) / 2; e = k * k * (3 - 2 * k); go = lambda n, t: np.radians(A[n][0] + (A[n][1] - A[n][0]) * t)
    late = np.gradient(np.concatenate([h, h, h]))[N:2 * N]; late = np.radians(-np.roll(late / np.abs(late).max(), 2) * A['wrist']); R = []
    for p, a, b, t, w in zip(go('swing', k), go('out', e), math.pi - go('elbow', e), go('inward', e), late): U = np.array([s * math.sin(a), -math.cos(a) * math.cos(p), math.cos(a) * math.sin(p)]); q = np.array([-s * math.sin(t), math.cos(t) * math.sin(p), math.cos(t) * math.cos(p)]); R.append(bent(s, U, unit(q - U * (q @ U)), b, w))
    return R

def lay(run, folder, keep=None):
    c = cycle(*(os.path.join(folder, run[k]) for k in ('file', 'still')), N=N); J, Q, X, D = c['J'], c['Q'], c['X'], run['body']; r = build(D); P = r.pose.bones; dg = bpy.context.view_layer; ahead = turn(Q[:, J['Spine1']], np.array([0, 0, 1.0])); a = np.arctan2(ahead[:, 0], ahead[:, 2]) * (run.get('twist', 1) - 1) / 2; Q[:, J['Spine1']] = mul(np.stack([0 * a, np.sin(a), 0 * a, np.cos(a)], -1), Q[:, J['Spine1']]); rest = {b.name: b.bone.matrix_local.to_3x3() for b in P}; world = lambda m: C @ m @ C.transposed()
    size = (D['hipY'] - D['ank']) / c['leg']; low = min(np.sort(X[:, J[s + 'Foot'], 1])[:6].mean() for s in ('Left', 'Right')) - D['ank'] / size; place = lambda p: (p - [0, low, 0]) * size; hips = (X[:, J['LeftUpLeg']] + X[:, J['RightUpLeg']]) / 2
    arms = {s: swing(X, J, s, k, run['arms']) if 'arms' in run else recorded(X, J, s, k, run.get('apart', 0)) for s, _, k in SIDES}
    # the collar bones: only what moves in them, not how they lie
    collar = {s: (lambda R: mul(R, inv(norm(np.where((R * R[:1]).sum(-1, keepdims=True) < 0, -R, R).mean(0)))))(mul(inv(Q[:, J['Spine1']]), Q[:, J[s + 'Shoulder']])) for s, _, _ in SIDES}
    def rot(n, m): P[n].matrix = Matrix.Translation(P[n].matrix.translation) @ (world(m) @ rest[n]).to_4x4(); dg.update()
    sole = {k: P['ORG-foot.' + k].bone.matrix_local.inverted() @ P['foot_ik.' + k].bone.matrix_local for k in 'LR'}; W = {k: np.zeros((N, 4)) for k in ORDER}; hip = np.zeros((N, 3)); off = dict(ankle=0.0, knee=0.0); r.animation_data_create(); bpy.context.scene.frame_end = N; bpy.context.scene.render.fps = 60
    for i in range(N):
        g = {k: Q[i, J[k]] for k in J}; rot('torso', matrix(g['Spine'])); rot('hips', matrix(g['Hips'])); rot('chest', matrix(g['Spine1'])); mid = at(*place(hips[i]))
        for _ in range(4):        # 'hips' and 'chest' bend the trunk between them the way Rigify spreads it; what pelvis and ribs still lack is given to these two
            for n, want, by in (('ORG-spine', g['Hips'], 'hips'), ('ORG-spine.003', g['Spine1'], 'chest')): lack = world(matrix(want)) @ rest[n] @ P[n].matrix.to_3x3().inverted(); P[by].matrix = Matrix.Translation(P[by].matrix.translation) @ (lack @ P[by].matrix.to_3x3()).to_4x4(); dg.update()
            m = P['torso'].matrix.copy(); m.translation += mid - P['ORG-spine'].matrix @ P['ORG-spine'].bone.matrix_local.inverted() @ at(0, D['hipY'], 0); P['torso'].matrix = m; dg.update()
        rot('neck', matrix(blend(g['Neck'], g['Head'], 0.3))); rot('head', matrix(g['Head']) @ Matrix.Rotation(-math.radians(run.get('look', 0)), 3, 'X'))
        for s, k, _ in SIDES:
            rot('shoulder.' + k, matrix(g['Spine1']) @ matrix(blend(np.array([0, 0, 0, 1.0]), collar[s][i], run['clavicle'])))
            for n, m in zip(('upper_arm_fk.', 'forearm_fk.', 'hand_fk.'), arms[s][i]): rot(n + k, m)
            h, kn, an = (place(X[i, J[s + n]]) for n in ('UpLeg', 'Leg', 'Foot')); P['foot_ik.' + k].matrix = Matrix.Translation(at(*an)) @ (world(matrix(g[s + 'Foot'])) @ rest['ORG-foot.' + k]).to_4x4() @ sole[k]; dg.update()
            x = (an - h) / np.linalg.norm(an - h); d = (kn - h) - x * ((kn - h) @ x); P['thigh_ik_target.' + k].matrix = Matrix.Translation(at(*(kn + d / np.linalg.norm(d) * 0.7))) @ rest['thigh_ik_target.' + k].to_4x4(); dg.update(); rot('toe_ik.' + k, matrix(g[s + 'ToeBase']))
            off['ankle'] = max(off['ankle'], (P['ORG-foot.' + k].matrix.translation - at(*an)).length); off['knee'] = max(off['knee'], (P['ORG-shin.' + k].matrix.translation - at(*kn)).length)
        for k in ORDER: b = 'ORG-' + OURS[k]; q = (C.transposed() @ P[b].matrix.to_3x3() @ rest[b].transposed() @ C).to_quaternion(); W[k][i] = [q.x, q.y, q.z, q.w]
        o = P['ORG-spine'].matrix.translation; hip[i] = [o.x, o.z - D['pel'], -o.y]
        if keep:
            for n in ('torso', 'hips', 'chest', 'neck', 'head', *(a + k for k in 'LR' for a in ('shoulder.', 'upper_arm_fk.', 'forearm_fk.', 'hand_fk.', 'foot_ik.', 'thigh_ik_target.', 'toe_ik.'))):
                P[n].keyframe_insert('location', frame=i + 1); P[n].keyframe_insert('rotation_quaternion' if P[n].rotation_mode == 'QUATERNION' else 'rotation_euler', frame=i + 1)
    rows = []
    for k in ORDER:
        q = norm(mul(inv(W[PARENT[k]]), W[k]) if k in PARENT else W[k].copy()); q *= np.sign(q[0, 3]) or 1
        for i in range(1, N): q[i] *= np.sign(q[i] @ q[i - 1]) or 1
        rows.append(q)
    text = lambda a: base64.b64encode(np.round(np.clip(a, -1, 1) * 32767).astype('<i2').tobytes()).decode(); way = c['speed'] * c['seconds'] * size / D['hipY']
    return dict(seconds=round(c['seconds'], 3), frames=N, way=round(way, 3), turns=text(np.concatenate(rows, 1)), hips=text(hip / D['hipY'])), off

if __name__ == '__main__':
    folder, out, keep = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None; clips = {}
    for name, run in RUNS.items():
        clips[name], off = lay(run, folder, keep); print(name, {k: v for k, v in clips[name].items() if k not in ('turns', 'hips')}, 'off by at most (m)', {k: round(v, 4) for k, v in off.items()})
        if keep: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(os.path.join(keep, name + '.blend')))
    head = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'head.txt')).read(); open(out, 'w').write(head + 'export const RUNS = {\n' + ''.join(f"  {k}: {{ seconds: {v['seconds']}, frames: {v['frames']}, way: {v['way']}, collar: true, hand: 'loose', turns: '{v['turns']}', hips: '{v['hips']}' }},\n" for k, v in clips.items()) + '};\n')
