/* Chowdhury Dental — 3D tooth viewers (Three.js + real scanned molar models)
   Models: University of Dundee, School of Dentistry — CC BY 4.0 (credited in footer) */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = window.innerWidth < 760;
const loader = new GLTFLoader();

document.querySelectorAll('[data-tooth3d]').forEach((host) => {
  const mode = host.getAttribute('data-tooth3d') || 'hero';
  if (mode === 'hero') mount(host, mode);
  else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); mount(host, mode); } }, { rootMargin: '400px' });
    io.observe(host);
  } else mount(host, mode);
});

/* Put the model upright (crown up), centred, fitted to a target height */
function normalise(root, targetH, invert) {
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  // tallest axis -> Y
  if (size.z > size.y && size.z >= size.x) root.rotation.x = -Math.PI / 2;
  else if (size.x > size.y && size.x >= size.z) root.rotation.z = Math.PI / 2;
  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(root);
  // crown is the wider end: compare horizontal spread of top vs bottom 25%
  const c = box.getCenter(new THREE.Vector3()), h = box.max.y - box.min.y;
  const v = new THREE.Vector3(); let topR = 0, botR = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 4000));
    for (let i = 0; i < p.count; i += step) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      const r = Math.hypot(v.x - c.x, v.z - c.z);
      if (v.y > box.max.y - h * 0.25) topR = Math.max(topR, r);
      else if (v.y < box.min.y + h * 0.25) botR = Math.max(botR, r);
    }
  });
  if ((botR > topR) !== !!invert) { root.rotation.x += Math.PI; root.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(root); }
  const s = targetH / (box.max.y - box.min.y);
  root.scale.multiplyScalar(s);
  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(root);
  root.position.sub(box.getCenter(new THREE.Vector3()));
}

function glowSprite() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(120,230,255,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function hologramMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ vec4 wp = modelMatrix*vec4(position,1.0); vY = wp.y;
        vN = normalize(normalMatrix*normal); vec4 mv = viewMatrix*wp; vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime; varying vec3 vN; varying vec3 vV; varying float vY;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
        float scan = smoothstep(0.06, 0.0, abs(fract(vY*0.35 - uTime*0.25) - 0.5));
        float lines = step(0.92, fract(vY*6.0)) * 0.12;
        float a = 0.05 + f*0.85 + scan*0.35 + lines;
        gl_FragColor = vec4(uColor*(0.4 + f*1.4 + scan), a); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
  });
}

function mount(host, mode) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = mode === 'hero' ? 1.15 : 1;
  renderer.domElement.style.opacity = '0';
  renderer.domElement.style.transition = 'opacity 1s ease';
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', mode === 'hero' ? 'ঘোরানো যায় এমন আসল দাঁতের 3D মডেল' : 'রুট ক্যানেলসহ স্বচ্ছ দাঁতের 3D মডেল');
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.3, 9);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  scene.add(new THREE.AmbientLight(0xcfefff, mode === 'hero' ? 0.5 : 0.3));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 5); scene.add(key);
  const rimA = new THREE.PointLight(0x22d3ee, 40, 25); rimA.position.set(-4, 2, -3); scene.add(rimA);
  const rimB = new THREE.PointLight(0x818cf8, 30, 25); rimB.position.set(4, -2, -3); scene.add(rimB);

  const pivot = new THREE.Group(); scene.add(pivot);
  const extras = new THREE.Group(); scene.add(extras);
  const anim = { rings: [], sats: [], holo: null, canals: [], scan: null };

  if (mode === 'hero') {
    const rm = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.012, 8, 220), rm(0x22d3ee, 0.85)); r1.rotation.x = Math.PI / 2.2;
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.008, 8, 220), rm(0x818cf8, 0.7)); r2.rotation.set(Math.PI / 1.8, 0.45, 0);
    const r3 = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.006, 8, 180), rm(0x2dd4bf, 0.6)); r3.rotation.set(Math.PI / 2.6, -0.5, 0);
    const sg = new THREE.SphereGeometry(0.055, 16, 16);
    const s1 = new THREE.Mesh(sg, rm(0x67e8f9, 1)); r1.add(s1);
    const s2 = new THREE.Mesh(sg, rm(0xa5b4fc, 1)); r2.add(s2);
    extras.add(r1, r2, r3); anim.rings = [r1, r2, r3]; anim.sats = [[s1, 2.3, 1.2], [s2, 2.65, -0.9]];
  } else {
    // scanner ring + floor grid for the x-ray view
    const scan = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.32, 96), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    scan.rotation.x = -Math.PI / 2; extras.add(scan); anim.scan = scan;
    const grid = new THREE.GridHelper(8, 24, 0x22d3ee, 0x1e3a5f); grid.position.y = -2.4;
    grid.material.transparent = true; grid.material.opacity = 0.35; extras.add(grid);
  }

  // particles
  const N = small ? 220 : 480, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 2.3 + Math.random() * 2.6, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th); pos[i * 3 + 1] = r * Math.cos(ph) * 0.8; pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.07, map: glowSprite(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0x9be9ff }));
  scene.add(particles);

  let ready = false, intro = 0;
  const url = mode === 'hero' ? '/models/molar.glb' : '/models/molar-root-canals.glb';
  loader.load(url, (gltf) => {
    const model = gltf.scene;
    if (mode === 'hero') {
      model.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        o.material = new THREE.MeshPhysicalMaterial({
          map: m.map, normalMap: m.normalMap, vertexColors: !!o.geometry.attributes.color,
          color: 0xffffff, roughness: 0.28, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.12,
          sheen: 0.35, sheenColor: new THREE.Color(0xd8f6ff), envMapIntensity: 1.1
        });
        if (o.material.normalMap) o.material.normalScale = new THREE.Vector2(0.9, 0.9);
      });
      normalise(model, 3.3, true); // upper molar: roots splay wider than the crown
    } else {
      model.traverse((o) => {
        if (!o.isMesh) return;
        if (o.material.transparent || o.material.alphaMode === 'BLEND' || (o.material.opacity !== undefined && o.material.opacity < 1)) {
          const h = hologramMaterial(0x38d9f5); o.material = h; o.renderOrder = 2; anim.holo = h;
        } else {
          o.material = new THREE.MeshStandardMaterial({ color: 0xff3d7f, emissive: 0xff2d6f, emissiveIntensity: 1.6, roughness: 0.4, metalness: 0 });
          o.renderOrder = 1; anim.canals.push(o.material);
        }
      });
      normalise(model, 3.6);
    }
    pivot.add(model);
    ready = true;
    host.classList.add('webgl-ok');
    renderer.domElement.style.opacity = '1';
  }, undefined, () => { renderer.domElement.remove(); });

  // ---- 360° interaction: drag in any direction (trackball style) ----
  // userGroup holds the viewer's rotation; pivot (inside it) keeps the idle animation.
  const userGroup = new THREE.Group();
  scene.remove(pivot); userGroup.add(pivot); scene.add(userGroup);
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), qTmp = new THREE.Quaternion(), qIdentity = new THREE.Quaternion();
  const vel = { x: 0, y: 0 };
  let drag = false, lastX = 0, lastY = 0, lastTouch = false, idleFor = 10, autoAngle = 0, scrollRot = 0;
  const cv = renderer.domElement;
  cv.style.touchAction = 'pan-y';           // phones: vertical swipe still scrolls the page
  cv.tabIndex = 0;
  cv.setAttribute('aria-label', cv.getAttribute('aria-label') + ' — টেনে বা তীর-চিহ্ন (← → ↑ ↓) দিয়ে ৩৬০° ঘোরান');

  function rotateBy(dx, dy) {               // radians, applied in screen space
    if (dx) userGroup.quaternion.premultiply(qTmp.setFromAxisAngle(AY, dx));
    if (dy) userGroup.quaternion.premultiply(qTmp.setFromAxisAngle(AX, dy));
  }
  window.addEventListener('pointermove', (e) => {
    target.x = (e.clientX / window.innerWidth - 0.5) * 2; target.y = (e.clientY / window.innerHeight - 0.5) * 2;
    if (!drag) return;
    const k = 0.0105;
    const dx = (e.clientX - lastX) * k, dy = lastTouch ? 0 : (e.clientY - lastY) * k;
    rotateBy(dx, dy);
    vel.x = dx; vel.y = dy; lastX = e.clientX; lastY = e.clientY; idleFor = 0;
  }, { passive: true });
  cv.addEventListener('pointerdown', (e) => {
    drag = true; lastX = e.clientX; lastY = e.clientY; lastTouch = e.pointerType === 'touch';
    vel.x = vel.y = 0; idleFor = 0; host.classList.add('dragging', 'interacted');
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  });
  const endDrag = () => { drag = false; host.classList.remove('dragging'); };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  cv.addEventListener('dblclick', () => { userGroup.quaternion.identity(); vel.x = vel.y = 0; });
  cv.addEventListener('keydown', (e) => {
    const s = 0.18, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
    if (m) { e.preventDefault(); rotateBy(m[0], m[1]); idleFor = 0; host.classList.add('interacted'); }
  });
  // small hint chip
  const hint = document.createElement('div');
  hint.className = 'rotate-hint'; hint.setAttribute('aria-hidden', 'true');
  hint.innerHTML = '<span>⟲</span> টেনে ৩৬০° ঘুরিয়ে দেখুন';
  host.appendChild(hint);
  const onScroll = () => {
    const r = host.getBoundingClientRect();
    scrollRot = mode === 'hero' ? Math.min(window.scrollY / window.innerHeight, 1.5) : (1 - (r.top + r.height / 2) / window.innerHeight) * 2.2;
  };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();

  let visible = true;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(host);
  const clock = new THREE.Clock();
  function tick() {
    requestAnimationFrame(tick);
    if (!visible || document.hidden) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (ready) intro = Math.min(intro + dt * (reduce ? 10 : 0.8), 1);
    const e = 1 - Math.pow(1 - intro, 3);
    cur.x += (target.x - cur.x) * 0.05; cur.y += (target.y - cur.y) * 0.05;
    // momentum after release, then auto-spin resumes once the viewer has let go for a moment
    if (!drag) { const f = dt * 60, d = Math.pow(0.9, f); rotateBy(vel.x * f, vel.y * f); vel.x *= d; vel.y *= d; idleFor += dt; }
    if (!drag && idleFor > 4) userGroup.quaternion.slerp(qIdentity, Math.min(1, dt * 1.5)); // drift back upright
    const autoOn = !reduce && idleFor > 1.6;
    autoAngle += autoOn ? dt * (mode === 'hero' ? 0.35 : 0.25) * Math.min(1, (idleFor - 1.6)) : 0;
    const tilt = idleFor > 1.6 ? 1 : 0.15;  // pointer parallax is calmer while the viewer is in control

    pivot.rotation.y = autoAngle + scrollRot * 1.8 + (1 - e) * -2.4;
    pivot.rotation.x = (cur.y * 0.2 + (reduce ? 0 : Math.sin(t * 0.6) * 0.05)) * tilt + (mode === 'hero' ? 0.12 : 0.08);
    pivot.rotation.z = -cur.x * 0.1 * tilt;
    pivot.position.y = (reduce ? 0 : Math.sin(t * 1.1) * 0.1) - (mode === 'hero' ? scrollRot * 0.5 : 0);
    pivot.scale.setScalar(0.6 + 0.4 * e);

    anim.rings.forEach((r, i) => { r.rotation.z = t * [0.5, -0.35, 0.8][i]; });
    anim.sats.forEach(([s, rad, sp]) => s.position.set(Math.cos(t * sp) * rad, Math.sin(t * sp) * rad, 0));
    extras.rotation.y = cur.x * 0.3; extras.rotation.x = cur.y * 0.12;
    extras.scale.setScalar(0.4 + 0.6 * e);
    if (anim.holo) anim.holo.uniforms.uTime.value = t;
    anim.canals.forEach((m) => { m.emissiveIntensity = 1.3 + Math.sin(t * 2.4) * 0.6; });
    if (anim.scan) { anim.scan.position.y = Math.sin(t * 0.9) * 1.6; anim.scan.material.opacity = 0.5 + 0.4 * Math.abs(Math.cos(t * 0.9)); }

    particles.rotation.y = t * 0.04; particles.rotation.x = cur.y * 0.08;
    camera.position.x += (cur.x * 0.5 - camera.position.x) * 0.04;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  tick();
}
