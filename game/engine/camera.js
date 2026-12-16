// Camera hints -> a pose { pos, aim, fov }. docs/handoff.md "引擎接口" describes the hint:
//   { height, distance, yaw, pitch, fov } and optionally { aim, lead }.
//   yaw:   0 = straight behind the head along the stairs (+X+Z); +90 = from the B side (−X+Z), so the
//          line runs left to right across the screen.
//   height: metres above the road top under the head.  distance: metres behind the head.
//   pitch: degrees the view's centre sits above the head (the engine keeps the head in the centre box).
//   aim:   (instead of pitch) metres above the head to aim at, also clamped to the box.
// Three older conventions are kept for sections written before this was pinned down (cameraMode):
//   'diag'  the default above (verse1/canyon, drop1, verse2 were written this way)
//   'abs'   yaw counted from +X toward +Z, pitch not clamped (chorus1; the aurora side view puts the
//           head low on purpose so the sky gets two thirds of the picture)
//   'orbit' meadow: the camera orbits an aim point `lead` m ahead of the head and `height` m above it;
//           pitch is degrees DOWN from that point.
// A hint may also be an absolute pose { pos, aim, fov } (the intro's room needs real heights).
import * as THREE from 'three';

const DEG = Math.PI / 180, H = Math.SQRT1_2;
const BOX = 0.22;        // the head stays within the middle 22 % of the view height above/below the centre

export function poseFromHint(h, head, roadY, mode = 'diag') {
  if (h && h.pos && h.aim) return { pos: h.pos.clone(), aim: h.aim.clone(), fov: h.fov ?? 56 };
  h = Object.assign({ height: 8, distance: 20, yaw: 0, pitch: 2, fov: 56 }, h || {});
  const fov = h.fov;
  if (mode === 'orbit') {
    const y = h.yaw * DEG, p = h.pitch * DEG, lead = h.lead ?? 4;
    const fwd = new THREE.Vector3(Math.cos(y) * H + Math.sin(y) * H, 0, Math.cos(y) * H - Math.sin(y) * H);
    const aim = new THREE.Vector3(head.x + H * lead, roadY + 0.5 + (h.height ?? 0), head.z + H * lead);
    const pos = aim.clone().addScaledVector(fwd, -Math.cos(p) * h.distance); pos.y += Math.sin(p) * h.distance;
    return { pos, aim, fov };
  }
  const yawD = mode === 'abs' ? 45 - h.yaw : h.yaw;
  const a = Math.PI / 4 - yawD * DEG;                       // heading the camera looks along
  const hx = Math.cos(a), hz = Math.sin(a);
  const pos = new THREE.Vector3(head.x - hx * h.distance, roadY + h.height, head.z - hz * h.distance);
  const target = new THREE.Vector3(head.x, roadY + 0.5, head.z);
  const maxUp = Math.atan(BOX * Math.tan(fov * DEG / 2)) / DEG;
  if (h.aim != null && mode !== 'abs') {
    const maxAim = BOX * Math.tan(fov * DEG / 2) * h.distance;
    target.y += Math.min(h.aim, maxAim);
    return { pos, aim: target, fov };
  }
  const pitch = mode === 'abs' ? h.pitch : THREE.MathUtils.clamp(h.pitch, -maxUp, maxUp);
  const dx = target.x - pos.x, dy = target.y - pos.y, dz = target.z - pos.z;
  const el = Math.atan2(dy, Math.hypot(dx, dz)) + pitch * DEG, az = Math.atan2(dz, dx);
  const L = Math.hypot(dx, dy, dz);
  const aim = new THREE.Vector3(pos.x + Math.cos(az) * Math.cos(el) * L, pos.y + Math.sin(el) * L, pos.z + Math.sin(az) * Math.cos(el) * L);
  return { pos, aim, fov };
}

// Phones held upright get a taller lens so they still see the scene around the line.
export function lensFor(fov, aspect) { return aspect < 1 ? Math.min(fov * (1 + 0.9 * (1 - aspect)), 90) : fov; }

export function blendPose(a, b, t) {
  return { pos: a.pos.clone().lerp(b.pos, t), aim: a.aim.clone().lerp(b.aim, t), fov: a.fov + (b.fov - a.fov) * t };
}
