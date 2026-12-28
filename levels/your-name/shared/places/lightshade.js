// Shadows and pictures in the wet that cost little. On the ground one sees the outline of a thing and nothing of what it is made of, and yet every tile of a roof and every scroll of a
// bench would be drawn once more for the sun and once more for each pool. Nothing of what one looks at itself is changed by any of these.
//
//   front(k, () => k.add(...))     of all that a Kit holds, what is added in here throws the shadow of the whole: the plain bodies, a sheet for a roof. After it:
//   throws(mesh, k.shade)          (k.shade: how much that is; a Tiles, temple.js, has one as well). It holds for its copies (clone(), W.many()) too
//   spare(object, 600)             of a thing made of several meshes only those of no more triangles than this throw one: the slats of a bench, not its cast iron
//   onlyWet(W, object, places)     a plain stand-in that nobody sees but the mirror (engine/mirror.js): put it into the list of what the wet shows, and leave the thing itself out of it
import * as THREE from 'three';
import { thrift } from 'models/crown.js';
import { faithful } from 'models/leaves.js';

export const front = (k, f) => { const was = k.I; k.I = []; f(); k.shade = (k.shade || 0) + k.I.length; k.I = k.I.concat(was); };
export const throws = (o, n) => n ? faithful(thrift(o, n)) : o;
export const spare = (o, most = 600) => { o.traverse((q) => { if (q.isMesh && (q.geometry.index || q.geometry.attributes.position).count / 3 > most) q.castShadow = false; }); return o; };
export const onlyWet = (W, o, places) => W.many(o, places, { shadow: false }).map((m) => { m.visible = false; m.userData.double = true; return m; });
