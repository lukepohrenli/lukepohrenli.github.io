import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

// ----- Projects: one list drives the walls, the list view and the detail view -----
const PROJECTS = [
  { id: 'fpo', title: 'Fab Parts Ordering', kind: 'Full-stack · Aulick Industries', year: '',
    desc: 'A full-stack web app for ordering fabricated parts, built as a capstone and internship project.',
    tags: [], img: 'images/projects/fpo.jpg', link: '#' },
  { id: 'cleardollar', title: 'ClearDollar', kind: 'Full-stack · Client work', year: '2025',
    desc: 'A web application built with React, TypeScript, C#, .NET and SQL Server.',
    tags: ['React', 'TypeScript', 'C#', '.NET', 'SQL Server'], img: 'images/projects/clear-dollar.jpg', link: '#' },
  { id: 'nichi', title: 'Nichi Electric', kind: 'Website · Nichi Electric', year: '2026',
    desc: 'A dark, scroll-driven site for a lighting consultancy in Kuala Lumpur, with a colour-temperature guide and English, Malay and Chinese versions.',
    tags: ['GSAP', 'Lenis', 'Multilingual'], img: 'images/projects/nichi-electric.jpg', link: '#' }
];
const N = PROJECTS.length;

// ----- Geometry of the curved gallery -----
const R = 12;            // wall radius
const WALL_H = 4.2;      // ceiling height
const EYE = 1.6;         // eye height
const CAM_R = 6.5;       // camera path radius, inside the wall
const ARC_START = -1.4, ARC_LEN = 2.8;

// Stations along the arc: intro, one per project, contact
const SPACING = Math.min(0.45, 1.6 / Math.max(1, N - 1));
const projA = PROJECTS.map((_, i) => (i - (N - 1) / 2) * SPACING);
const STATIONS = [-0.95, ...projA, 0.95];
const S = STATIONS.length;
const T_STATIONS = STATIONS.map((_, k) => k / (S - 1));
const STATION_Y = STATIONS.map((_, k) => (k === 0 ? 2.45 : k === S - 1 ? 2.0 : EYE + 0.2));

const body = document.body;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function pos(a, r, y) { return new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)); }
function pad(n) { return String(n).padStart(2, '0'); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

// ----- Renderer, scene, camera -----
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030304);
scene.fog = new THREE.Fog(0x030304, 9, 26);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);

scene.add(new THREE.HemisphereLight(0x222228, 0x000000, 0.15));

// Curved dark wall (inside of a half cylinder) and ceiling
const wall = new THREE.Mesh(
  new THREE.CylinderGeometry(R, R, WALL_H, 128, 1, true, ARC_START, ARC_LEN),
  new THREE.MeshStandardMaterial({ color: 0x17171a, roughness: 0.92, side: THREE.BackSide })
);
wall.position.y = WALL_H / 2;
scene.add(wall);

const ceiling = new THREE.Mesh(
  new THREE.CircleGeometry(R, 128),
  new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 1, side: THREE.DoubleSide })
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = WALL_H;
scene.add(ceiling);

// Polished floor: a mirror, tinted dark, with a soft black layer on top to take the edge off the reflections
const pr = renderer.getPixelRatio();
const floor = new Reflector(new THREE.CircleGeometry(R, 128), {
  clipBias: 0.003,
  textureWidth: window.innerWidth * pr,
  textureHeight: window.innerHeight * pr,
  color: 0x2a2a2e
});
floor.rotation.x = -Math.PI / 2;
scene.add(floor);
const floorVeil = new THREE.Mesh(
  new THREE.CircleGeometry(R, 128),
  new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })
);
floorVeil.rotation.x = -Math.PI / 2;
floorVeil.position.y = 0.002;
scene.add(floorVeil);

// ----- Textures -----
const loader = new THREE.TextureLoader();
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function fallbackArt(title) {
  return canvasTexture(1024, 640, (g, w, h) => {
    g.fillStyle = '#15161a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9a45c'; g.font = '48px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(title, w / 2, h / 2);
  });
}

// ----- Works on the wall -----
const pictures = [];   // raycast targets
const frames = [];     // groups, one per project
const stationLights = [];

PROJECTS.forEach((p, i) => {
  const a = projA[i];
  const group = new THREE.Group();
  group.position.copy(pos(a, R - 0.05, EYE + 0.2));
  group.lookAt(0, EYE + 0.2, 0);

  const mat = new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.6 });
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), mat);
  pic.userData.index = i;
  pictures.push(pic);

  const border = new THREE.Mesh(
    new THREE.PlaneGeometry(3.42, 2.22),
    new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.4 })
  );
  border.position.z = -0.02;

  const plateTex = canvasTexture(1024, 96, (g, w, h) => {
    g.fillStyle = '#d8d2c6'; g.font = '500 40px Arial, sans-serif'; g.textBaseline = 'middle';
    g.fillText(p.title.toUpperCase(), 8, h / 2);
    g.fillStyle = '#8a867c'; g.font = '400 30px Arial, sans-serif'; g.textAlign = 'right';
    g.fillText(p.kind.toUpperCase(), w - 8, h / 2);
  });
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.3),
    new THREE.MeshBasicMaterial({ map: plateTex, transparent: true, toneMapped: false })
  );
  plate.position.set(0, -1.32, 0);

  group.add(border, pic, plate);
  scene.add(group);
  frames.push(group);

  loader.load(
    p.img,
    (tex) => { tex.colorSpace = THREE.SRGBColorSpace; mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true; },
    undefined,
    () => { mat.map = fallbackArt(p.title); mat.color.set(0xffffff); mat.needsUpdate = true; }
  );
});

// ----- Intro: the name on the wall -----
const ledTex = canvasTexture(2048, 640, (g, w, h) => {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff0d6';
  g.font = '300 230px "Helvetica Neue", Arial, sans-serif';
  g.shadowColor = 'rgba(255, 205, 140, 0.6)'; g.shadowBlur = 28;
  g.fillText('LUKE POH', w / 2, h * 0.42);
  g.shadowBlur = 0;
  g.fillStyle = '#c9a45c';
  g.font = '400 56px Arial, sans-serif';
  g.fillText('PERSONAL PORTFOLIO', w / 2, h * 0.8);
});
const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
const led = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.0), ledMat);
led.position.copy(pos(STATIONS[0], R - 0.06, STATION_Y[0]));
led.lookAt(0, STATION_Y[0], 0);
scene.add(led);

// ----- Contact at the far end -----
const contactTex = canvasTexture(2048, 640, (g, w, h) => {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#eee8dc'; g.font = '400 200px Georgia, serif';
  g.fillText("Let's talk", w / 2, h * 0.42);
  g.fillStyle = '#c9a45c'; g.font = '400 56px Arial, sans-serif';
  g.fillText('TAP TO WRITE', w / 2, h * 0.8);
});
const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
const contactPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.0), contactMat);
contactPlane.position.copy(pos(STATIONS[S - 1], R - 0.06, STATION_Y[S - 1]));
contactPlane.lookAt(0, STATION_Y[S - 1], 0);
contactPlane.userData.action = 'contact';
pictures.push(contactPlane);
scene.add(contactPlane);

// ----- Recessed downlight above every station -----
function addStationLight(k, a, aimY) {
  const sr = R - 2.8;
  const spot = new THREE.SpotLight(0xffe9cf, 0, 18, 0.42, 0.8, 1.6);
  spot.position.copy(pos(a, sr, WALL_H - 0.06));
  const target = new THREE.Object3D();
  target.position.copy(pos(a, R - 0.1, aimY));
  scene.add(target);
  spot.target = target;
  scene.add(spot);

  const can = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.08, 20),
    new THREE.MeshStandardMaterial({ color: 0x0d0c0b, roughness: 0.6 })
  );
  can.position.copy(pos(a, sr, WALL_H - 0.04));
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff0dc, transparent: true, opacity: 0, toneMapped: false });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), lensMat);
  lens.rotation.x = Math.PI / 2;
  lens.position.copy(pos(a, sr, WALL_H - 0.085));
  scene.add(can, lens);

  stationLights[k] = { spot, lensMat, level: 14 };
}
STATIONS.forEach((a, k) => addStationLight(k, a, STATION_Y[k]));

// ----- Hanging warm bulb at the entrance -----
const bulbGroup = new THREE.Group();
const bulbPos = pos(STATIONS[0], 8.6, 0);
bulbGroup.position.copy(bulbPos);
const cord = new THREE.Mesh(
  new THREE.CylinderGeometry(0.01, 0.01, WALL_H - 3.0, 6),
  new THREE.MeshStandardMaterial({ color: 0x111111 })
);
cord.position.y = 3.0 + (WALL_H - 3.0) / 2;
const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffa64d, emissiveIntensity: 0 });
const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), bulbMat);
bulbMesh.position.y = 3.0;
bulbGroup.add(cord, bulbMesh);
scene.add(bulbGroup);
const bulbLight = new THREE.PointLight(0xffb366, 0, 7, 2);
bulbLight.position.copy(bulbPos).setY(3.0);
scene.add(bulbLight);

// ----- Camera: two splines, one for position and one for the look target -----
const camCurve = new THREE.CatmullRomCurve3(STATIONS.map((a) => pos(a, CAM_R, EYE)), false, 'centripetal');
const lookCurve = new THREE.CatmullRomCurve3(STATIONS.map((a, k) => pos(a, R, STATION_Y[k])), false, 'centripetal');

let progressTarget = 0;   // set by ScrollTrigger
let smooth = 0;           // eased progress
let started = false;
let zoomActive = false;
let openedFrom = null;
const zoomObj = { px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 };
const tmpPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();
const lastLook = new THREE.Vector3();

function applyCamera() {
  if (zoomActive) {
    tmpPos.set(zoomObj.px, zoomObj.py, zoomObj.pz);
    tmpLook.set(zoomObj.lx, zoomObj.ly, zoomObj.lz);
  } else {
    camCurve.getPoint(smooth, tmpPos);
    lookCurve.getPoint(smooth, tmpLook);
  }
  camera.position.copy(tmpPos);
  camera.lookAt(tmpLook);
  lastLook.copy(tmpLook);
}

// ----- Smooth scroll (Lenis) and ScrollTrigger -----
let lenis = null;
if (window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.stop();
}

const track = document.getElementById('track');
track.style.height = ((S - 1) * 100 + 100) + 'vh';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.create({
  trigger: track,
  start: 'top top',
  end: 'bottom bottom',
  scrub: 1,
  snap: { snapTo: T_STATIONS, duration: { min: 0.3, max: 0.9 }, delay: 0.05, ease: 'power2.inOut' },
  onUpdate: (self) => { progressTarget = self.progress; }
});
if (lenis) lenis.on('scroll', ScrollTrigger.update);

const counterEl = document.getElementById('cur');
document.getElementById('total').textContent = pad(S);

gsap.ticker.add((time) => {
  if (lenis) lenis.raf(time * 1000);
  smooth += (progressTarget - smooth) * 0.1;
  applyCamera();
  const idx = clamp(Math.round(smooth * (S - 1)), 0, S - 1);
  counterEl.textContent = pad(idx + 1);
  renderer.render(scene, camera);
});
gsap.ticker.lagSmoothing(0);

// ----- Zoom into a work, and back to the track -----
function zoomTo(i) {
  const g = frames[i];
  const p = g.position.clone();
  const inward = new THREE.Vector3(-p.x, 0, -p.z).normalize();
  const cp = p.clone().addScaledVector(inward, 2.6);
  cp.y = p.y;
  zoomObj.px = camera.position.x; zoomObj.py = camera.position.y; zoomObj.pz = camera.position.z;
  zoomObj.lx = lastLook.x; zoomObj.ly = lastLook.y; zoomObj.lz = lastLook.z;
  zoomActive = true;
  if (lenis) lenis.stop();
  gsap.to(zoomObj, {
    px: cp.x, py: cp.y, pz: cp.z, lx: p.x, ly: p.y, lz: p.z,
    duration: 1.2, ease: 'power3.inOut',
    onComplete: () => openDetail(i, 'gallery')
  });
}

function returnToTrack(done) {
  camCurve.getPoint(smooth, tmpPos);
  lookCurve.getPoint(smooth, tmpLook);
  gsap.to(zoomObj, {
    px: tmpPos.x, py: tmpPos.y, pz: tmpPos.z, lx: tmpLook.x, ly: tmpLook.y, lz: tmpLook.z,
    duration: 1.0, ease: 'power3.inOut',
    onComplete: () => { zoomActive = false; if (lenis) lenis.start(); if (done) done(); }
  });
}

// ----- Overlays: detail, list view, contact -----
const detailEl = document.getElementById('detail');
const detImg = document.getElementById('det-img');
const workList = document.getElementById('work-list');
let detailIndex = -1;

workList.innerHTML = PROJECTS.map((p, i) =>
  '<li><button type="button" data-open="' + i + '"><span class="n">' + pad(i + 1) + '</span>' +
  '<span class="t">' + esc(p.title) + '</span><span class="k">' + esc(p.kind) + '</span>' +
  '<span class="y">' + esc(p.year) + '</span></button></li>'
).join('');

function openDetail(i, from) {
  detailIndex = (i + N) % N;
  openedFrom = from;
  const p = PROJECTS[detailIndex];
  detImg.style.visibility = '';
  detImg.src = p.img;
  detImg.alt = p.title;
  detImg.onerror = () => { detImg.style.visibility = 'hidden'; };
  document.getElementById('det-num').textContent = pad(detailIndex + 1) + ' / ' + pad(N);
  document.getElementById('det-title').textContent = p.title;
  document.getElementById('det-kind').textContent = p.kind + (p.year ? ' · ' + p.year : '');
  document.getElementById('det-desc').textContent = p.desc;
  document.getElementById('det-tags').innerHTML = p.tags.map((t) => '<li>' + esc(t) + '</li>').join('');
  document.getElementById('det-link').setAttribute('href', p.link);
  body.classList.add('detail-open');
}

function closeDetail() {
  if (detailIndex < 0) return;
  const from = openedFrom;
  detailIndex = -1;
  body.classList.remove('detail-open');
  if (from === 'gallery') {
    returnToTrack();
  } else if (from === 'list') {
    body.classList.add('list-on');
  }
  openedFrom = null;
}

function openList() {
  body.classList.add('list-on');
  if (lenis) lenis.stop();
}
function openContact() {
  body.classList.add('contact-on');
  if (lenis) lenis.stop();
}
function backToGallery() {
  if (detailIndex >= 0) { body.classList.remove('detail-open'); detailIndex = -1; }
  body.classList.remove('list-on', 'contact-on');
  if (!zoomActive && lenis) lenis.start();
}

document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]');
  if (open) {
    e.preventDefault();
    const from = body.classList.contains('list-on') ? 'list' : 'gallery';
    openDetail(parseInt(open.getAttribute('data-open'), 10), from);
    return;
  }
  const step = e.target.closest('[data-step]');
  if (step && detailIndex >= 0) {
    openDetail(detailIndex + parseInt(step.getAttribute('data-step'), 10), openedFrom);
    return;
  }
  const act = e.target.closest('[data-action]');
  if (act) {
    e.preventDefault();
    const a = act.getAttribute('data-action');
    if (a === 'close') closeDetail();
    else if (a === 'list') openList();
    else if (a === 'contact') openContact();
    else if (a === 'gallery') { closeDetail(); backToGallery(); }
  }
});

// Click a work in the room to zoom into it
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
canvas.addEventListener('pointermove', (e) => {
  if (!started || zoomActive || detailIndex >= 0) return;
  const rect = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  canvas.style.cursor = ray.intersectObjects(pictures, false).length ? 'pointer' : 'default';
});
canvas.addEventListener('click', (e) => {
  if (!started || zoomActive || detailIndex >= 0 || body.classList.contains('list-on') || body.classList.contains('contact-on')) return;
  const rect = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(pictures, false)[0];
  if (!hit) return;
  if (hit.object.userData.action === 'contact') openContact();
  else zoomTo(hit.object.userData.index);
});

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (detailIndex >= 0) closeDetail();
  else backToGallery();
});

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

// ----- Hyperspace jump (2D canvas, as before) -----
const warpCanvas = document.getElementById('warp');
const flash = document.getElementById('flash');
function warp(duration, done) {
  const c = warpCanvas;
  const ctx = c.getContext('2d');
  const stars = [];
  function size() { c.width = window.innerWidth; c.height = window.innerHeight; }
  size();
  window.addEventListener('resize', size);
  c.classList.add('show');
  for (let i = 0; i < 500; i++) {
    stars.push({ a: Math.random() * Math.PI * 2, d: Math.random() * 60, v: 0.4 + Math.random() * 0.8, w: 0.5 + Math.random() });
  }
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, c.width, c.height);
  const start = performance.now();
  function frame(now) {
    const t = Math.min((now - start) / duration, 1);
    const boost = 1 + Math.pow(t, 3) * 40;
    const cx = c.width / 2, cy = c.height / 2;
    const maxD = Math.hypot(cx, cy);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, c.width, c.height);
    for (let k = 0; k < stars.length; k++) {
      const s = stars[k];
      const d0 = s.d;
      s.d += s.v * boost * (s.d * 0.02 + 1);
      if (s.d > maxD) { s.a = Math.random() * Math.PI * 2; s.d = Math.random() * 40; continue; }
      const cos = Math.cos(s.a), sin = Math.sin(s.a);
      ctx.strokeStyle = 'rgba(200, 225, 255, ' + Math.min(1, s.d / maxD + 0.3) + ')';
      ctx.lineWidth = s.w * (1 + t * 2);
      ctx.beginPath();
      ctx.moveTo(cx + cos * d0, cy + sin * d0);
      ctx.lineTo(cx + cos * s.d, cy + sin * s.d);
      ctx.stroke();
    }
    if (t < 1) requestAnimationFrame(frame);
    else {
      c.classList.remove('show');
      window.removeEventListener('resize', size);
      done();
    }
  }
  requestAnimationFrame(frame);
}

// ----- Entrance: bulb flickers, downlights come on one by one, the name lights up -----
function finishEntrance() {
  started = true;
  body.classList.add('open');
  if (lenis) lenis.start();
}

function runEntrance() {
  const tl = gsap.timeline({ onComplete: finishEntrance });
  [0, 0.9, 0.1, 0.85, 0.2, 0.95, 0.35, 1].forEach((v, i) => {
    tl.to(bulbLight, { intensity: v * 1.6, duration: 0.09 }, i * 0.09);
  });
  tl.to(bulbMat, { emissiveIntensity: 1.2, duration: 0.3 }, 0.8);
  stationLights.forEach((L, k) => {
    const at = 1.4 + k * 0.4;
    tl.to(L.spot, { intensity: L.level, duration: 0.8, ease: 'power1.out' }, at);
    tl.to(L.lensMat, { opacity: 1, duration: 0.5 }, at);
  });
  tl.to(ledMat, { opacity: 1, duration: 1.6, ease: 'power1.out' }, 1.9);
  tl.to(bulbLight, { intensity: 0, duration: 1.2 }, 1.4 + S * 0.4);
  tl.to(bulbMat, { emissiveIntensity: 0.25, duration: 1.2 }, 1.4 + S * 0.4);
  tl.to(contactMat, { opacity: 0, duration: 0.01 }, 0);
}

function setFinalLights() {
  stationLights.forEach((L) => { L.spot.intensity = L.level; L.lensMat.opacity = 1; });
  ledMat.opacity = 1;
  bulbMat.emissiveIntensity = 0.25;
}

// Contact plane lights with the rest, once the walk starts
contactMat.opacity = 1;

const intro = document.getElementById('intro');
const typed = document.getElementById('typed');
const TEXT = "Welcome Visitor, This is Luke Poh's personal portfolio";
let typingDone = false, fastForward = false;

if (reduceMotion) {
  typed.textContent = TEXT;
  intro.classList.add('ready');
  typingDone = true;
} else {
  const words = TEXT.split(' ');
  let wi = 0, ci = 0, out = '';
  const tick = () => {
    if (wi >= words.length) { typingDone = true; intro.classList.add('ready'); return; }
    const w = words[wi];
    if (ci < w.length) {
      out += w.charAt(ci); ci++;
      typed.textContent = out;
      setTimeout(tick, fastForward ? 25 : 130);
    } else {
      const pauseAfter = !fastForward && w.charAt(w.length - 1) === ',';
      wi++; ci = 0;
      if (wi < words.length) out += ' ';
      typed.textContent = out;
      setTimeout(tick, pauseAfter ? 1400 : (fastForward ? 0 : 110));
    }
  };
  setTimeout(tick, 700);
}

function startEntrance() {
  if (started || intro.classList.contains('warping')) return;
  intro.classList.add('warping');
  if (reduceMotion) {
    intro.classList.add('gone');
    body.classList.add('room-on');
    setFinalLights();
    finishEntrance();
    return;
  }
  warp(2800, () => {
    flash.classList.add('on');
    setTimeout(() => flash.classList.remove('on'), 60);
    intro.classList.add('gone');
    body.classList.add('room-on');
    runEntrance();
  });
}

function onActivate() {
  if (!typingDone) { fastForward = true; return; }
  startEntrance();
}
intro.addEventListener('click', onActivate);
intro.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onActivate(); }
});

// Before entering, the room is dark: spots and the name start off
stationLights.forEach((L) => { L.spot.intensity = 0; });
