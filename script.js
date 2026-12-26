import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ----- Projects: one list drives the wall, the list view and the detail view -----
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

// ----- Rotunda geometry -----
const R = 28;                 // wall radius
const WALL_H = 9;             // ceiling height
const CAM_Y = 2.4;            // camera height
const CAM_R = 26;             // camera track radius, inside the wall, close to the works
const FRAME_Y = 2.6;          // centre height of the works
const LIGHT_R = R - 3;        // ceiling track of the downlights
const STEP = 0.36;            // about 20.6 degrees between works
const TEXT_A = 0;             // the name and bio sit at angle 0
const START_A = -0.4;         // camera starts here, nearer the first works
const START_LOOK_A = 0.15;   // look toward the name and bio on the wall at angle 0
const WORK_A = PROJECTS.map((_, i) => STEP * (i + 1));
const CONTACT_A = STEP * (N + 1);

// Camera stations: entrance, one per work (face-on), contact
const CAM_A = [START_A, ...WORK_A, CONTACT_A];
const LOOK_A = [START_LOOK_A, ...WORK_A, CONTACT_A];
const LOOK_Y = CAM_A.map((_, k) => (k === 0 || k === CAM_A.length - 1 ? 2.6 : FRAME_Y));
const S = CAM_A.length;
const T_STATIONS = CAM_A.map((_, k) => k / (S - 1));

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
scene.fog = new THREE.Fog(0x030304, 14, 40);
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 120);
scene.add(new THREE.HemisphereLight(0xd8dee9, 0x1a1c20, 0.9));
scene.add(new THREE.AmbientLight(0xffffff, 0.25));

// Subtle concrete grain for the wall, used as a bump map
const grainCanvas = document.createElement('canvas');
grainCanvas.width = 256; grainCanvas.height = 256;
const grainCtx = grainCanvas.getContext('2d');
const grainData = grainCtx.createImageData(256, 256);
for (let p = 0; p < grainData.data.length; p += 4) {
  const v = 120 + Math.random() * 70;
  grainData.data[p] = v; grainData.data[p + 1] = v; grainData.data[p + 2] = v; grainData.data[p + 3] = 255;
}
grainCtx.putImageData(grainData, 0, 0);
const grainTex = new THREE.CanvasTexture(grainCanvas);
grainTex.wrapS = THREE.RepeatWrapping;
grainTex.wrapT = THREE.RepeatWrapping;
grainTex.repeat.set(14, 2);

// Circular rotunda: one continuous dark matte wall, no straight walls, no back wall
const wall = new THREE.Mesh(
  new THREE.CylinderGeometry(R, R, WALL_H, 160, 1, true),
  new THREE.MeshStandardMaterial({ color: 0x2a2d32, roughness: 0.85, metalness: 0.05, bumpMap: grainTex, bumpScale: 0.02, side: THREE.BackSide })
);
wall.position.y = WALL_H / 2;
scene.add(wall);

const ceiling = new THREE.Mesh(
  new THREE.CircleGeometry(R, 160),
  new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.95, side: THREE.DoubleSide })
);
ceiling.rotation.x = Math.PI / 2;
ceiling.position.y = WALL_H;
scene.add(ceiling);

// Dark soffit ring where the wall meets the ceiling, so the room feels enclosed
const soffit = new THREE.Mesh(
  new THREE.RingGeometry(R - 0.8, R, 160),
  new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.9, metalness: 0.05, side: THREE.DoubleSide })
);
soffit.rotation.x = Math.PI / 2;
soffit.position.y = WALL_H - 0.02;
scene.add(soffit);

// Cove light where the wall meets the floor, so the curve reads in perspective
const coveCurve = new THREE.CatmullRomCurve3(
  Array.from({ length: 240 }, (_, k) => pos((k / 240) * Math.PI * 2, R - 0.12, 0.09)), true
);
const cove = new THREE.Mesh(
  new THREE.TubeGeometry(coveCurve, 480, 0.035, 8, true),
  new THREE.MeshBasicMaterial({ color: 0x8c7a5c, toneMapped: false })
);
scene.add(cove);

// Polished dark floor: a mirror underneath, a dark semi-transparent concrete layer over it
const pr = renderer.getPixelRatio();
const floorReflector = new Reflector(new THREE.CircleGeometry(R, 160), {
  clipBias: 0.003,
  textureWidth: window.innerWidth * pr,
  textureHeight: window.innerHeight * pr,
  color: 0xffffff
});
floorReflector.rotation.x = -Math.PI / 2;
scene.add(floorReflector);
const floorConcrete = new THREE.Mesh(
  new THREE.CircleGeometry(R, 160),
  new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.25, metalness: 0.35, transparent: true, opacity: 0.7 })
);
floorConcrete.rotation.x = -Math.PI / 2;
floorConcrete.position.y = 0.002;
scene.add(floorConcrete);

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

// ----- Works on the wall, each with a white museum placard beside it -----
const pictures = [];   // raycast targets
const frames = [];     // one group per work

PROJECTS.forEach((p, i) => {
  const a = WORK_A[i];
  const group = new THREE.Group();
  group.position.copy(pos(a, R - 0.05, FRAME_Y));
  group.lookAt(0, FRAME_Y, 0);

  const mat = new THREE.MeshStandardMaterial({ color: 0x222226, roughness: 0.6 });
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.5), mat);
  pic.userData.index = i;
  pictures.push(pic);

  const border = new THREE.Mesh(
    new THREE.PlaneGeometry(4.22, 2.72),
    new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.4 })
  );
  border.position.z = -0.02;
  group.add(border, pic);
  scene.add(group);
  frames.push(group);

  loader.load(
    p.img,
    (tex) => { tex.colorSpace = THREE.SRGBColorSpace; mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true; },
    undefined,
    () => { mat.map = fallbackArt(p.title); mat.color.set(0xffffff); mat.needsUpdate = true; }
  );

  // White museum placard, a short step along the wall from the work
  const placardTex = canvasTexture(600, 400, (g, w, h) => {
    g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#111111'; g.font = '500 44px Arial, sans-serif'; g.textBaseline = 'top';
    g.fillText(p.title, 40, 50);
    g.fillStyle = '#555555'; g.font = '400 28px Arial, sans-serif';
    g.fillText(p.kind + (p.year ? ' · ' + p.year : ''), 40, 130);
    g.fillStyle = '#888888'; g.font = '400 24px Arial, sans-serif';
    g.fillText('Work ' + pad(i + 1) + ' of ' + pad(N), 40, 330);
  });
  const placard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.0),
    new THREE.MeshBasicMaterial({ map: placardTex, toneMapped: false })
  );
  placard.position.copy(pos(a + 2.8 / R, R - 0.05, 1.5));
  placard.lookAt(0, 1.5, 0);
  placard.userData.index = i;
  pictures.push(placard);
  scene.add(placard);
});

// ----- Entrance text on the wall at angle 0: name and two-line bio -----
const ledTex = canvasTexture(2048, 1024, (g, w, h) => {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff0d6';
  g.font = '300 250px "Helvetica Neue", Arial, sans-serif';
  g.shadowColor = 'rgba(255, 205, 140, 0.6)'; g.shadowBlur = 28;
  g.fillText('LUKE POH', w / 2, h * 0.36);
  g.shadowBlur = 0;
  g.fillStyle = '#d9d2c4';
  g.font = '400 60px Arial, sans-serif';
  g.fillText('Cybersecurity Engineering & Architectural Lighting', w / 2, h * 0.7);
  g.fillText('Building interactive systems, hardware security,', w / 2, h * 0.8);
  g.fillText('and digital experiences.', w / 2, h * 0.9);
});
const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
const led = new THREE.Mesh(new THREE.PlaneGeometry(8, 4), ledMat);
led.position.copy(pos(TEXT_A, R - 0.15, 3.6));
led.lookAt(0, 3.6, 0);
scene.add(led);

// ----- Contact at the far end of the curve -----
const contactTex = canvasTexture(2048, 1024, (g, w, h) => {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#eee8dc'; g.font = '400 220px Georgia, serif';
  g.fillText("Let's talk", w / 2, h * 0.42);
  g.fillStyle = '#c9a45c'; g.font = '400 60px Arial, sans-serif';
  g.fillText('TAP TO WRITE', w / 2, h * 0.8);
});
const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
const contactPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), contactMat);
contactPlane.position.copy(pos(CONTACT_A, R - 0.15, 2.6));
contactPlane.lookAt(0, 2.6, 0);
contactPlane.userData.action = 'contact';
pictures.push(contactPlane);
scene.add(contactPlane);

// ----- Recessed downlights: one per wall lit, aimed at the wall above each work -----
const WALL_SPOTS = [
  { a: TEXT_A, y: 3.6 },
  ...WORK_A.map((a) => ({ a, y: FRAME_Y + 0.4 })),
  { a: CONTACT_A, y: 3.6 }
];
const wallLights = WALL_SPOTS.map((s) => {
  const spot = new THREE.SpotLight(0xffe9cf, 0, 18, 0.55, 0.85, 1.2);
  spot.position.copy(pos(s.a, LIGHT_R, WALL_H - 0.08));
  const target = new THREE.Object3D();
  target.position.copy(pos(s.a, R - 0.1, s.y));
  scene.add(target);
  spot.target = target;
  scene.add(spot);

  const can = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.08, 20),
    new THREE.MeshStandardMaterial({ color: 0x0d0c0b, roughness: 0.6 })
  );
  can.position.copy(pos(s.a, LIGHT_R, WALL_H - 0.04));
  const lensMat = new THREE.MeshBasicMaterial({ color: 0xfff0dc, transparent: true, opacity: 0, toneMapped: false });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), lensMat);
  lens.rotation.x = Math.PI / 2;
  lens.position.copy(pos(s.a, LIGHT_R, WALL_H - 0.085));
  scene.add(can, lens);
  return { spot, lensMat, level: 18 };
});

// ----- Hanging warm bulb at the entrance -----
const bulbPos = pos(-0.6, 14, 3.6);
const bulbGroup = new THREE.Group();
bulbGroup.position.copy(bulbPos);
const cord = new THREE.Mesh(
  new THREE.CylinderGeometry(0.02, 0.02, WALL_H - 3.6, 6),
  new THREE.MeshStandardMaterial({ color: 0x111111 })
);
cord.position.y = (WALL_H - 3.6) / 2;
const bulbGlassMat = new THREE.MeshPhysicalMaterial({
  color: 0xfff1d6, roughness: 0.1, transparent: true, opacity: 0.35,
  emissive: 0xffbe6b, emissiveIntensity: 0.15
});
const bulbGlass = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), bulbGlassMat);
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffbe6b, transparent: true, opacity: 0, toneMapped: false });
const bulbCore = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), bulbMat);
bulbGroup.add(cord, bulbGlass, bulbCore);
bulbGroup.position.y = 3.6;
scene.add(bulbGroup);
const bulbLight = new THREE.PointLight(0xffb366, 0, 18, 2);
bulbLight.position.copy(bulbPos);
scene.add(bulbLight);

// Ceiling beams radiating from the centre
for (let k = 0; k < 12; k++) {
  const th = (k / 12) * Math.PI * 2;
  const nearWork = WORK_A.some((a) => Math.abs(Math.atan2(Math.sin(th - a), Math.cos(th - a))) < 0.2);
  if (nearWork) continue;
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.5, R - 1),
    new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.8 })
  );
  beam.position.copy(pos(th, R / 2, WALL_H - 0.3));
  beam.rotation.y = th;
  scene.add(beam);
}

// Centrepiece pedestals in the open floor, well away from the camera's path
const exhibitMetal = new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.35, metalness: 0.9 });
const plinthMat = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.5, metalness: 0.2 });
const underGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe2b8, toneMapped: false });

function pedestal(x, z, w, d, h) {
  const g = new THREE.Group();
  const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plinthMat);
  block.position.y = h / 2;
  const under = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.3, d + 0.3), underGlowMat);
  under.rotation.x = -Math.PI / 2;
  under.position.y = 0.01;
  g.add(block, under);
  g.position.set(x, 0, z);
  scene.add(g);
  return h;
}

function overheadSpot(x, z, topY) {
  const spot = new THREE.SpotLight(0xffe9cf, 0, 20, 0.45, 0.7, 1.2);
  spot.position.set(x, WALL_H - 0.6, z);
  const target = new THREE.Object3D();
  target.position.set(x, topY, z);
  scene.add(target);
  spot.target = target;
  scene.add(spot);
  return spot;
}

// Centrepiece: a robotic suit in a glass case, in the middle of the rotunda
const CASE_X = -2.94, CASE_Z = 21.3;  // left foreground of the entrance view
const caseTop = pedestal(CASE_X, CASE_Z, 2.6, 2.6, 0.35);
const CASE_H = 4.8;
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.2, transparent: true, opacity: 0.6 });
const glass = new THREE.Mesh(new THREE.BoxGeometry(2.2, CASE_H, 2.2), glassMat);
glass.position.set(CASE_X, caseTop + CASE_H / 2, CASE_Z);
scene.add(glass);
const postGeo = new THREE.CylinderGeometry(0.03, 0.03, CASE_H, 8);
[[-1.1, -1.1], [-1.1, 1.1], [1.1, -1.1], [1.1, 1.1]].forEach(([dx, dz]) => {
  const post = new THREE.Mesh(postGeo, exhibitMetal);
  post.position.set(CASE_X + dx, caseTop + CASE_H / 2, CASE_Z + dz);
  scene.add(post);
});
const cap = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.06, 2.3), exhibitMetal);
cap.position.set(CASE_X, caseTop + CASE_H, CASE_Z);
scene.add(cap);

// The centrepiece model, scaled to fill the glass case and sitting on the pedestal
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const gltfLoader = new GLTFLoader();
const draco = new DRACOLoader();
draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/');
gltfLoader.setDRACOLoader(draco);
let modelObj = null;
gltfLoader.load('models/hell-nemesis.glb', (gltf) => {
  const model = gltf.scene;
  modelObj = model;
  // Turn the model to face outward, toward the works and the camera's track
  model.rotation.y = Math.atan2(CASE_X, CASE_Z) + Math.PI;
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const k = (CASE_H - 0.8) / size.y;
  model.scale.setScalar(k);
  const c = box.getCenter(new THREE.Vector3()).multiplyScalar(k);
  model.position.set(CASE_X - c.x, caseTop - box.min.y * k, CASE_Z - c.z);
  model.traverse((o) => {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
      if (m.isMeshStandardMaterial) { m.envMap = envTex; m.envMapIntensity = 1; m.needsUpdate = true; }
    });
  });
  scene.add(model);
}, undefined, (err) => console.error('Centrepiece model failed to load', err));
const caseSpot = overheadSpot(CASE_X, CASE_Z, caseTop + CASE_H * 0.5);
caseSpot.angle = 0.6;      // wider cone so the whole model is lit
caseSpot.penumbra = 0.9;
caseSpot.distance = 22;
const caseCan = new THREE.Mesh(
  new THREE.CylinderGeometry(0.16, 0.16, 0.08, 20),
  new THREE.MeshStandardMaterial({ color: 0x0d0c0b, roughness: 0.6 })
);
caseCan.position.set(CASE_X, WALL_H - 0.04, CASE_Z);
const caseLensMat = new THREE.MeshBasicMaterial({ color: 0xfff0dc, transparent: true, opacity: 0, toneMapped: false });
const caseLens = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), caseLensMat);
caseLens.rotation.x = Math.PI / 2;
caseLens.position.set(CASE_X, WALL_H - 0.085, CASE_Z);
scene.add(caseCan, caseLens);

// ----- Camera: two splines, one for position and one for the look target -----
const camCurve = new THREE.CatmullRomCurve3(CAM_A.map((a) => pos(a, CAM_R, CAM_Y)), false, 'centripetal');
const lookCurve = new THREE.CatmullRomCurve3(LOOK_A.map((a, k) => pos(a, R, LOOK_Y[k])), false, 'centripetal');

let progressTarget = 0;   // set by ScrollTrigger
let smooth = 0;           // eased progress
let started = false;
let zoomActive = false;
let openedFrom = null;
let detailIndex = -1;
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
function stationLabel(idx) {
  if (idx === 0) return 'ENTRANCE';
  if (idx === S - 1) return 'CONTACT';
  return pad(idx) + ' / ' + pad(N) + ' · ' + PROJECTS[idx - 1].title.toUpperCase();
}

gsap.ticker.add((time) => {
  if (lenis) lenis.raf(time * 1000);
  smooth += (progressTarget - smooth) * 0.1;
  applyCamera();
  const idx = clamp(Math.round(smooth * (S - 1)), 0, S - 1);
  const label = stationLabel(idx);
  if (counterEl.textContent !== label) counterEl.textContent = label;
  renderer.render(scene, camera);
});
gsap.ticker.lagSmoothing(0);

function goTo(k) {
  const y = track.offsetTop + T_STATIONS[k] * (track.offsetHeight - window.innerHeight);
  if (lenis) lenis.scrollTo(y, { duration: 1.4 });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

// ----- Zoom into a work, and back to the track -----
function zoomTo(i) {
  const p = frames[i].position.clone();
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
const detImg = document.getElementById('det-img');
const workList = document.getElementById('work-list');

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
  openedFrom = null;
  body.classList.remove('detail-open');
  if (from === 'gallery') returnToTrack();
  else if (from === 'list') body.classList.add('list-on');
}

function openList() {
  body.classList.add('list-on');
  if (lenis) lenis.stop();
}
function openContact() {
  body.classList.add('contact-on');
  if (lenis) lenis.stop();
}
function closeAllOverlays() {
  if (detailIndex >= 0) { body.classList.remove('detail-open'); detailIndex = -1; openedFrom = null; }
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
  if (!act) return;
  e.preventDefault();
  const a = act.getAttribute('data-action');
  if (a === 'close') closeDetail();
  else if (a === 'list' || a === 'work') openList();
  else if (a === 'contact') openContact();
  else if (a === 'portfolio') { closeAllOverlays(); goTo(1); }
  else if (a === 'gallery') closeAllOverlays();
});

// Click a work in the rotunda to zoom into it
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pointerToNdc(e) {
  const rect = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
}
canvas.addEventListener('pointermove', (e) => {
  if (!started || zoomActive || detailIndex >= 0) return;
  pointerToNdc(e);
  if (dragging) return;
  canvas.style.cursor = ray.intersectObjects(pictures, false).length ? 'pointer' : (overModel(e) ? 'grab' : 'default');
});
canvas.addEventListener('click', (e) => {
  if (!started || zoomActive || detailIndex >= 0 || body.classList.contains('list-on') || body.classList.contains('contact-on')) return;
  pointerToNdc(e);
  const hit = ray.intersectObjects(pictures, false)[0];
  if (!hit) return;
  if (hit.object.userData.action === 'contact') openContact();
  else zoomTo(hit.object.userData.index);
});

// Drag the model sideways to turn it
let dragging = false;
let dragLastX = 0;
function overModel(e) {
  if (!modelObj) return false;
  pointerToNdc(e);
  return ray.intersectObject(modelObj, true).length > 0;
}
canvas.addEventListener('pointerdown', (e) => {
  if (!started || zoomActive || detailIndex >= 0 || body.classList.contains('list-on') || body.classList.contains('contact-on')) return;
  if (!overModel(e)) return;
  dragging = true;
  dragLastX = e.clientX;
  canvas.style.cursor = 'grabbing';
});
window.addEventListener('pointermove', (e) => {
  if (!dragging || !modelObj) return;
  modelObj.rotation.y += (e.clientX - dragLastX) * 0.01;
  dragLastX = e.clientX;
});
window.addEventListener('pointerup', () => {
  if (!dragging) return;
  dragging = false;
  canvas.style.cursor = 'default';
});

window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (detailIndex >= 0) closeDetail();
  else closeAllOverlays();
});

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

// ----- Hyperspace jump (2D canvas) -----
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

// ----- Entrance: bulb flickers, then the downlights come on one by one -----
function finishEntrance() {
  started = true;
  body.classList.add('open');
  if (lenis) lenis.start();
}

function runEntrance() {
  const tl = gsap.timeline({ onComplete: finishEntrance });
  [0, 0.9, 0.1, 0.85, 0.2, 0.95, 0.35, 1].forEach((v, i) => {
    tl.to(bulbLight, { intensity: v * 4, duration: 0.09 }, i * 0.09);
  });
  tl.to(bulbMat, { opacity: 1, duration: 0.3 }, 0.8);
  tl.to(bulbGlassMat, { emissiveIntensity: 1.0, duration: 0.3 }, 0.8);
  wallLights.forEach((L, k) => {
    const at = 1.4 + k * 0.4;
    tl.to(L.spot, { intensity: L.level, duration: 0.8, ease: 'power1.out' }, at);
    tl.to(L.lensMat, { opacity: 1, duration: 0.5 }, at);
    if (k === 0) tl.to(ledMat, { opacity: 1, duration: 1.6, ease: 'power1.out' }, at + 0.5);
    if (k === wallLights.length - 1) tl.to(contactMat, { opacity: 1, duration: 1.2 }, at + 0.5);
  });
  const end = 1.4 + wallLights.length * 0.4;
  tl.to(caseSpot, { intensity: 30, duration: 0.8, ease: 'power1.out' }, end - 0.3);
  tl.to(caseLensMat, { opacity: 1, duration: 0.5 }, end - 0.3);
  tl.to(bulbLight, { intensity: 0, duration: 1.2 }, end);
  tl.to([bulbMat, bulbGlassMat], { opacity: 0, duration: 0.8 }, end + 0.5);
  tl.call(() => { bulbGroup.visible = false; }, null, end + 1.5);
  tl.to(bulbMat, { opacity: 0, duration: 1.2 }, end);
  tl.to(bulbGlassMat, { emissiveIntensity: 0.02, duration: 1.2 }, end);
}

function setFinalLights() {
  wallLights.forEach((L) => { L.spot.intensity = L.level; L.lensMat.opacity = 1; });
  ledMat.opacity = 1;
  contactMat.opacity = 1;
  caseSpot.intensity = 30;
  caseLensMat.opacity = 1;
  bulbMat.opacity = 0;
  bulbGroup.visible = false;
  bulbGlassMat.emissiveIntensity = 0.02;
}

// ----- Welcome typewriter, then the entrance -----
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
