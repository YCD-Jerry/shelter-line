# Somebody of given measures (body.js, duo.js) gets a control skeleton: Rigify, the rigging system that comes with Blender.
# Legs: IK, the foot is put where it belongs and a pole says where the knee looks. Arms: FK. Trunk: torso, hips and chest, the spine bends between them.
import bpy, addon_utils
from mathutils import Matrix, Vector
C = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))                       # ours (left, up, ahead) -> Blender's (left, -ahead, up)
at = lambda x, y, z: Vector((x, -z, y))

def build(D):
    bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('rigify', default_set=True); bpy.ops.object.armature_basic_human_metarig_add(); m = bpy.context.object; bpy.ops.object.mode_set(mode='EDIT'); E = m.data.edit_bones
    for n in ('breast.L', 'breast.R'): E.remove(E[n])
    def put(n, a, z): E[n].head, E[n].tail = a, z
    chest, neck, sh = D['chest'], D['neck'], D['shY']; y = [D['pel'], D['waist'], (D['waist'] + chest) / 2, chest + 0.010, neck]; z = [0, 0, -0.002, -0.004, -0.010]
    for i, n in enumerate(['spine', 'spine.001', 'spine.002', 'spine.003']): put(n, at(0, y[i], z[i]), at(0, y[i + 1], z[i + 1]))
    put('spine.004', at(0, neck, -0.010), at(0, neck + 0.032, -0.004)); put('spine.005', at(0, neck + 0.032, -0.004), at(0, neck + 0.064, 0)); put('spine.006', at(0, neck + 0.064, 0), at(0, neck + 0.29, 0))
    for s, k in ((1, 'L'), (-1, 'R')):
        x, e = s * D['sh'], s * D['up']; w = x + e + s * D['fore']; put('shoulder.' + k, at(s * 0.020, sh, 0.02), at(x - s * 0.015, sh, -0.006)); put('upper_arm.' + k, at(x, sh, -0.008), at(x + e, sh, -0.0095)); put('forearm.' + k, at(x + e, sh, -0.0095), at(w, sh, -0.008)); put('hand.' + k, at(w, sh, -0.008), at(w + s * 0.08, sh, -0.008))
        h = s * D['hip']; put('pelvis.' + k, at(0, D['pel'], 0), at(s * 0.10, D['pel'] + 0.09, 0.05)); put('thigh.' + k, at(h, D['hipY'], 0), at(h, D['knee'], 0.0015)); put('shin.' + k, at(h, D['knee'], 0.0015), at(h, D['ank'], 0)); put('foot.' + k, at(h, D['ank'], 0), at(h, 0.020, 0.45 * D['foot'])); put('toe.' + k, at(h, 0.020, 0.45 * D['foot']), at(h, 0.020, 0.70 * D['foot'])); put('heel.02.' + k, at(h - 0.03, 0, -0.06), at(h + 0.03, 0, -0.06))
    bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.pose.rigify_generate(); r = bpy.context.object; m.hide_set(True); P = r.pose.bones
    for k in 'LR': P['upper_arm_parent.' + k]['IK_FK'] = 1.0; P['thigh_parent.' + k]['IK_FK'] = 0.0; P['thigh_parent.' + k]['pole_vector'] = True; P['thigh_parent.' + k]['IK_Stretch'] = 0.0
    return r
