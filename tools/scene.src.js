// 3D for the site, built with three.js. Bundle: npx esbuild tools/scene.src.js --bundle --minify --format=esm --outfile=scene.js
import {
  WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Color, Fog, Group, Mesh, InstancedMesh, Object3D, PlaneGeometry, BoxGeometry,
  SphereGeometry, ShapeGeometry, Shape, BufferGeometry, LineBasicMaterial, LineSegments, Vector3, Vector2, MeshBasicMaterial, MeshLambertMaterial,
  ShaderMaterial, HemisphereLight, DirectionalLight, CanvasTexture, Texture, TextureLoader, SRGBColorSpace, RepeatWrapping, BackSide, DoubleSide,
  LinearFilter, Raycaster, NoToneMapping, DynamicDrawUsage,
} from "three";

const still = matchMedia("(prefers-reduced-motion:reduce)");
const mix = (a, b, t) => a + (b - a) * t;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function paint(w, h, draw, repeat) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

/* One day on the line: top of the sky, middle, horizon, hills, fields, sun colour, sun height, light */
const DAY = [
  ["#2c2f74", "#c25f86", "#ffb98a", "#5b4a7c", "#5c6b52", "#ffd9a0", .07, 1.5],
  ["#1c5fa8", "#6db4e2", "#dff1f4", "#6f93a8", "#7fa35a", "#fff6d8", .34, 2.5],
  ["#24508f", "#e79a5a", "#ffd98a", "#7a6272", "#a08a46", "#fff0b0", .13, 2.1],
  ["#2a1c55", "#c4476a", "#ff9a5a", "#4b2f5e", "#5a4a4e", "#ffb45a", .03, 1.3],
  ["#070b26", "#1b2357", "#4a3f7c", "#141a40", "#1c2738", "#dfe6ff", .30, .65],
].map(p => [...p.slice(0, 6).map(c => new Color(c)), p[6], p[7]]);

export function hero(canvas, photos, onPick) {
  const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  gl.toneMapping = NoToneMapping;
  const scene = new Scene(), cam = new PerspectiveCamera(50, 1, .1, 700);
  scene.fog = new Fog("#ffffff", 34, 190);
  const hemi = new HemisphereLight("#ffffff", "#776655", 1.6), sun = new DirectionalLight("#ffffff", 2);
  sun.position.set(-30, 26, -40);
  scene.add(hemi, sun);

  const sky = new Mesh(new SphereGeometry(500, 32, 24), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new Color() }, b: { value: new Color() }, c: { value: new Color() }, s: { value: new Color() }, d: { value: new Vector3() }, n: { value: 0 } },
    vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform vec3 a,b,c,s,d;uniform float n;varying vec3 p;
      float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec3 v=normalize(p);float y=max(v.y,0.);
        vec3 k=mix(c,b,smoothstep(0.,.2,y));k=mix(k,a,smoothstep(.14,.62,y));
        float g=max(dot(v,normalize(d)),0.);
        k+=s*(pow(g,900.)*.0+smoothstep(.9990,.9994,g))*1.;k=mix(k,s,pow(g,28.)*.38);
        vec2 q=floor(v.xy*vec2(260.)+v.z*90.);float r=step(.9965,h(q));k+=r*n*smoothstep(.08,.4,y)*.8;
        gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(sky);

  const hills = [[-250, 34, .012, 11], [-205, 22, .019, 29], [-170, 12, .031, 53]].map(([z, h, f, o]) => {
    const s = new Shape();
    s.moveTo(-420, -10);
    for (let x = -420; x <= 420; x += 6) s.lineTo(x, h * (.42 + .3 * Math.sin(x * f + o) + .2 * Math.sin(x * f * 2.7 + o * 2) + .1 * Math.sin(x * f * 6.1)));
    s.lineTo(420, -10);
    const m = new Mesh(new ShapeGeometry(s), new MeshBasicMaterial({ fog: false }));
    m.position.z = z;
    scene.add(m);
    return m;
  });

  const field = paint(512, 512, (g, w, h) => {
    g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${rnd() > .5 ? "255,255,240" : "70,80,60"},${.05 + rnd() * .16})`; g.fillRect(rnd() * w, rnd() * h, 60 + rnd() * 190, 30 + rnd() * 120); }
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${rnd() > .5 ? "255,255,230" : "30,40,25"},.16)`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 2 + rnd() * 5); }
  }, [26, 20]);
  const ground = new Mesh(new PlaneGeometry(620, 480), new MeshLambertMaterial({ map: field }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.28, -200);
  scene.add(ground);

  const stones = paint(256, 256, (g, w, h) => {
    g.fillStyle = "#8d8781"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const v = 90 + rnd() * 130 | 0; g.fillStyle = `rgb(${v},${v - 5},${v - 12})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 3.5, 1.5 + rnd() * 2.5, rnd() * 3, 0, 7); g.fill(); }
  }, [2, 90]);
  const bed = new Mesh(new PlaneGeometry(5.4, 300), new MeshLambertMaterial({ map: stones }));
  bed.rotation.x = -Math.PI / 2; bed.position.set(0, -.12, -138);
  scene.add(bed);

  const o = new Object3D();
  const STEP = 1.15, ties = new InstancedMesh(new BoxGeometry(2.9, .16, .34), new MeshLambertMaterial({ color: "#9a9186" }), 130);
  scene.add(ties);
  const steel = new MeshLambertMaterial({ color: "#8c8f96", emissive: "#333333" });
  for (const x of [-.86, .86]) {
    const foot = new Mesh(new BoxGeometry(.2, .05, 300), new MeshLambertMaterial({ color: "#5d4a40" })), head = new Mesh(new BoxGeometry(.085, .17, 300), steel);
    foot.position.set(x, .06, -138); head.position.set(x, .15, -138);
    scene.add(foot, head);
  }

  /* overhead line */
  const GAP = 24, MASTS = 9, poleMat = new MeshLambertMaterial({ color: "#59616d" });
  const poles = new InstancedMesh(new BoxGeometry(.2, 7.6, .2), poleMat, MASTS), arms = new InstancedMesh(new BoxGeometry(3.3, .09, .09), poleMat, MASTS), stays = new InstancedMesh(new BoxGeometry(3.4, .06, .06), poleMat, MASTS);
  scene.add(poles, arms, stays);
  const wire = [];
  for (let m = 0; m < MASTS + 1; m++) for (let k = 0; k < 12; k++) {
    const z = t => -(m * GAP + t * GAP), sag = t => 6.75 - .75 * 4 * t * (1 - t), t0 = k / 12, t1 = (k + 1) / 12;
    wire.push(new Vector3(0, sag(t0), z(t0)), new Vector3(0, sag(t1), z(t1)), new Vector3(0, 5.75, z(t0)), new Vector3(0, 5.75, z(t1)));
    if (k % 3 === 0) wire.push(new Vector3(0, sag(t0), z(t0)), new Vector3(0, 5.75, z(t0)));
  }
  const wires = new LineSegments(new BufferGeometry().setFromPoints(wire), new LineBasicMaterial({ color: "#2b3140", transparent: true, opacity: .75 }));
  scene.add(wires);

  /* palms and bushes as cut-outs */
  const palmTex = paint(256, 512, (g) => {
    g.translate(128, 0); g.strokeStyle = "#fff"; g.lineCap = "round";
    g.lineWidth = 9; g.beginPath(); g.moveTo(-14, 512); g.quadraticCurveTo(-18, 300, 6, 120); g.stroke();
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI * (.02 + i / 12 * .96), L = 104 + 18 * Math.sin(i * 2.3), ex = 6 + Math.cos(a) * L, ey = 118 + Math.sin(a) * L * .72 + 38 + Math.abs(Math.cos(a)) * 34, mx = 6 + Math.cos(a) * L * .55, my = 112 + Math.sin(a) * L * .95;
      for (let t = 0; t <= 1; t += .05) {
        const x = (1 - t) ** 2 * 6 + 2 * t * (1 - t) * mx + t * t * ex, y = (1 - t) ** 2 * 118 + 2 * t * (1 - t) * my + t * t * ey, l = 26 * Math.sin(Math.PI * Math.min(1, t * .9 + .1));
        g.lineWidth = 3.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + l); g.moveTo(x, y); g.lineTo(x - 5, y + l * .8); g.stroke();
      }
    }
  });
  const bushTex = paint(256, 128, g => { g.fillStyle = "#fff"; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(20 + rnd() * 216, 128 - rnd() * rnd() * 88, 10 + rnd() * 20, 0, 7); g.fill(); } });
  const LONG = 190;
  const plants = [[palmTex, 44, 5, 10, 11, 62], [bushTex, 70, 3.4, 1.7, 6, 58]].map(([map, n, w, h, x0, x1]) => {
    const g = new PlaneGeometry(w, h); g.translate(0, h / 2 - .35, 0);
    const mesh = new InstancedMesh(g, new MeshLambertMaterial({ map, alphaTest: .4, side: DoubleSide }), n);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    scene.add(mesh);
    return { mesh, spots: Array.from({ length: n }, () => ({ x: (rnd() > .5 ? 1 : -1) * mix(x0, x1, rnd() ** 1.5), z: rnd() * LONG, s: .7 + rnd() * .75, f: rnd() > .5 ? 1 : -1 })) };
  });

  /* hoardings with the real photographs */
  const loader = new TextureLoader(), frame = new MeshLambertMaterial({ color: "#f4f6f9" }), back = new MeshLambertMaterial({ color: "#1b3a78" }), leg = new MeshLambertMaterial({ color: "#39424f" });
  const shade = paint(128, 64, g => { const r = g.createRadialGradient(64, 32, 2, 64, 32, 62); r.addColorStop(0, "rgba(0,0,0,.55)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.setTransform(1, 0, 0, .5, 0, 16); g.fillStyle = r; g.fillRect(0, -32, 128, 128); });
  const BOARDS = 7, SPACE = 21, boards = [];
  let turn = 0;
  function dress(b) {
    const p = photos[turn++ % photos.length], w = p.wide ? 7 : 4.1, h = p.wide ? 4.13 : 4.84;
    b.id = p.id;
    b.face.scale.set(w, h, 1); b.rim.scale.set(w + .3, h + .3, .16); b.rear.scale.set(w + .5, h + .5, .1);
    b.group.position.x = b.side * (p.wide ? 8.4 : 6.9);
    b.face.position.y = b.rim.position.y = b.rear.position.y = 1.5 + h / 2;
    b.legs.forEach((l, i) => l.position.set((i ? 1 : -1) * w * .3, .7, -.08));
    b.pad.scale.set(w + 2, 3, 1);
    b.face.material.map?.dispose();
    b.face.material.map = null; b.face.material.color.set("#9fb0c8"); b.face.material.needsUpdate = true;
    loader.load(p.src, t => {
      if (b.id !== p.id) return t.dispose();
      t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
      b.face.material.map = t; b.face.material.color.set("#ffffff"); b.face.material.needsUpdate = true;
      if (still.matches) draw();
    });
  }
  const unit = new BoxGeometry(1, 1, 1), flat = new PlaneGeometry(1, 1);
  for (let i = 0; i < BOARDS; i++) {
    const g = new Group(), b = { group: g, side: i % 2 ? 1 : -1, legs: [] };
    b.face = new Mesh(flat, new MeshBasicMaterial({ color: "#9fb0c8" })); b.face.position.z = .1; b.face.userData = b;
    b.rim = new Mesh(unit, frame); b.rear = new Mesh(unit, back); b.rear.position.z = -.12;
    b.pad = new Mesh(flat, new MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })); b.pad.rotation.x = -Math.PI / 2; b.pad.position.y = -.22;
    for (let k = 0; k < 2; k++) { const l = new Mesh(unit, leg); l.scale.set(.2, 2.6, .2); b.legs.push(l); g.add(l); }
    g.add(b.face, b.rim, b.rear, b.pad);
    g.position.z = -14 - i * SPACE; g.rotation.y = -b.side * .3;
    scene.add(g); boards.push(b); dress(b);
  }

  const now = DAY[0].map(v => v.isColor ? v.clone() : v);
  function light(t) {
    const i = Math.floor(t) % DAY.length, a = DAY[i], b = DAY[(i + 1) % DAY.length], r = t % 1, k = r < .45 ? 0 : (r - .45) / .55, e = k * k * (3 - 2 * k);
    for (let j = 0; j < 6; j++) now[j].copy(a[j]).lerp(b[j], e);
    now[6] = mix(a[6], b[6], e); now[7] = mix(a[7], b[7], e);
    const u = sky.material.uniforms;
    u.a.value.copy(now[0]); u.b.value.copy(now[1]); u.c.value.copy(now[2]); u.s.value.copy(now[5]);
    u.d.value.set(.22, now[6], -1); u.n.value = Math.max(0, 1 - now[7]) * 2.2;
    scene.fog.color.copy(now[2]);
    hills.forEach((h, n) => h.material.color.copy(now[3]).lerp(now[2], .62 - n * .24));
    ground.material.color.copy(now[4]).multiplyScalar(1.15);
    hemi.color.copy(now[2]); hemi.intensity = now[7]; sun.color.copy(now[5]); sun.intensity = now[7] * 1.1;
    steel.emissive.copy(now[2]).multiplyScalar(.32);
    plants[0].mesh.material.color.copy(now[3]).lerp(now[4], .55).multiplyScalar(.72);
    plants[1].mesh.material.color.copy(now[4]).multiplyScalar(.85);
  }

  let gone = 0, speed = 9, push = 0, px = 0, py = 0, cx = 0, cy = 0, day = .1, last = 0, raf = 0, seen = true, w = 0, h = 0, sharp = 0, slow = 0, n = 0;
  function place() {
    const s = gone % STEP;
    for (let i = 0; i < ties.count; i++) { o.position.set(0, -.02, 8 - i * STEP + s); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); ties.setMatrixAt(i, o.matrix); }
    ties.instanceMatrix.needsUpdate = true;
    const m = gone % GAP;
    for (let i = 0; i < MASTS; i++) {
      const z = 12 - i * GAP + m;
      o.rotation.set(0, 0, 0); o.position.set(3.1, 3.5, z); o.updateMatrix(); poles.setMatrixAt(i, o.matrix);
      o.position.set(1.55, 5.85, z); o.updateMatrix(); arms.setMatrixAt(i, o.matrix);
      o.position.set(1.5, 6.4, z); o.rotation.z = -.17; o.updateMatrix(); stays.setMatrixAt(i, o.matrix);
    }
    poles.instanceMatrix.needsUpdate = arms.instanceMatrix.needsUpdate = stays.instanceMatrix.needsUpdate = true;
    wires.position.z = 12 + m;
    plants.forEach(({ mesh, spots }) => {
      spots.forEach((p, i) => { o.position.set(p.x, 0, 14 - ((p.z - gone) % LONG + LONG) % LONG); o.rotation.set(0, 0, 0); o.scale.set(p.s * p.f, p.s, p.s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
      mesh.instanceMatrix.needsUpdate = true;
    });
    stones.offset.y = gone * 90 / 300; field.offset.y = gone * 20 / 480;
  }
  function draw() { gl.render(scene, cam); }
  function frameLoop(t) {
    raf = 0;
    const ms = t - last, dt = Math.min(.05, ms / 1000 || .016); last = t;
    /* Slow phone: draw fewer pixels, and in the worst case stop on a still picture */
    if (ms < 400) { slow += ms; if (++n === 45) { if (slow / n > 26) { if (sharp > 1) { sharp = Math.max(1, sharp * .72); gl.setPixelRatio(sharp); gl.setSize(w, h, false); } else if (slow / n > 90) { light(day); place(); draw(); return; } } n = slow = 0; } }
    push *= Math.exp(-dt * 2.2);
    speed = mix(speed, 9 + Math.min(34, push), 1 - Math.exp(-dt * 3));
    const d = speed * dt; gone += d; day += dt / 11;
    boards.forEach(b => { b.group.position.z += d; if (b.group.position.z > 9) { b.group.position.z -= BOARDS * SPACE; dress(b); } });
    cx = mix(cx, px, 1 - Math.exp(-dt * 3)); cy = mix(cy, py, 1 - Math.exp(-dt * 3));
    cam.position.set(cx * 1.1 + Math.sin(t / 1700) * .05, 3.5 - cy * .5 + Math.sin(t / 95) * .006 * speed / 9, 8);
    cam.lookAt(cx * 5, 4.3 - cy * 1.2, -40);
    cam.rotation.z += Math.sin(t / 1300) * .003;
    light(day); place(); draw();
    run();
  }
  function run() { if (!raf && seen && !document.hidden && !still.matches) raf = requestAnimationFrame(frameLoop); }
  function size() {
    const r = canvas.parentNode.getBoundingClientRect();
    if (r.width === w && Math.abs(r.height - h) < 2) return;
    w = r.width; h = r.height;
    sharp ||= Math.min(devicePixelRatio, w < 700 ? 2 : 1.75);
    gl.setPixelRatio(sharp); gl.setSize(w, h, false);
    cam.aspect = w / h; cam.fov = w < h ? 66 : 48; cam.updateProjectionMatrix();
    if (still.matches) draw();
  }
  cam.position.set(0, 3.5, 8); cam.lookAt(0, 4.3, -40);
  size(); light(day); place(); draw(); run();
  new ResizeObserver(size).observe(canvas.parentNode);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = performance.now(); run(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { last = performance.now(); run(); });
  still.addEventListener("change", run);
  let sy = scrollY;
  addEventListener("scroll", () => { push += Math.abs(scrollY - sy) * .09; sy = scrollY; }, { passive: true });
  const ray = new Raycaster(), at = new Vector2(), zone = canvas.parentNode;
  const hit = e => { const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(at, cam); return ray.intersectObjects(boards.map(b => b.face))[0]?.object.userData; };
  zone.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const r = canvas.getBoundingClientRect(); px = (e.clientX - r.left) / r.width * 2 - 1; py = (e.clientY - r.top) / r.height * 2 - 1; canvas.style.cursor = hit(e) ? "pointer" : ""; });
  zone.addEventListener("pointerleave", () => { px = py = 0; });
  canvas.addEventListener("click", e => { const b = hit(e); if (b) onPick(b.id); });
}

/* Photo change in the big view: the next picture rushes in like a passing window */
export function changer(canvas) {
  const gl = new WebGLRenderer({ canvas, alpha: true, antialias: false }), scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  gl.toneMapping = NoToneMapping;
  const mat = new ShaderMaterial({
    transparent: true, depthTest: false,
    uniforms: { A: { value: null }, B: { value: null }, a: { value: new Vector2() }, b: { value: new Vector2() }, p: { value: 0 }, v: { value: 0 }, d: { value: 1 } },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `uniform sampler2D A,B;uniform vec2 a,b;uniform float p,v,d;varying vec2 u;
      vec4 take(sampler2D t,vec2 s,vec2 q){vec2 c=(q-.5)/s+.5;vec2 i=step(vec2(0.),c)*step(c,vec2(1.));return texture2D(t,c)*i.x*i.y;}
      void main(){vec4 k=vec4(0.);
        for(int i=0;i<18;i++){float o=(float(i)/17.-.5)*v;float x=u.x*d+(d<0.?1.:0.)+p*1.12+o;
          vec2 q=vec2(d<0.?1.-x:x,u.y);
          k+=x<1.?take(A,a,q):x>1.12?take(B,b,vec2(d<0.?q.x+1.12:q.x-1.12,q.y)):vec4(0.);}
        k/=18.;gl_FragColor=vec4(k.rgb/max(k.a,.001),k.a);
        #include <colorspace_fragment>
      }`,
  });
  scene.add(new Mesh(new PlaneGeometry(2, 2), mat));
  let raf = 0, done = null;
  const tex = i => { const t = new Texture(i); t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
  const fit = (i, w, h) => { const k = Math.min(w / i.naturalWidth, h / i.naturalHeight); return new Vector2(i.naturalWidth * k / w, i.naturalHeight * k / h); };
  function stop() { cancelAnimationFrame(raf); raf = 0; canvas.style.visibility = "hidden"; const u = mat.uniforms; u.A.value?.dispose(); u.B.value?.dispose(); u.A.value = u.B.value = null; done?.(); done = null; }
  function play(from, to, dir, r, begin, after) {
    stop();
    const u = mat.uniforms;
    gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(r.width, r.height, false);
    Object.assign(canvas.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    u.A.value = tex(from); u.B.value = tex(to); u.a.value = fit(from, r.width, r.height); u.b.value = fit(to, r.width, r.height); u.d.value = dir;
    done = after;
    const MS = 620; let t0 = 0;
    const step = t => {
      t0 ||= t;
      const x = Math.min(1, (t - t0) / MS), e = x < .5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2, slope = x < .5 ? 32 * x ** 3 : 32 * (1 - x) ** 3;
      u.p.value = e; u.v.value = slope * .055;
      gl.render(scene, cam); if (canvas.style.visibility !== "visible") { canvas.style.visibility = "visible"; begin(); }
      if (x < 1) raf = requestAnimationFrame(step); else stop();
    };
    raf = requestAnimationFrame(step);
  }
  return { play, stop };
}
