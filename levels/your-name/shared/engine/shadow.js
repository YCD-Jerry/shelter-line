// The sun's shadow, looked up by the graphics card itself. three.js asks its shadow map sixteen times for every dot of the
// picture and works the soft edge out by hand. The card can compare four neighbours at one look and blend them, so four
// looks at the right places between the texels give the very same edge, to the last digit that can be seen. The map is a
// plain depth picture then, of two bytes a texel (the sun looks 110 m deep: a step is 1.7 mm), and what three.js wants to
// paint beside it is one byte instead of four: 12 MB instead of 32 on a phone, 48 instead of 128 on a computer.
// A shader that calls getShadow(directionalShadowMap[0], …) itself needs no change.
import * as THREE from 'three';

const C = THREE.ShaderChunk, HEAD = 'uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];', at = C.shadowmap_pars_fragment.lastIndexOf('#endif');
// the soft edge is a square of three texels, moved by f: its weights along each side are 1 - f, 1, 1, f, taken two and two
C.shadowmap_pars_fragment = (C.shadowmap_pars_fragment.slice(0, at) + /* glsl */`
	float getShadow( highp sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		vec3 q = shadowCoord.xyz / shadowCoord.w; q.z += shadowBias;
		if ( q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0 ) return 1.0;
		vec2 t = q.xy * shadowMapSize + 0.5, f = fract( t ), a = 2.0 - f, b = 1.0 + f, o = floor( t ) - 0.5, u = ( o - 1.0 + 1.0 / a ) / shadowMapSize, v = ( o + 1.0 + f / b ) / shadowMapSize;
		float s = a.x * a.y * textureLod( shadowMap, vec3( u, q.z ), 0.0 ) + b.x * a.y * textureLod( shadowMap, vec3( v.x, u.y, q.z ), 0.0 )
			+ a.x * b.y * textureLod( shadowMap, vec3( u.x, v.y, q.z ), 0.0 ) + b.x * b.y * textureLod( shadowMap, vec3( v, q.z ), 0.0 );
		return mix( 1.0, s / 9.0, shadowIntensity );
	}
` + C.shadowmap_pars_fragment.slice(at)).replace(HEAD, HEAD.replace('sampler2D', 'highp sampler2DShadow'));

// the map such a shader reads; call it once, before anything is drawn
export function sunShadow(renderer, light) {
  const s = light.shadow, w = s.mapSize.x, h = s.mapSize.y, d = new THREE.DepthTexture(w, h, THREE.UnsignedShortType);
  d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; d.name = 'shadow of the sun';
  const map = s.map = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: d }); renderer.initRenderTarget(map); s.camera.updateProjectionMatrix();
  Object.defineProperty(map, 'texture', { get: () => d });      // (three.js hands every shader light.shadow.map.texture)
}
