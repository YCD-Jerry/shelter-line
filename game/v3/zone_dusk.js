// The sky and the light over the hill and the launch pad (beats 366 to 396.2): an original dusk, in two movements.
// The hill: the sun just under the horizon, gold along the rim of the world, rose above it, violet overhead, long
// streaks of cloud lit from beneath. The pad: the blue hour after it, an ember line still at the horizon, the first
// stars. Only sky and light live here; what stands in the two places belongs to world.js.
// palette rows: [sun colour, strength, sx, sz, hemisphere sky, hemisphere ground, strength, background, exposure, bloom, aces, saturation, fog, stars]
export const DUSK_PAL = {
  hill: [0xffb0a4, 2.9, -30, -10, 0xe8a8d0, 0x6a4060, 1.12, 0xc8789a, 1.0, 0.75, 0.35, 1.1, [50, 260], 0.2],
  launch: [0xc4d4ff, 2.2, -10, -20, 0x8c9ce4, 0x322a50, 0.98, 0x3c3c80, 1.0, 1.0, 0.3, 1.06, [36, 200], 0.5],
};
// the dome: [zenith, horizon, stars, milky way, dusk (clouds and rim glow), rim colour]
export const DUSK_SK = {
  hill: [0x3a2c80, 0xff8aa0, 0.18, 0, 1, 0xffc878],
  launch: [0x10184c, 0x5650a8, 0.75, 0.15, 0.6, 0xff8a5c],
};
export const DUSK_AFTER = 0x2a3672;   // the background once the pillar's flash has gone
// added to the dome's fragment shader (uses its fb, vD, e, c): uDusk 0..1, uGlow the rim colour
export const DUSK_GLSL = `
  { float az = atan(vD.z, vD.x), sunny = 0.6 + 0.4 * cos(az - 2.2);                                  // the side where the sun went down
    float up = smoothstep(-0.22, 0.0, vD.y);
    c = mix(c, mix(uTop, uHor, 0.14) * 0.9, smoothstep(-0.02, -0.38, vD.y) * uDusk);                         // under the horizon: the dusk's own deep haze, not the rim's light
    c += uGlow * (exp(-e * 7.0) * 0.75 * sunny + exp(-e * 2.2) * 0.16) * uDusk * up;                      // gold along the rim, a wide soft bloom above it
    vec3 p = vec3(vD.x * 2.6, vD.y * 15.0, vD.z * 2.6) + vec3(uT * 0.004, 0.0, 0.0);
    float cl = smoothstep(0.5, 0.72, fb(p + 0.5 * fb(p * 0.5 + 4.0))) * smoothstep(0.015, 0.14, e) * (1.0 - smoothstep(0.4, 0.8, e));
    vec3 lit = mix(uGlow * 1.15 + vec3(0.1, 0.02, 0.06), vec3(0.42, 0.26, 0.5), smoothstep(0.03, 0.4, e));   // lit from beneath near the rim, violet higher up
    c = mix(c, lit, cl * 0.8 * uDusk); }
`;
