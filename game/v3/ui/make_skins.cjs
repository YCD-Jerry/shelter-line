// The four pictures of the skins' page (skins.webp, 4 side by side, 640 x 400 each), taken of the game's own line
// (linelook.js) and headphones (models_phones.js) on a quiet floor. Each is the mean of many draws with the lamp moved a
// little, so the shadows are soft.
//   python3 -m http.server 8765        (in the repository's root)
//   node game/v3/ui/make_skins.cjs     (needs Playwright; under a minute)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), p = await b.newPage();
  p.on('pageerror', e => console.log('error:', e.message)); p.on('console', m => { if (m.type() === 'error') console.log(m.text().slice(0, 600)); });
  await p.route('**/skins.html', r => r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><script type="importmap">{"imports":{"three":"/game/slice/vendor/three.module.min.js"}}</script>' }));
  await p.goto('http://localhost:8765/game/v3/skins.html');
  const url = await p.evaluate(async () => {
    const THREE = await import('three'), { lineLook, barGeo, openBar, LINEU } = await import('/game/v3/linelook.js'), { makePhones, noteGeo, noteMat } = await import('/game/v3/models_phones.js');
    const W = 640, H = 400, N = 40, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
    const out = document.createElement('canvas'); out.width = W * 4; out.height = H; const X = out.getContext('2d');
    const ball = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(1 - (i / 10) ** 2) ** 3})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    ['glow', 'plain', 'flow', 'phones'].forEach((sk, n) => {
      const S = new THREE.Scene(), flow = sk === 'flow', bright = flow || sk === 'glow', cam = new THREE.PerspectiveCamera(21, W / H, 0.1, 60);
      cam.position.set(4.6, 4.3, 6.6); cam.lookAt(-0.35, 0.62, -0.75);
      S.background = new THREE.Color(0x4a3560); S.fog = new THREE.Fog(0x4a3560, 9, 24);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6a4c80, roughness: 0.85 })); fl.receiveShadow = true; S.add(fl);
      S.add(new THREE.HemisphereLight(0xffe6f4, 0x6a4a86, 1.5)); const sun = new THREE.DirectionalLight(0xffe2c4, 2.7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); S.add(sun, sun.target);
      LINEU.uLnG.value = bright ? 1 : 0; LINEU.uLnS.value = flow ? 1 : 0; LINEU.uLnH.value.set(0, 0.5, 0);
      const m = lineLook(new THREE.MeshStandardMaterial({ color: 0xff9fc2, emissive: 0xff6fa8, emissiveIntensity: flow ? 0.2 : bright ? 0.4 : 0.14, roughness: 0.4 }), 's' + n, false);
      { const f = m.onBeforeCompile; m.onBeforeCompile = sh => { f(sh); sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor.a = -4.0;', ''); }; }      // (that mark is for the game's own picture effects)
      const bar = (x0, z0, x1, z1) => { const o = new THREE.Mesh(barGeo(), m); o.scale.set(Math.abs(x1 - x0) + 1, 1.1, Math.abs(z1 - z0) + 1); o.position.set((x0 + x1) / 2, 0.45, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; S.add(o); };
      if (flow) { bar(0, 0, 0, -3.4); bar(0, -3.4, -14, -3.4); } else { bar(0, 0, 0, -3.4); const o = new THREE.Mesh(new THREE.BoxGeometry(13, 1.1, 1), m); o.geometry.setAttribute('aOff', new THREE.Float32BufferAttribute(new Float32Array(72), 3)); o.position.set(-7.001, 0.45, -3.4); o.castShadow = o.receiveShadow = true; S.add(o); }
      // the line's light on the floor: its own footprint, softened; the flow skin's is strongest at the head
      if (bright) { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), k = 512 / 20, at = v => (v + 14) * k; x.strokeStyle = '#fff'; x.lineWidth = k * 1.2; x.lineJoin = 'round';
        for (const [bl, al] of flow ? [[14, 0.5], [34, 0.8]] : [[10, 0.3], [26, 0.3]]) { x.filter = `blur(${bl}px)`; x.globalAlpha = al; x.beginPath(); x.moveTo(at(-14), at(-3.4)); x.lineTo(at(0), at(-3.4)); x.lineTo(at(0), at(0)); x.stroke(); }
        if (flow) { x.filter = 'blur(26px)'; x.globalAlpha = 1; x.beginPath(); x.moveTo(at(0), at(-1.2)); x.lineTo(at(0), at(0.2)); x.lineWidth = k * 2.4; x.stroke(); }
        const o = new THREE.Mesh(new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xff6aa8, transparent: true, opacity: flow ? 0.62 : 0.6, blending: THREE.AdditiveBlending, depthWrite: false })); o.position.set(-4, 0.02, -4); S.add(o); }
      if (flow) { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: ball, color: 0xff9cc6, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); o.scale.setScalar(5.6); o.position.set(0, 0.6, 0); S.add(o); }
      if (sk === 'phones') { const g = makePhones(); g.position.y = 0.5; g.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.material.onBeforeCompile = () => {}; o.material.customProgramCacheKey = () => ''; } }); S.add(g);
        for (const [x, y, z, s, a, w, kind] of [[-1.35, 1.1, 0.3, 0.8, 0.14, 0.5, 1], [0.15, 1.75, -0.6, 0.6, -0.16, -0.45, 0], [-2.35, 1.2, 0.2, 0.62, -0.1, 0.4, 5]]) { const nm = noteMat(0xff9fc2, 0xff6fa8), f = nm.onBeforeCompile; nm.onBeforeCompile = sh => { f(sh); sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor.a = -4.0;', ''); };
          const q = new THREE.Mesh(noteGeo(kind), nm); q.position.set(x, y, z); q.scale.setScalar(s); q.quaternion.copy(cam.quaternion); q.rotateY(w); q.rotateZ(a); S.add(q); } }
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), sum = new Float32Array(W * H * 4);
      for (let i = 0; i < N; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / N) * 1.9; sun.position.set(-7 + Math.cos(a) * r, 9.5, 4.5 + Math.sin(a) * r); cam.setViewOffset(W, H, (i % 5) / 5 - 0.4, Math.floor(i / 5) % 5 / 5 - 0.4, W, H); R.render(S, cam); g.drawImage(R.domElement, 0, 0); const d = g.getImageData(0, 0, W, H).data; for (let k = 0; k < d.length; k++) sum[k] += d[k]; }
      const im = g.createImageData(W, H); for (let k = 0; k < sum.length; k++) im.data[k] = sum[k] / N + Math.random() - 0.5; g.putImageData(im, 0, 0); X.drawImage(c, n * W, 0);
    });
    return out.toDataURL('image/webp', 0.9);
  });
  const f = path.join(__dirname, 'skins.webp'); fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64')); console.log('skins.webp', Math.round(fs.statSync(f).size / 1024), 'KB'); await b.close();
})();
