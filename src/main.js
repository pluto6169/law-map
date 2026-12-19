import { PRESETS } from '../data/presets.js';
import { FLOOR_DATA, TYPE_LABEL, TYPE_DOT } from '../data/floors.js';
import { REF_PHOTOS } from '../data/references.js';
import { HOTSPOTS } from '../data/hotspots.js';
import { TOUR_STEPS } from '../data/tour.js';

'use strict';
(() => {
/* =========================================================
   1. PHOTOGRAMMETRICALLY CALIBRATED CONSTANTS (in meters)
   Derived from:
   - Group photo on staircase (مرجع مقياس السلم.jpg)
   - Stair riser count (17 marble risers to mid-landing)
   - Rear door (1.35m x ~2.45m), landing railing (~0.98m)
   - Info desk (~1.06m), 4 turnstiles (~1.00m)
   ========================================================= */
const WALL_H1   = 4.45;   // Clear ceiling height Floor 1
const SLAB_T    = 0.55;   // Floor slab + beams thickness
const FLOOR_H   = 5.00;   // Floor-to-floor height (Floor 2 at y = 5.00)
const WALL_H2   = 4.20;   // Clear ceiling height Floor 2
const ATRIUM_H  = 9.20;   // Double-height lobby + stairwell ceiling
const MID_Y     = 2.72;   // Mid-landing top elevation (0.16 lobby step + 16*0.16)
const LOBBY_STEP= 0.16;   // Raised terrazzo lobby floor step after turnstiles
const WALL_T    = 0.22;

// Unified building footprint envelope (meters)
// Front (South) facade = z 47.4 | Rear (North) facade = z 29.0
const BLDG = { x0: 8.0, x1: 76.0, zRear: 29.0, zFront: 47.4 };
// Central grand axis (Entrance -> Turnstiles -> Atrium -> U-Stair -> Rear Door)
const AXIS_X = 39.2;
const HALL_X0 = 36.0, HALL_X1 = 42.4; // 6.40m wide grand lobby & stair hall
const STAIR_Z_BOT = 39.2;  // Foot of lower marble stair flight
const STAIR_Z_MID = 33.0;  // Front edge of mid-landing (north wall at 29.0)
const LOBBY_STEP_Z = 42.5; // Wide terrazzo step after turnstiles

// Reference photos linked to workspace files


/* =========================================================
   2. UNIFIED TWO-FLOOR ROOM PLAN (aligned watertight envelope)
   [name, x1, z1, x2, z2, type, doorDir]
   doorDir: 'n' | 's' | 'e' | 'w' | 'none'
   ========================================================= */



// Camera Presets matching real photos


/* =========================================================
   3. THREE.JS SCENE, RENDERER & LIGHTING
   ========================================================= */
const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, innerWidth/innerHeight, 0.12, 420);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.className = 'webgl';
renderer.physicallyCorrectLights = false;
document.body.prepend(renderer.domElement);

// Post-processing (realism boost): SSAO + subtle bloom + FXAA
let composer = null, ssaoPass = null, bloomPass = null, fxaaPass = null;
let useComposer = false;
try {
  composer = new THREE.EffectComposer(renderer);
  const renderPass = new THREE.RenderPass(scene, camera);
  composer.addPass(renderPass);
  ssaoPass = new THREE.SSAOPass(scene, camera, innerWidth, innerHeight);
  ssaoPass.kernelRadius = 0.55;
  ssaoPass.minDistance = 0.002;
  ssaoPass.maxDistance = 0.12;
  composer.addPass(ssaoPass);
  bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.14, 0.55, 0.88);
  composer.addPass(bloomPass);
  fxaaPass = new THREE.ShaderPass(THREE.FXAAShader);
  const pr = renderer.getPixelRatio();
  fxaaPass.material.uniforms['resolution'].value.set(1/(innerWidth*pr), 1/(innerHeight*pr));
  composer.addPass(fxaaPass);
  useComposer = true;
} catch(e) {
  console.warn('Postprocessing unavailable, using direct renderer.', e);
  useComposer = false;
}

// Environment map for realistic reflections (marble, chrome, glass)
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
(function buildEnv(){
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xd6e4f2);
  const envHemi = new THREE.HemisphereLight(0xf6fbff, 0xa89f8e, 1.0); envScene.add(envHemi);
  const envSun = new THREE.DirectionalLight(0xfff2d8, 1.2); envSun.position.set(10,30,10); envScene.add(envSun);
  const panel1 = new THREE.Mesh(new THREE.PlaneGeometry(30,12), new THREE.MeshBasicMaterial({color:0xfff6df}));
  panel1.position.set(0,18,-20); envScene.add(panel1);
  const panel2 = new THREE.Mesh(new THREE.PlaneGeometry(18,10), new THREE.MeshBasicMaterial({color:0xe8f2ff}));
  panel2.position.set(25,10,10); panel2.rotation.y = -1.2; envScene.add(panel2);
  const groundP = new THREE.Mesh(new THREE.PlaneGeometry(120,120), new THREE.MeshBasicMaterial({color:0xb9b09f}));
  groundP.rotation.x = -Math.PI/2; groundP.position.y = -10; envScene.add(groundP);
  const envTex = pmrem.fromScene(envScene, 0.04).texture;
  scene.environment = envTex;
})();

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.068;
controls.minDistance = 8;
controls.maxDistance = 128;
controls.maxPolarAngle = Math.PI / 2.02;
controls.screenSpacePanning = true;

// Lighting rig (day/evening switchable)
const hemiLight = new THREE.HemisphereLight(0xf5efe0, 0x61594c, 0.72);
scene.add(hemiLight);
const sunLight = new THREE.DirectionalLight(0xffebd0, 1.38);
sunLight.position.set(22, 58, 72);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(4096, 4096);
Object.assign(sunLight.shadow.camera, { left:-58, right:58, top:42, bottom:-42, near:10, far:170 });
sunLight.target.position.set(42, 0, 38);
sunLight.shadow.bias = -0.00018;
sunLight.shadow.normalBias = 0.035;
sunLight.shadow.radius = 1.2;
scene.add(sunLight, sunLight.target);
const rimLight = new THREE.DirectionalLight(0xb9d4ea, 0.42);
rimLight.position.set(60, 26, -15);
scene.add(rimLight);

const eveningLights = [];
const lobbyGlowLight = new THREE.PointLight(0xffcb72, 0.55, 22, 1.5);
lobbyGlowLight.position.set(AXIS_X, 6.2, 36.2);
scene.add(lobbyGlowLight);
eveningLights.push(lobbyGlowLight);

// Global registries
const pickables = [], roomEntries = [], colliders = [], labelSprites = [];
const ceilingGroups = [], floorGroups = [], facadeGroups = [], fanBlades = [];
let mode = 'overview', activeFloor = -1, showCeilings = false, showLabels = true, showFacade = true;
let isEvening = false, selectedRoom = null, yaw = 0, pitch = 0, keys = {}, lastFrame = performance.now();
let currentRefTab = 'photos', activeLightbox = null, camAnim = null;

function seeded(n){ const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function mkTex(w, h, draw, rx=1, ry=1, srgb=true){
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.encoding = THREE.sRGBEncoding;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

/* =========================================================
   4. PROCEDURAL PBR TEXTURES MATCHED TO PHOTOS
   ========================================================= */
// Exterior ochre rusticated ashlar stone (photos 1 & 3)
const stoneTex = mkTex(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#b99966'; ctx.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  for (let r = 0; r < rows; r++){
    const off = (r % 2) * 64;
    for (let x = -64; x < w + 64; x += 128){
      const shade = (seeded(r*31 + x) - 0.5) * 20;
      ctx.fillStyle = `rgb(${182+shade|0},${150+shade*0.85|0},${100+shade*0.65|0})`;
      ctx.fillRect(x + off + 3, r*rh + 3, 122, rh - 6);
      // subtle speckles & weathering
      for (let k = 0; k < 28; k++){
        ctx.fillStyle = seeded(k+r*99+x) > 0.5 ? 'rgba(255,244,216,.11)' : 'rgba(72,56,34,.09)';
        ctx.fillRect(x + off + 4 + seeded(k*3+r)*118, r*rh + 4 + seeded(k*7+x)*(rh-8), 3+seeded(k)*6, 2+seeded(k+1)*3);
      }
      ctx.strokeStyle = 'rgba(78,63,40,.46)'; ctx.lineWidth = 3;
      ctx.strokeRect(x + off + 1.5, r*rh + 1.5, 125, rh - 3);
    }
  }
}, 4, 2);

const stoneBump = mkTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#c8c8c8'; ctx.fillRect(0, 0, w, h);
  const rows = 8, rh = h / rows;
  ctx.strokeStyle = '#383838'; ctx.lineWidth = 3;
  for (let r = 0; r < rows; r++){
    const off = (r % 2) * 32;
    for (let x = -32; x < w + 32; x += 64){
      ctx.strokeRect(x + off, r*rh, 64, rh);
    }
  }
}, 4, 2, false);

// Green louvered shutters (photos 1 & 3)
const shutterTex = mkTex(128, 256, (ctx, w, h) => {
  ctx.fillStyle = '#204a39'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#143326'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w-8, h-8);
  ctx.fillRect(w/2 - 3, 0, 6, h);
  ctx.fillRect(0, h*0.52 - 5, w, 10);
  for (let y = 16; y < h - 14; y += 8){
    if (Math.abs(y - h*0.52) < 9) continue;
    ctx.fillStyle = '#2c614b'; ctx.fillRect(10, y, w/2 - 15, 4); ctx.fillRect(w/2 + 5, y, w/2 - 15, 4);
    ctx.fillStyle = '#0e281d'; ctx.fillRect(10, y + 4, w/2 - 15, 3); ctx.fillRect(w/2 + 5, y + 4, w/2 - 15, 3);
  }
});

// Two-tone interior wall (cream/peach upper + taupe wainscot lower — photos 2,4,5,6,7,8)
const interiorWallTex = mkTex(256, 512, (ctx, w, h) => {
  // Upper warm cream-peach plaster
  ctx.fillStyle = '#ebd7c3'; ctx.fillRect(0, 0, w, h * 0.72);
  // Chair rail / dado molding
  ctx.fillStyle = '#c8b49b'; ctx.fillRect(0, h * 0.72 - 10, w, 10);
  ctx.fillStyle = '#f8ece0'; ctx.fillRect(0, h * 0.72 - 14, w, 4);
  ctx.fillStyle = '#7f6d58'; ctx.fillRect(0, h * 0.72, w, 5);
  // Lower olive-taupe wainscot
  ctx.fillStyle = '#9e8c72'; ctx.fillRect(0, h * 0.72 + 5, w, h * 0.25);
  // Dark skirting base
  ctx.fillStyle = '#7e6d55'; ctx.fillRect(0, h * 0.96, w, h * 0.04);
  // Soft plaster grain
  for (let i = 0; i < 2200; i++){
    ctx.fillStyle = seeded(i) > 0.5 ? 'rgba(255,255,255,.04)' : 'rgba(60,40,20,.03)';
    ctx.fillRect(seeded(i+3)*w, seeded(i+9)*h, 2, 2);
  }
}, 2, 1);

// Grey speckled terrazzo lobby floor (photos 2, 5, 6, 9)
const terrazzoTex = mkTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#9c9e9a'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3600; i++){
    const pick = seeded(i * 1.7);
    ctx.fillStyle = pick < 0.35 ? '#d4d5ce' : pick < 0.65 ? '#5b5e5b' : pick < 0.85 ? '#b8b5ab' : '#3a3d3c';
    const s = 1 + seeded(i * 3.1) * 3.5;
    ctx.fillRect(seeded(i * 5.3) * w, seeded(i * 7.7) * h, s, s * (0.6 + seeded(i) * 0.8));
  }
}, 6, 6);

// Corridor tiled terrazzo with crisp double dark stripes (photos 7 & 8)
const corrTileTex = mkTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#caccc6'; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32){
    ctx.strokeStyle = 'rgba(110,112,106,.32)'; ctx.lineWidth = 1; ctx.strokeRect(x, y, 32, 32);
  }
  for (let i = 0; i < 1600; i++){
    ctx.fillStyle = seeded(i) > 0.5 ? '#6d706c' : '#e6e7e2';
    ctx.fillRect(seeded(i+5)*w, seeded(i+11)*h, 2, 2);
  }
  // Double dark border stripes running along the corridor length
  ctx.fillStyle = '#2d3133';
  ctx.fillRect(0, 22, w, 12);
  ctx.fillRect(0, 44, w, 6);
  ctx.fillRect(0, h - 34, w, 12);
  ctx.fillRect(0, h - 50, w, 6);
}, 3, 1);

// White veined marble for stairs (photos 5 & 9)
const marbleTex = mkTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#e0dcd3'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 28; i++){
    ctx.beginPath(); ctx.moveTo(seeded(i)*w, 0);
    ctx.bezierCurveTo(seeded(i+13)*w, h*0.3, seeded(i+29)*w, h*0.7, seeded(i+41)*w, h);
    ctx.strokeStyle = `rgba(115,112,104,${0.09 + seeded(i+7)*0.16})`;
    ctx.lineWidth = 1 + seeded(i+3)*2.5; ctx.stroke();
  }
});

// Warm parquet wood floor (parkay) for rooms
const woodTex = mkTex(256,256,(ctx,W,H) => {
  ctx.fillStyle = '#caa26a'; ctx.fillRect(0,0,W,H);
  const bw=64,bh=32;
  for(let y=0;y<H;y+=bh){
    for(let x=0;x<W;x+=bw){
      const flip = ((x/bw)+(y/bh))%2===0;
      ctx.save();
      ctx.translate(x+bw/2, y+bh/2);
      if(flip) ctx.rotate(Math.PI/2);
      const g = ctx.createLinearGradient(-bw/2,-bh/2,bw/2,bh/2);
      g.addColorStop(0,'rgba(120,72,28,0.10)'); g.addColorStop(0.5,'rgba(255,235,200,0.06)'); g.addColorStop(1,'rgba(70,40,15,0.12)');
      ctx.fillStyle=g; ctx.fillRect(-bw/2+1,-bh/2+1,bw-2,bh-2);
      ctx.strokeStyle='rgba(78,45,16,0.22)'; ctx.lineWidth=1.2; ctx.strokeRect(-bw/2+1,-bh/2+1,bw-2,bh-2);
      for(let i=0;i<35;i++){ ctx.fillStyle=`rgba(70,40,15,${Math.random()*0.10})`; ctx.fillRect(-bw/2+2+Math.random()*(bw-4), -bh/2+2+Math.random()*(bh-4), 8+Math.random()*18, 1); }
      ctx.restore();
    }
  }
  for (let i=0;i<900;i++){ ctx.fillStyle=`rgba(60,35,10,${Math.random()*0.08})`; ctx.fillRect(Math.random()*W,Math.random()*H,2,1); }
}, 8, 8);

// Corridor tiled terrazzo with crisp double dark stripes (photos 7 & 8)

// Warm honey-oak wooden plank floor (photo 11 — Technical Operations!)
const woodFloorTex = mkTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#c58e49'; ctx.fillRect(0, 0, w, h);
  const planks = 8, ph = h / planks;
  for (let p = 0; p < planks; p++){
    const sh = (seeded(p*17) - 0.5) * 28;
    ctx.fillStyle = `rgb(${198+sh|0},${140+sh*0.75|0},${68+sh*0.45|0})`;
    ctx.fillRect(0, p*ph, w, ph-1);
    for (let g = 0; g < 16; g++){
      ctx.strokeStyle = 'rgba(105,60,18,.14)';
      ctx.beginPath(); ctx.moveTo(0, p*ph + seeded(p*31+g)*ph);
      ctx.lineTo(w, p*ph + seeded(p*31+g+2)*ph); ctx.stroke();
    }
    ctx.fillStyle = '#6f4219'; ctx.fillRect(0, p*ph + ph - 1.5, w, 1.5);
  }
}, 4, 3);

// Smooth matte concrete/epoxy floor (photo 10 — Arabic Books Hall)
const epoxyTex = mkTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#bbb4a4'; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++){
    ctx.fillStyle = seeded(i) > 0.5 ? 'rgba(255,250,238,.05)' : 'rgba(70,62,48,.05)';
    ctx.fillRect(seeded(i+2)*w, seeded(i+8)*h, 3, 3);
  }
}, 3, 4);

// Fluted white front texture for Information Desk (photo 9)
const flutedWhiteTex = mkTex(128, 128, (ctx, w, h) => {
  for (let y = 0; y < h; y += 8){
    ctx.fillStyle = '#f3f2ee'; ctx.fillRect(0, y, w, 5);
    ctx.fillStyle = '#cfd1cd'; ctx.fillRect(0, y + 5, w, 3);
  }
}, 2, 1);

// Semi-circular arched stained glass window texture (photos 3 & 4)
const stainedGlassTex = mkTex(512, 256, (ctx, w, h) => {
  ctx.fillStyle = '#f9f2df'; ctx.fillRect(0, 0, w, h);
  const cx = w/2, cy = h - 4, R = h - 10;
  // Bright sunlit outer ring
  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, R);
  grad.addColorStop(0, '#fffbe8');
  grad.addColorStop(0.55, '#f6e7bf');
  grad.addColorStop(1, '#fffdf4');
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 0); ctx.closePath(); ctx.fill();
  // Radial spokes
  ctx.strokeStyle = '#5c4b32'; ctx.lineWidth = 4;
  for (let i = 0; i <= 10; i++){
    const a = Math.PI + (i / 10) * Math.PI;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a)*R, cy + Math.sin(a)*R); ctx.stroke();
  }
  // Golden foliate wreath inner band
  ctx.strokeStyle = '#c4962c'; ctx.lineWidth = 24;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.64, Math.PI + 0.08, -0.08); ctx.stroke();
  ctx.strokeStyle = '#3a3022'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.70, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.58, Math.PI, 0); ctx.stroke();
  // Gold leaf dots along wreath
  for (let i = 1; i < 18; i++){
    const a = Math.PI + (i / 18) * Math.PI;
    ctx.fillStyle = i % 2 ? '#ffe384' : '#3a4a6e';
    ctx.beginPath(); ctx.arc(cx + Math.cos(a)*R*0.64, cy + Math.sin(a)*R*0.64, 6, 0, Math.PI*2); ctx.fill();
  }
  // Central golden floral medallion
  ctx.fillStyle = '#352c20'; ctx.beginPath(); ctx.arc(cx, cy - 30, 32, 0, Math.PI*2); ctx.fill();
  for (let p = 0; p < 8; p++){
    const a = (p / 8) * Math.PI * 2;
    ctx.fillStyle = '#dfae3b';
    ctx.beginPath(); ctx.arc(cx + Math.cos(a)*16, cy - 30 + Math.sin(a)*16, 8, 0, Math.PI*2); ctx.fill();
  }
  ctx.fillStyle = '#fff3b8'; ctx.beginPath(); ctx.arc(cx, cy - 30, 8, 0, Math.PI*2); ctx.fill();
});

// Clock face texture (photo 4)
const clockTex = mkTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = '#dde4e6'; ctx.beginPath(); ctx.arc(64,64,60,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#737c82'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#1e2529';
  for (let i = 0; i < 12; i++){
    const a = i/12*Math.PI*2;
    ctx.fillRect(62 + Math.cos(a)*46, 62 + Math.sin(a)*46, 4, 4);
  }
  ctx.strokeStyle = '#1d2226'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(64,64); ctx.lineTo(64,26); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(64,64); ctx.lineTo(86,58); ctx.stroke();
});

// Gold ornate ceiling skylight / panel (photos 7 & 8)
const goldSkylightTex = mkTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = '#2d2115'; ctx.fillRect(0,0,w,h);
  ctx.strokeStyle = '#d8ae50'; ctx.lineWidth = 14; ctx.strokeRect(10,10,w-20,h-20);
  ctx.strokeStyle = '#f2d382'; ctx.lineWidth = 4; ctx.strokeRect(24,24,w-48,h-48);
  ctx.fillStyle = '#f7e6bf'; ctx.fillRect(36,36,w-72,h-72);
  ctx.strokeStyle = '#8b6829'; ctx.lineWidth = 4;
  for (let x=36;x<=w-36;x+=46){ ctx.beginPath();ctx.moveTo(x,36);ctx.lineTo(x,h-36);ctx.stroke(); }
  for (let y=36;y<=h-36;y+=46){ ctx.beginPath();ctx.moveTo(36,y);ctx.lineTo(w-36,y);ctx.stroke(); }
});

// Information Desk plaque texture (photo 9 — sized cleanly to prevent edge clipping!)
const deskPlaqueTex = mkTex(512, 256, (ctx, w, h) => {
  ctx.fillStyle = '#c89a38'; ctx.fillRect(0,0,w,h);
  ctx.strokeStyle = '#3d2c0a'; ctx.lineWidth = 10; ctx.strokeRect(18,18,w-36,h-36);
  ctx.fillStyle = '#1e1506'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.direction='rtl'; ctx.font='800 46px Cairo, Tahoma'; ctx.fillText('مكتب الاستعلامات', w/2, 98);
  ctx.direction='ltr'; ctx.font='700 34px Arial'; ctx.fillText('Information Desk', w/2, 168);
});

// Prohibition signs panel texture behind info desk (photo 9)
const signsTex = mkTex(128, 320, (ctx, w, h) => {
  ctx.fillStyle = '#e8e4dd'; ctx.fillRect(0,0,w,h);
  const items = ['ممنوع الهاتف', 'ممنوع التدخين', 'ممنوع المأكولات'];
  items.forEach((t, i) => {
    const y = 16 + i*100;
    ctx.strokeStyle = '#999'; ctx.lineWidth = 2; ctx.strokeRect(8, y, w-16, 86);
    ctx.strokeStyle = '#b92626'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(w/2, y+34, 18, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w/2-12, y+22); ctx.lineTo(w/2+12, y+46); ctx.stroke();
    ctx.fillStyle = '#222'; ctx.textAlign='center'; ctx.font='700 13px Cairo, Tahoma'; ctx.fillText(t, w/2, y+70);
  });
});

// Commemorative marble plaque texture (photo 6)
const marblePlaqueTex = mkTex(256, 360, (ctx, w, h) => {
  ctx.fillStyle = '#ebeae5'; ctx.fillRect(0,0,w,h);
  ctx.strokeStyle = '#b8b2a6'; ctx.lineWidth = 8; ctx.strokeRect(4,4,w-8,h-8);
  ctx.fillStyle = '#1f2326'; ctx.textAlign='center'; ctx.direction='rtl';
  ctx.font='700 20px Cairo, Tahoma'; ctx.fillText('مكتبة كلية الحقوق', w/2, 48);
  ctx.font='600 13px Cairo, Tahoma';
  ['تم تجديد وتطوير المبنى', 'والقاعات البحثية والأرشيف', 'بالتعاون مع إدارة الكلية', 'والجامعة — لوحة تذكارية'].forEach((l,i)=>ctx.fillText(l, w/2, 96+i*28));
  ctx.strokeStyle = '#8b7345'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(40,220); ctx.lineTo(w-40,220); ctx.stroke();
  ctx.font='700 15px Cairo, Tahoma'; ctx.fillText('لوحة الشرف', w/2, 260);
  ctx.font='500 11px Cairo, Tahoma'; ctx.fillText('تقديرًا للمساهمين في التطوير', w/2, 294);
});

// Shared PBR Materials
const std = (c, o={}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o));
const M = {
  stone: new THREE.MeshStandardMaterial({ map: stoneTex, bumpMap: stoneBump, bumpScale: 0.04, roughness: 0.88 }),
  stoneLight: std(0xd8c39a, { roughness: 0.78 }),
  stoneDark: std(0x8e7957, { roughness: 0.9 }),
  granite: std(0x707471, { roughness: 0.75 }),
  shutter: new THREE.MeshStandardMaterial({ map: shutterTex, roughness: 0.68 }),
  wallIn: new THREE.MeshStandardMaterial({ map: interiorWallTex, roughness: 0.9 }),
  pilaster: std(0xe5cdb7, { roughness: 0.82 }),
  pilasterDark: std(0xc9b098, { roughness: 0.85 }),
  lowerWall: std(0x9b886e, { roughness: 0.88 }),
  cream: std(0xf0e4d4, { roughness: 0.85 }),
  terrazzo: new THREE.MeshStandardMaterial({ map: terrazzoTex, roughness: 0.34, metalness: 0.05 }),
  corrTile: new THREE.MeshStandardMaterial({ map: corrTileTex, roughness: 0.36, metalness: 0.04 }),
  marble: new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.28, metalness: 0.06 }),
  woodFloor: new THREE.MeshStandardMaterial({ map: woodFloorTex, roughness: 0.38, metalness: 0.05 }),
  epoxy: new THREE.MeshStandardMaterial({ map: epoxyTex, roughness: 0.72 }),
  wcTile: std(0xd6e1e0, { roughness: 0.28 }),
  mahogany: std(0x3a2013, { roughness: 0.42 }),
  woodWarm: std(0xc59252, { roughness: 0.5 }),
  woodCabinet: std(0x8b867e, { roughness: 0.62 }),
  flutedWhite: new THREE.MeshStandardMaterial({ map: flutedWhiteTex, roughness: 0.55 }),
  shelfGrey: std(0xcbd0d3, { roughness: 0.42, metalness: 0.2 }),
  metalShelf: std(0x8e9599, { roughness: 0.45, metalness: 0.55 }),
  steel: std(0xaab4ba, { roughness: 0.24, metalness: 0.84 }),
  chrome: std(0xd9e0e3, { roughness: 0.14, metalness: 0.94 }),
  blackIron: std(0x1f2326, { roughness: 0.42, metalness: 0.6 }),
  brass: std(0xbc913f, { roughness: 0.28, metalness: 0.82 }),
  gold: std(0xe0b956, { roughness: 0.24, metalness: 0.85 }),
  glass: std(0xb9d8e2, { roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.34 }),
  darkGlass: std(0x283e49, { roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.82 }),
  stained: new THREE.MeshStandardMaterial({ map: stainedGlassTex, emissive: 0xffe49c, emissiveMap: stainedGlassTex, emissiveIntensity: 0.55, roughness: 0.3 }),
  blueLed: new THREE.MeshStandardMaterial({ color: 0x3b8dff, emissive: 0x2a7fff, emissiveIntensity: 1.8, roughness: 0.2 }),
  lampGlow: new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffc864, emissiveIntensity: 1.25, roughness: 0.3 }),
  fluor: new THREE.MeshStandardMaterial({ color: 0xf4f9ff, emissive: 0xe8f3ff, emissiveIntensity: 0.85, roughness: 0.25 }),
  fireRed: std(0xb8201e, { roughness: 0.35, metalness: 0.25 }),
  fireYellow: std(0xd5a81e, { roughness: 0.38, metalness: 0.2 }),
  white: std(0xf2f0eb, { roughness: 0.68 }),
  black: std(0x1b1e21, { roughness: 0.45 }),
  green: std(0x3f5e3b, { roughness: 0.92 }),
  cardboard: std(0xb38a5a, { roughness: 0.9 }),
  seatDark: std(0x2b2928, { roughness: 0.72 }),
};

// Helper geometry builders
function box(parent, w, h, d, x, y, z, mat, o={}){
  const m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.02,w), Math.max(0.02,h), Math.max(0.02,d)), mat);
  m.position.set(x, y, z);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.receive !== false;
  if (o.rotY) m.rotation.y = o.rotY;
  if (o.rotX) m.rotation.x = o.rotX;
  if (o.userData) m.userData = o.userData;
  if (o.pick) pickables.push(m);
  if (o.collider){
    const pad = o.pad || 0;
    colliders.push({ i: o.floor || 0, x1: x - w/2 - pad, x2: x + w/2 + pad, z1: z - d/2 - pad, z2: z + d/2 + pad });
  }
  parent.add(m);
  return m;
}
function cyl(parent, rt, rb, h, x, y, z, mat, seg=14, o={}){
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = o.cast !== false; m.receiveShadow = o.receive !== false;
  if (o.rotX) m.rotation.x = o.rotX;
  if (o.rotZ) m.rotation.z = o.rotZ;
  parent.add(m); return m;
}
function addCol(floor, x1, x2, z1, z2){ colliders.push({ i:floor, x1:Math.min(x1,x2), x2:Math.max(x1,x2), z1:Math.min(z1,z2), z2:Math.max(z1,z2) }); }
function addFireExt(parent, x, y, z, yellow=false){
  cyl(parent, 0.085, 0.085, 0.44, x, y, z, yellow ? M.fireYellow : M.fireRed, 12);
  cyl(parent, 0.025, 0.04, 0.08, x, y + 0.25, z, M.black, 8);
  box(parent, 0.08, 0.03, 0.03, x + 0.02, y + 0.29, z, M.black, { cast:false });
}
function addSplitAC(parent, x, y, z, rotY=0){
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rotY;
  box(g, 0.96, 0.28, 0.22, 0, 0, 0, M.white, { cast:false });
  box(g, 0.88, 0.06, 0.03, 0, -0.09, 0.11, M.black, { cast:false });
  parent.add(g);
}
function addLabel(parent, text, x, y, z, maxW){
  const c = document.createElement('canvas'); c.width = 560; c.height = 126;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(16,22,29,.84)';
  ctx.beginPath(); ctx.roundRect(8, 12, 544, 102, 22); ctx.fill();
  ctx.strokeStyle = 'rgba(216,182,111,.85)'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#f6ebd2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
  let fs = 36; ctx.font = `700 ${fs}px Cairo, Tahoma`;
  while (ctx.measureText(text).width > 495 && fs > 17){ fs -= 2; ctx.font = `700 ${fs}px Cairo, Tahoma`; }
  ctx.fillText(text, 280, 63);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
  const sw = Math.max(2.1, Math.min(maxW * 0.68, 5.2));
  sp.scale.set(sw, sw * 0.22, 1);
  sp.position.set(x, y, z);
  sp.renderOrder = 9;
  parent.add(sp);
  labelSprites.push(sp);
}

/* =========================================================
   5. GROUND, COURTYARD & LANDSCAPING
   ========================================================= */
function buildGround(){
  const g = new THREE.Group(); scene.add(g);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(240, 200), std(0x6e8068, { roughness: 1 }));
  grass.rotation.x = -Math.PI/2; grass.position.set(42, -0.32, 38); grass.receiveShadow = true; g.add(grass);
  // Front & rear paved plazas
  box(g, 82, 0.24, 12, 42, -0.2, 53.5, std(0xa8a397, { roughness: 0.96 }), { cast:false });
  box(g, 82, 0.24, 12, 42, -0.2, 23.0, std(0x9a978f, { roughness: 0.96 }), { cast:false });
  // Green & white painted Egyptian sidewalk curbs (photo 3!)
  for (let x = 8; x < 76; x += 2.0){
    const mat = (Math.round(x/2) % 2 === 0) ? std(0x286144) : M.white;
    box(g, 1.98, 0.16, 0.26, x + 1, -0.04, 24.4, mat, { cast:false });
    box(g, 1.98, 0.16, 0.26, x + 1, -0.04, 51.6, mat, { cast:false });
  }
  // Campus trees (framing sides — photos 1 & 3)
  [[14, 54, 1.35], [26, 56, 1.15], [52, 55, 1.2], [66, 54, 1.4], [18, 22, 1.2], [58, 21, 1.25], [3, 40, 1.45], [81, 40, 1.4]].forEach(([x,z,s])=>{
    cyl(g, 0.22*s, 0.34*s, 2.6*s, x, 1.0*s, z, M.white, 8); // whitewashed lower trunk
    cyl(g, 0.18*s, 0.22*s, 1.5*s, x, 3.0*s, z, std(0x5c4632), 8);
    [[0, 4.4, 0, 1.9], [0.9, 3.9, 0.6, 1.4], [-0.9, 4.0, -0.4, 1.35], [0.3, 4.9, -0.7, 1.25]].forEach(([dx,dy,dz,r])=>{
      const sph = new THREE.Mesh(new THREE.DodecahedronGeometry(r*s, 1), std(0x3a5d34, { roughness: 0.92 }));
      sph.position.set(x + dx*s, dy*s, z + dz*s); sph.castShadow = true; g.add(sph);
    });
  });
  // Small potted bushes flanking entrance
  [33.8, 44.6].forEach(x => {
    cyl(g, 0.42, 0.34, 0.56, x, 0.28, 49.4, M.stoneDark, 10);
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), std(0x355c31, { roughness: 0.9 }));
    b.position.set(x, 0.92, 49.4); b.scale.set(1, 1.15, 1); b.castShadow = true; g.add(b);
  });
  // Parked car silhouettes near rear facade (photo 3 context!)
  [[46.5, 22.8, 0x1d2024], [52.0, 22.8, 0xe8eaec], [26.5, 22.8, 0x767a80]].forEach(([x,z,c])=>{
    box(g, 1.82, 0.72, 4.1, x, 0.45, z, std(c, { roughness: 0.25, metalness: 0.6 }));
    box(g, 1.56, 0.58, 2.0, x, 1.05, z - 0.15, std(c, { roughness: 0.25, metalness: 0.6 }));
    box(g, 1.48, 0.44, 1.7, x, 1.04, z - 0.15, M.darkGlass, { cast:false });
  });
}

/* =========================================================
   6. NEOCLASSICAL EXTERIOR FACADES (Photos 1 & 3!)
   ========================================================= */
function buildFacades(){
  const fg = new THREE.Group();
  const H = 9.55, W = BLDG.x1 - BLDG.x0, cx = (BLDG.x0 + BLDG.x1) / 2;

  function addWindowBay(parent, x, z, outSign, hasUpperPediment=false, skipLower=false, isStained=false){
    // Lower window (Floor 1) — green louvered shutters sit clearly proud of stone wall!
    if (!skipLower){
      box(parent, 1.72, 2.9, 0.08, x, 2.45, z + outSign*0.24, M.shutter, { cast:false });
      box(parent, 2.06, 0.22, 0.36, x, 3.98, z + outSign*0.18, M.stoneLight);
      box(parent, 2.02, 0.18, 0.34, x, 0.96, z + outSign*0.18, M.stoneDark);
      [-0.96, 0.96].forEach(dx => box(parent, 0.2, 3.08, 0.32, x+dx, 2.45, z + outSign*0.16, M.stoneLight));
    }
    // Upper window (Floor 2)
    if (isStained){
      // Semi-circular arched stained glass window lifted cleanly above pediment apex!
      const wy = 6.18;
      const semi = new THREE.Mesh(new THREE.CircleGeometry(1.52, 28, 0, Math.PI), M.stained);
      semi.position.set(x, wy, z + outSign * 0.30);
      if (outSign < 0) semi.rotation.y = Math.PI;
      parent.add(semi);
      // Arch molding ring + sill
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.60, 0.15, 10, 28, Math.PI), M.stoneLight);
      ring.position.set(x, wy, z + outSign * 0.31);
      if (outSign < 0) ring.rotation.y = Math.PI;
      parent.add(ring);
      box(parent, 3.42, 0.16, 0.38, x, wy - 0.06, z + outSign*0.24, M.stoneDark);
      // Keystone medallion at crown
      box(parent, 0.50, 0.56, 0.38, x, wy + 1.66, z + outSign*0.32, M.stoneLight);
    } else {
      box(parent, 1.65, 2.75, 0.08, x, 6.72, z + outSign*0.24, M.shutter, { cast:false });
      box(parent, 1.98, 0.20, 0.34, x, 8.18, z + outSign*0.18, M.stoneLight);
      box(parent, 1.96, 0.16, 0.32, x, 5.30, z + outSign*0.18, M.stoneDark);
      [-0.92, 0.92].forEach(dx => box(parent, 0.18, 2.88, 0.30, x+dx, 6.72, z + outSign*0.16, M.stoneLight));
      if (hasUpperPediment){
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.12, 8, 20, Math.PI), M.stoneLight);
        arch.position.set(x, 8.18, z + outSign*0.28);
        if (outSign < 0) arch.rotation.y = Math.PI;
        parent.add(arch);
      }
    }
    // Carved medallion rosette below roof cornice (photos 1 & 3)
    cyl(parent, 0.28, 0.28, 0.14, x, 8.70, z + outSign*0.29, M.stoneDark, 14, { rotX: Math.PI/2, cast:false });
  }

  function buildFace(z, outSign, isFront){
    const doorW = isFront ? 2.2 : 1.75;
    const doorH = isFront ? 3.25 : 2.65;
    // Left & right main stone walls leaving portal opening
    const lw = (AXIS_X - doorW/2) - BLDG.x0;
    const rw = BLDG.x1 - (AXIS_X + doorW/2);
    box(fg, lw, H, 0.44, BLDG.x0 + lw/2, H/2, z, M.stone);
    box(fg, rw, H, 0.44, AXIS_X + doorW/2 + rw/2, H/2, z, M.stone);
    box(fg, doorW, H - doorH, 0.44, AXIS_X, doorH + (H - doorH)/2, z, M.stone);

    // Granite plinth, horizontal belt courses, dentil cornice & parapet
    box(fg, W + 0.5, 0.85, 0.58, cx, 0.425, z + outSign*0.04, M.granite);
    box(fg, W + 0.7, 0.24, 0.66, cx, 4.92, z + outSign*0.08, M.stoneLight); // floor belt
    box(fg, W + 0.85, 0.36, 0.82, cx, 9.10, z + outSign*0.16, M.stoneLight); // main cornice
    box(fg, W + 0.6, 0.75, 0.52, cx, 9.65, z + outSign*0.06, M.stone); // parapet
    box(fg, W + 0.72, 0.18, 0.64, cx, 10.05, z + outSign*0.10, M.stoneLight); // parapet cap

    // Windows along facade
    for (let x = BLDG.x0 + 3.2; x <= BLDG.x1 - 2.6; x += 5.4){
      if (Math.abs(x - AXIS_X) < 3.6) continue;
      addWindowBay(fg, x, z, outSign, false, false, false);
    }
    // Upper center window (normal shutter on Front, semi-circular stained glass on Rear!)
    addWindowBay(fg, AXIS_X, z, outSign, isFront, true, !isFront);

    // Portal surround with Corinthian pilasters & triangular pediment
    [-doorW/2 - 0.55, doorW/2 + 0.55].forEach(dx => {
      box(fg, 0.72, 4.25, 0.76, AXIS_X + dx, 2.125, z + outSign*0.26, M.stoneLight);
      box(fg, 0.92, 0.36, 0.92, AXIS_X + dx, 4.25, z + outSign*0.30, M.stoneDark); // capital
    });
    // Frieze + projecting triangular pediment
    box(fg, doorW + 2.4, 0.52, 0.92, AXIS_X, 4.55, z + outSign*0.32, M.stoneLight);
    const pedShape = new THREE.Shape();
    pedShape.moveTo(-(doorW/2 + 1.55), 0);
    pedShape.lineTo((doorW/2 + 1.55), 0);
    pedShape.lineTo(0, 1.15);
    pedShape.closePath();
    const ped = new THREE.Mesh(
      new THREE.ExtrudeGeometry(pedShape, { depth: 0.68, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 }),
      M.stoneLight
    );
    ped.position.set(AXIS_X, 4.82, z + (outSign > 0 ? 0.06 : -0.74));
    ped.castShadow = true; fg.add(ped);

    // Double dark mahogany door (slightly ajar on Front!)
    if (isFront){
      box(fg, doorW/2 - 0.03, doorH - 0.1, 0.12, AXIS_X - doorW/4, doorH/2, z - outSign*0.02, M.mahogany);
      const openLeaf = new THREE.Group();
      openLeaf.position.set(AXIS_X + doorW/2, 0, z - outSign*0.02);
      openLeaf.rotation.y = 1.15;
      box(openLeaf, doorW/2 - 0.03, doorH - 0.1, 0.12, -doorW/4, doorH/2, 0, M.mahogany);
      fg.add(openLeaf);
      // 2 ornate black wrought-iron wall lanterns (photo 1)
      [-1.72, 1.72].forEach(dx => {
        box(fg, 0.28, 0.62, 0.28, AXIS_X + dx, 2.72, z + outSign*0.72, M.lampGlow, { cast:false });
        box(fg, 0.34, 0.06, 0.34, AXIS_X + dx, 3.04, z + outSign*0.72, M.blackIron, { cast:false });
        box(fg, 0.34, 0.06, 0.34, AXIS_X + dx, 2.40, z + outSign*0.72, M.blackIron, { cast:false });
        box(fg, 0.06, 0.36, 0.06, AXIS_X + dx, 2.22, z + outSign*0.64, M.blackIron, { cast:false });
      });
      // AC condenser units placed cleanly clear of pediment & windows (Photo 1!)
      [[AXIS_X - 2.38, 5.45], [AXIS_X + 2.38, 5.45], [AXIS_X + 3.45, 2.05]].forEach(([ax, ay])=>{
        box(fg, 0.82, 0.56, 0.30, ax, ay, z + outSign*0.38, M.white, { cast:false });
        cyl(fg, 0.19, 0.19, 0.05, ax - 0.12, ay, z + outSign*0.54, M.black, 12, { rotX: Math.PI/2, cast:false });
      });
      // Front entrance stone steps
      for (let i = 0; i < 3; i++){
        box(fg, 5.6, 0.14, 0.45, AXIS_X, -0.07 - i*0.1, z + 0.55 + i*0.42, M.granite, { cast:false });
      }
    } else {
      // Rear accessibility mahogany door (closed) + concrete ramp + stainless rails (photo 3!)
      box(fg, doorW, doorH, 0.14, AXIS_X, doorH/2, z - outSign*0.02, M.mahogany);
      // Accessible concrete ramp sloping North from z=29.0 down to z=24.6
      const rampLen = 4.6;
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, rampLen), std(0xbab5aa, { roughness: 0.9 }));
      ramp.position.set(AXIS_X, -0.02, z - rampLen/2 - 0.2);
      ramp.rotation.x = 0.095;
      ramp.receiveShadow = true; fg.add(ramp);
      [-1.12, 1.12].forEach(dx => {
        const rail = cyl(fg, 0.032, 0.032, rampLen, AXIS_X + dx, 0.86, z - rampLen/2 - 0.2, M.chrome, 10, { rotX: Math.PI/2 + 0.095 });
        for (let k = 0; k < 4; k++){
          const pz = z - 0.4 - k * 1.3;
          cyl(fg, 0.03, 0.03, 0.96, AXIS_X + dx, 0.42 - k*0.11, pz, M.chrome, 10);
        }
      });
      // Yellow accessibility plaque & red fire hydrant (photo 3!)
      box(fg, 0.42, 0.30, 0.04, AXIS_X - 1.55, 1.85, z - 0.66, M.gold, { cast:false });
      cyl(fg, 0.12, 0.14, 0.72, AXIS_X + 4.8, 0.36, z - 0.85, M.fireRed, 10);
      cyl(fg, 0.16, 0.16, 0.12, AXIS_X + 4.8, 0.74, z - 0.85, M.fireRed, 10);
    }
  }

  buildFace(BLDG.zFront, +1, true);  // South Front
  buildFace(BLDG.zRear, -1, false);  // North Rear

  // East & West side enclosure walls
  const D = BLDG.zFront - BLDG.zRear, cz = (BLDG.zFront + BLDG.zRear)/2;
  [BLDG.x0, BLDG.x1].forEach(ex => {
    box(fg, 0.42, H, D, ex, H/2, cz, M.stone);
    box(fg, 0.56, 0.85, D, ex, 0.425, cz, M.granite);
    box(fg, 0.65, 0.34, D, ex, 9.10, cz, M.stoneLight);
    box(fg, 0.50, 0.75, D, ex, 9.65, cz, M.stone);
  });

  // Flat roof cornice cap (toggled with ceiling mode so overview sees inside!)
  const roof = new THREE.Group();
  box(roof, W, 0.28, D, cx, 9.40, cz, std(0x8e897f, { roughness: 0.92 }), { cast:false });
  ceilingGroups.push(roof);
  fg.add(roof);

  facadeGroups.push(fg);
  scene.add(fg);
}

/* =========================================================
   7. GRAND HERO LOBBY, TURNSTILES, U-STAIRCASE & CHANDELIER
      Matched directly to Photos 2, 4, 5, 6, 9, and Scale Photo!
   ========================================================= */
function buildGrandLobby(){
  const g = new THREE.Group(); scene.add(g);

  // Double-height lobby & stairwell terrazzo floor (y=0 in vestibule, +0.16 step past turnstiles!)
  box(g, HALL_X1 - HALL_X0, 0.24, 4.9, AXIS_X, -0.12, 44.95, M.terrazzo, { cast:false });
  box(g, HALL_X1 - HALL_X0, 0.24 + LOBBY_STEP, 13.4, AXIS_X, -0.12 + LOBBY_STEP/2, 35.8, M.terrazzo, { cast:false });
  // Marble edge nosing on the single wide step
  box(g, HALL_X1 - HALL_X0, 0.04, 0.28, AXIS_X, LOBBY_STEP + 0.01, LOBBY_STEP_Z, M.marble, { cast:false });

  // ----- 4 BRUSHED-STEEL TRIPOD TURNSTILES + BLUE LEDs + GLASS WINGS (Photos 5 & 6!) -----
  const gateZ = 44.1;
  [-1.45, -0.48, 0.48, 1.45].forEach(dx => {
    const tx = AXIS_X + dx;
    box(g, 0.24, 0.98, 1.16, tx, 0.49, gateZ, M.steel);
    box(g, 0.26, 0.04, 1.18, tx, 0.99, gateZ, M.black, { cast:false });
    // Glowing blue vertical LED strips front & back
    box(g, 0.032, 0.56, 0.03, tx, 0.42, gateZ + 0.59, M.blueLed, { cast:false });
    box(g, 0.032, 0.56, 0.03, tx, 0.42, gateZ - 0.59, M.blueLed, { cast:false });
    // Tripod metal bar arms extending sideways
    if (dx < 1.4){
      cyl(g, 0.02, 0.02, 0.72, tx + 0.48, 0.80, gateZ, M.chrome, 8, { rotZ: Math.PI/2, cast:false });
    }
    // RFID icon badge
    box(g, 0.14, 0.14, 0.02, tx, 0.82, gateZ + 0.585, M.black, { cast:false });
  });
  // Left & right clear glass barrier wings
  box(g, 1.55, 1.02, 0.04, AXIS_X - 2.38, 0.51, gateZ, M.glass, { cast:false });
  box(g, 1.55, 1.02, 0.04, AXIS_X + 2.38, 0.51, gateZ, M.glass, { cast:false });
  // Stainless frame bars on wings
  [AXIS_X - 2.38, AXIS_X + 2.38].forEach(wx => {
    box(g, 1.55, 0.04, 0.05, wx, 1.02, gateZ, M.chrome, { cast:false });
  });

  // ----- INTERIOR SIDE OF FRONT ENTRANCE (Photo 6!) -----
  const plaqueMat = new THREE.MeshStandardMaterial({ map: marblePlaqueTex, roughness: 0.35 });
  // Commemorative marble plaques flanking inside vestibule walls
  box(g, 0.05, 1.35, 0.92, HALL_X0 + 0.14, 2.25, 45.2, plaqueMat, { cast:false });
  box(g, 0.05, 1.25, 0.72, HALL_X1 - 0.14, 2.25, 44.8, plaqueMat, { cast:false });
  box(g, 0.05, 1.25, 0.72, HALL_X1 - 0.14, 2.25, 45.7, plaqueMat, { cast:false });
  // Interior triangular gold pediment over front doorway + diamond transom + air curtain + AC!
  box(g, 2.95, 0.22, 0.26, AXIS_X, 3.38, 47.02, M.cream, { cast:false });
  box(g, 3.05, 0.06, 0.28, AXIS_X, 3.52, 47.02, M.gold, { cast:false });
  const inPed = new THREE.Shape();
  inPed.moveTo(-1.75, 0); inPed.lineTo(1.75, 0); inPed.lineTo(0, 0.85); inPed.closePath();
  const inPedM = new THREE.Mesh(new THREE.ExtrudeGeometry(inPed, { depth: 0.16, bevelEnabled: false }), M.cream);
  inPedM.position.set(AXIS_X, 3.55, 46.92); g.add(inPedM);
  // Air curtain above door
  box(g, 1.55, 0.24, 0.22, AXIS_X, 3.12, 46.95, M.white, { cast:false });
  // Split AC right side of front entrance
  addSplitAC(g, AXIS_X + 2.15, 3.72, 46.95, Math.PI);
  // Red fire extinguisher on wall (photo 6!)
  addFireExt(g, HALL_X1 - 0.22, 1.75, 46.2);
  // Left wall electrical panels (photo 5!)
  box(g, 0.06, 1.15, 1.25, HALL_X0 + 0.15, 2.0, 41.2, M.shelfGrey, { cast:false });
  box(g, 0.08, 0.55, 0.42, HALL_X0 + 0.16, 1.85, 39.9, M.black, { cast:false });

  // ----- 4 RUSTICATED BEIGE/PEACH PILASTERS WITH BLACK & GOLD CAPITALS (Photo 5 & Scale Photo!) -----
  const pilasterH = 6.2;
  [[HALL_X0 + 0.45, 42.1], [HALL_X1 - 0.45, 42.1], [HALL_X0 + 0.45, 38.6], [HALL_X1 - 0.45, 38.6]].forEach(([px, pz]) => {
    box(g, 0.92, pilasterH, 0.92, px, LOBBY_STEP + pilasterH/2, pz, M.pilaster);
    // Horizontal rustication grooves
    for (let y = 1.6; y < pilasterH; y += 0.55){
      box(g, 0.96, 0.035, 0.96, px, LOBBY_STEP + y, pz, M.pilasterDark, { cast:false });
    }
    // Lower olive-taupe plinth
    box(g, 0.98, 1.15, 0.98, px, LOBBY_STEP + 0.575, pz, M.lowerWall, { cast:false });
    // Black & gold ornate Corinthian capital!
    box(g, 1.06, 0.44, 1.06, px, LOBBY_STEP + pilasterH + 0.22, pz, M.black);
    box(g, 1.12, 0.12, 1.12, px, LOBBY_STEP + pilasterH + 0.42, pz, M.gold);
    box(g, 1.12, 0.09, 1.12, px, LOBBY_STEP + pilasterH + 0.04, pz, M.gold);
  });
  // Fire extinguisher mounted on inner left pilaster (Photo 5!)
  addFireExt(g, HALL_X0 + 0.85, 1.92, 38.2);

  // ----- GRAND INFORMATION DESK (Photo 9!) -----
  const deskZ = 35.85, deskX = 40.35;
  box(g, 3.05, 1.06, 0.72, deskX, LOBBY_STEP + 0.53, deskZ, M.flutedWhite, { collider:true, floor:0, pad:0.1 });
  box(g, 3.12, 0.06, 0.78, deskX, LOBBY_STEP + 1.08, deskZ, M.marble, { cast:false });
  // Curved grey-wood central waterfall pedestal
  box(g, 0.78, 1.16, 0.82, deskX, LOBBY_STEP + 0.58, deskZ + 0.02, M.woodCabinet, { cast:false });
  // Gold engraved plaque "مكتب الاستعلامات / Information Desk"
  const plq = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({ map: deskPlaqueTex }));
  plq.position.set(deskX, LOBBY_STEP + 0.72, deskZ + 0.44); g.add(plq);
  // Desktop Dell monitor behind counter
  box(g, 0.48, 0.30, 0.04, deskX + 0.65, LOBBY_STEP + 1.28, deskZ - 0.12, M.black, { cast:false });
  // Tall grey-wood cabinet partition directly behind Info Desk with 3 prohibition signs!
  box(g, 3.15, 2.52, 0.52, deskX, LOBBY_STEP + 1.26, 33.45, M.woodCabinet, { collider:true, floor:0 });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.92), new THREE.MeshBasicMaterial({ map: signsTex }));
  sg.position.set(deskX - 0.02, LOBBY_STEP + 1.98, 33.72); g.add(sg);
  // Large wall-mounted black TV screen on dark stand (Photo 5 & 9!)
  box(g, 0.14, 2.15, 0.24, HALL_X1 - 0.55, LOBBY_STEP + 1.07, 36.8, M.mahogany);
  box(g, 0.62, 0.18, 0.45, HALL_X1 - 0.55, LOBBY_STEP + 0.09, 36.8, M.mahogany);
  box(g, 1.85, 1.06, 0.08, HALL_X1 - 0.72, LOBBY_STEP + 2.42, 37.35, M.black, { rotY: -0.22 });

  // ----- REAR ACCESSIBILITY DOOR & SINGLE TURNSTILE (Photo 2!) -----
  const rDoorX = 38.95;
  box(g, 1.38, 2.38, 0.20, rDoorX, LOBBY_STEP + 1.19, 29.26, M.mahogany);
  box(g, 1.62, 0.14, 0.26, rDoorX, LOBBY_STEP + 2.42, 29.28, M.cream, { cast:false });
  // Single stainless steel accessible swing/turnstile inside rear door alcove (Photo 2)
  box(g, 0.22, 0.96, 0.44, rDoorX + 0.35, LOBBY_STEP + 0.48, 30.8, M.steel);
  box(g, 0.78, 0.05, 0.05, rDoorX - 0.12, LOBBY_STEP + 0.85, 30.8, M.chrome, { cast:false });
  box(g, 0.74, 0.42, 0.03, rDoorX - 0.12, LOBBY_STEP + 0.60, 30.8, M.glass, { cast:false });
  addSplitAC(g, rDoorX - 0.75, LOBBY_STEP + 2.15, 32.15, Math.PI/2);

  // ----- HERO U-SHAPED WHITE-VEINED MARBLE STAIRCASE (Photos 4, 5, 9 & Scale Photo!) -----
  // Lower Flight (West side): 17 risers climbing North (-Z) from z=39.2 (y=0.16) to mid-landing z=33.0 (y=2.72)
  const f1N = 17, stW = 1.98, lx = 37.05, lRise = (MID_Y - LOBBY_STEP) / f1N, lRun = (STAIR_Z_BOT - STAIR_Z_MID) / f1N;
  for (let i = 0; i < f1N; i++){
    const h = (i + 1) * lRise;
    const z = STAIR_Z_BOT - (i + 0.5) * lRun;
    box(g, stW, h, lRun + 0.04, lx, LOBBY_STEP + h/2, z, M.marble);
    // Crisp white bullnose step tread edge
    box(g, stW + (i===0?0.12:0), 0.035, lRun + 0.06, lx, LOBBY_STEP + h - 0.015, z, M.white, { cast:false });
  }
  // Cylindrical stone newel pedestal at foot of stair (Photo 5 zoomed!)
  cyl(g, 0.18, 0.21, 1.02, lx + stW/2 - 0.06, LOBBY_STEP + 0.51, STAIR_Z_BOT - 0.12, M.pilasterDark, 14);
  cyl(g, 0.24, 0.24, 0.08, lx + stW/2 - 0.06, LOBBY_STEP + 0.04, STAIR_Z_BOT - 0.12, M.marble, 14);

  // Sloped wrought-iron balustrade + gilded leaf medallions on lower flight
  const lLen = Math.hypot(MID_Y - LOBBY_STEP, STAIR_Z_BOT - STAIR_Z_MID);
  const lAng = Math.atan2(MID_Y - LOBBY_STEP, STAIR_Z_BOT - STAIR_Z_MID);
  const railX = lx + stW/2 - 0.06;
  const lHand = cyl(g, 0.038, 0.038, lLen, railX, LOBBY_STEP + (MID_Y-LOBBY_STEP)/2 + 0.96, (STAIR_Z_BOT + STAIR_Z_MID)/2, M.chrome, 10);
  lHand.rotation.x = Math.PI/2 + lAng;
  for (let i = 0; i <= f1N; i += 2){
    const rz = STAIR_Z_BOT - i * lRun;
    const ry = LOBBY_STEP + i * lRise;
    box(g, 0.04, 0.96, 0.04, railX, ry + 0.48, rz, M.blackIron, { cast:false });
    if (i % 4 === 2) box(g, 0.05, 0.34, 0.14, railX, ry + 0.52, rz, M.gold, { cast:false });
  }

  // Mid-Landing spanning the North end of stairwell (y = 2.72 m!)
  box(g, HALL_X1 - HALL_X0, 0.28, 3.85, AXIS_X, MID_Y - 0.14, 31.08, M.marble);
  // Decorative wrought-iron railing across the mid-landing front edge (with gold leaves — Photo 4!)
  const landRailW = 2.25;
  box(g, landRailW, 0.05, 0.06, 39.18, MID_Y + 0.98, 32.96, M.chrome, { cast:false });
  box(g, landRailW, 0.04, 0.04, 39.18, MID_Y + 0.10, 32.96, M.blackIron, { cast:false });
  for (let i = 0; i <= 10; i++){
    const bx = 38.08 + i * (landRailW / 10);
    box(g, 0.035, 0.95, 0.035, bx, MID_Y + 0.48, 32.96, M.blackIron, { cast:false });
    if (i === 2 || i === 5 || i === 8){
      box(g, 0.14, 0.36, 0.04, bx, MID_Y + 0.52, 32.96, M.gold, { cast:false }); // gilded leaf ornament
    }
  }

  // Upper Flight (East side, directly above Info Desk cabinet!): 15 risers climbing South (+Z) from z=33.0 (y=2.72) to z=39.2 (y=5.00)
  const f2N = 15, ux = 41.28, uRise = (FLOOR_H - MID_Y) / f2N, uRun = (STAIR_Z_BOT - STAIR_Z_MID) / f2N;
  for (let i = 0; i < f2N; i++){
    const yTop = MID_Y + (i + 1) * uRise;
    const z = STAIR_Z_MID + (i + 0.5) * uRun;
    box(g, stW, 0.32, uRun + 0.05, ux, yTop - 0.16, z, M.marble);
    box(g, stW, 0.035, uRun + 0.06, ux, yTop - 0.015, z, M.white, { cast:false });
  }
  // Smooth sloped underside soffit (clearly seen above Info Desk in Photo 5!)
  const uLen = Math.hypot(FLOOR_H - MID_Y, STAIR_Z_BOT - STAIR_Z_MID);
  const uAng = Math.atan2(FLOOR_H - MID_Y, STAIR_Z_BOT - STAIR_Z_MID);
  const soffit = box(g, stW + 0.08, 0.22, uLen, ux, (MID_Y + FLOOR_H)/2 - 0.26, (STAIR_Z_BOT + STAIR_Z_MID)/2, M.cream);
  soffit.rotation.x = -uAng;
  // Upper flight wrought-iron handrail
  const uHand = cyl(g, 0.038, 0.038, uLen, ux - stW/2 + 0.06, (MID_Y + FLOOR_H)/2 + 0.96, (STAIR_Z_BOT + STAIR_Z_MID)/2, M.chrome, 10);
  uHand.rotation.x = Math.PI/2 - uAng;

  // Inner stairwell two-tone walls wrapping the landing
  box(g, 0.24, ATRIUM_H, 10.0, HALL_X0 - 0.1, ATRIUM_H/2, 34.2, M.wallIn);
  box(g, 0.24, ATRIUM_H, 10.0, HALL_X1 + 0.1, ATRIUM_H/2, 34.2, M.wallIn);

  // ----- INNER PLASTER LINER ON NORTH & SOUTH EXTERIOR WALLS (removes stone blocks inside!) -----
  box(g, HALL_X1 - HALL_X0 + 0.2, ATRIUM_H, 0.08, AXIS_X, ATRIUM_H/2, 29.24, M.wallIn, { cast:false });
  box(g, HALL_X1 - HALL_X0 + 0.2, ATRIUM_H - 3.3, 0.08, AXIS_X, 3.3 + (ATRIUM_H - 3.3)/2, 47.14, M.wallIn, { cast:false });

  // ----- INTERIOR ARCHED STAINED-GLASS WINDOW & ROUND WALL CLOCK (Photo 4!) -----
  const innerSemi = new THREE.Mesh(new THREE.CircleGeometry(1.52, 28, 0, Math.PI), M.stained);
  innerSemi.position.set(AXIS_X, 6.18, 29.31);
  g.add(innerSemi);
  const archFrame = new THREE.Mesh(new THREE.TorusGeometry(1.60, 0.12, 10, 28, Math.PI), M.lowerWall);
  archFrame.position.set(AXIS_X, 6.18, 29.32); g.add(archFrame);
  // Circular wall clock centered below window!
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.28, 24), new THREE.MeshBasicMaterial({ map: clockTex }));
  clk.position.set(AXIS_X, 5.15, 29.32); g.add(clk);

  // ----- GRAND TIERED NEO-MAMLUK BRASS CHANDELIER (Photos 4, 5 & Scale Photo!) -----
  const chand = new THREE.Group();
  chand.position.set(AXIS_X, 7.38, 36.2);
  chand.scale.set(0.88, 0.88, 0.88);
  // Hanging suspension chains from atrium coffered ceiling (y=9.2)
  for (let i = 0; i < 4; i++){
    const a = i/4 * Math.PI*2 + Math.PI/4;
    const ch = cyl(chand, 0.025, 0.025, 2.05, Math.cos(a)*0.46, 1.0, Math.sin(a)*0.46, M.brass, 6, { cast:false });
    ch.rotation.z = Math.cos(a) * 0.24;
    ch.rotation.x = -Math.sin(a) * 0.24;
  }
  // Ornate pierced brass tiers with golden trim rings
  cyl(chand, 1.32, 1.18, 0.34, 0, 0.34, 0, M.brass, 24);
  cyl(chand, 1.34, 1.34, 0.06, 0, 0.50, 0, M.gold, 24, { cast:false });
  cyl(chand, 1.20, 1.20, 0.05, 0, 0.18, 0, M.gold, 24, { cast:false });
  cyl(chand, 0.88, 0.72, 0.36, 0, -0.02, 0, M.brass, 20);
  cyl(chand, 0.42, 0.14, 0.42, 0, -0.42, 0, M.brass, 14);
  // Glowing frosted amber candle globes ringing the upper & lower tiers
  for (let i = 0; i < 16; i++){
    const a = i/16 * Math.PI*2;
    cyl(chand, 0.062, 0.044, 0.22, Math.cos(a)*1.38, 0.62, Math.sin(a)*1.38, M.lampGlow, 10, { cast:false });
  }
  for (let i = 0; i < 8; i++){
    const a = i/8 * Math.PI*2;
    cyl(chand, 0.052, 0.036, 0.18, Math.cos(a)*0.88, 0.12, Math.sin(a)*0.88, M.lampGlow, 10, { cast:false });
  }
  cyl(chand, 0.12, 0.04, 0.24, 0, -0.66, 0, M.lampGlow, 10, { cast:false });
  g.add(chand);

  // Double-height gold-trimmed coffered atrium ceiling (toggled with ceilings!)
  const atriumCeil = new THREE.Group();
  box(atriumCeil, HALL_X1 - HALL_X0 + 0.6, 0.22, 18.2, AXIS_X, ATRIUM_H + 0.11, 38.2, M.cream, { cast:false });
  // Gold molding coffer frames
  [33.8, 39.2, 44.6].forEach(cz => {
    box(atriumCeil, 5.4, 0.10, 0.14, AXIS_X, ATRIUM_H - 0.06, cz - 2.1, M.gold, { cast:false });
    box(atriumCeil, 5.4, 0.10, 0.14, AXIS_X, ATRIUM_H - 0.06, cz + 2.1, M.gold, { cast:false });
    box(atriumCeil, 0.14, 0.10, 4.3, AXIS_X - 2.7, ATRIUM_H - 0.06, cz, M.gold, { cast:false });
    box(atriumCeil, 0.14, 0.10, 4.3, AXIS_X + 2.7, ATRIUM_H - 0.06, cz, M.gold, { cast:false });
  });
  // Recessed fluorescent grid panels over front turnstiles (Photo 6!)
  [-1.3, 1.3].forEach(dx => box(atriumCeil, 0.72, 0.04, 1.45, AXIS_X + dx, ATRIUM_H - 0.03, 44.5, M.fluor, { cast:false }));
  ceilingGroups.push(atriumCeil);
  g.add(atriumCeil);
}

/* =========================================================
   8. HERO INTERIORS FROM PHOTOS 7, 8, 10, 11
   ========================================================= */
// Floor 2 Left Corridor Glass Partition Door with Smart-Lock (Photo 7!)
function buildF2GlassDoor(parent){
  const gx = 35.95, gz = 39.5, gy = FLOOR_H;
  // Clear glass panels spanning corridor width
  box(parent, 0.08, 3.05, 3.4, gx, gy + 1.525, gz, M.glass, { cast:false });
  // Aluminum perimeter & center door frame
  box(parent, 0.12, 0.10, 3.48, gx, gy + 3.05, gz, M.white, { cast:false });
  [-1.70, -0.58, 0.58, 1.70].forEach(dz => box(parent, 0.11, 3.08, 0.08, gx, gy + 1.54, gz + dz, M.white, { cast:false }));
  // Black vertical biometric/keypad smart-lock panel (Photo 7!)
  box(parent, 0.10, 3.02, 0.42, gx, gy + 1.51, gz - 0.78, M.black, { cast:false });
  box(parent, 0.12, 0.24, 0.10, gx, gy + 1.36, gz - 0.78, M.steel, { cast:false });
  // Flanking red & yellow fire extinguishers (Photo 7!)
  addFireExt(parent, gx + 0.32, gy + 0.25, gz + 1.45, false);
  addFireExt(parent, gx + 0.32, gy + 0.25, gz - 1.45, true);
  // Subtle collision leave doorway openable for walking
  addCol(1, gx - 0.1, gx + 0.1, gz - 1.72, gz - 0.58);
  addCol(1, gx - 0.1, gx + 0.1, gz + 0.58, gz + 1.72);
}

// Ceiling fans + ornate gold skylight panel for Floor 2 corridors (Photos 7 & 8!)
function addCorridorCeilingDetails(parent, x1, x2, zc, fy, wallH){
  const g = new THREE.Group();
  const len = x2 - x1;
  box(g, len, 0.12, 3.45, (x1+x2)/2, fy + wallH + 0.06, zc, M.cream, { cast:false });
  // Recessed gold ornate skylight / decorative panel
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.0), new THREE.MeshBasicMaterial({ map: goldSkylightTex }));
  sky.rotation.x = Math.PI/2;
  sky.position.set((x1+x2)/2, fy + wallH - 0.02, zc);
  g.add(sky);
  // Fluorescent lights + ceiling fans
  for (let x = x1 + 3.2; x < x2 - 2.2; x += 5.4){
    box(g, 0.95, 0.04, 0.42, x, fy + wallH - 0.03, zc, M.fluor, { cast:false });
    if (Math.abs(x - (x1+x2)/2) > 2.0){
      const fan = new THREE.Group();
      fan.position.set(x, fy + wallH - 0.55, zc);
      cyl(fan, 0.03, 0.03, 0.52, 0, 0.26, 0, M.steel, 6, { cast:false });
      cyl(fan, 0.14, 0.14, 0.08, 0, 0, 0, M.cream, 10, { cast:false });
      for (let b = 0; b < 3; b++){
        const a = b/3 * Math.PI*2;
        const bl = box(fan, 0.62, 0.015, 0.11, Math.cos(a)*0.36, 0, Math.sin(a)*0.36, M.white, { cast:false });
        bl.rotation.y = -a;
      }
      g.add(fan);
      fanBlades.push(fan);
    }
  }
  ceilingGroups.push(g);
  parent.add(g);
}

// Arabic Books Hall — Mobile High-Density Compact Shelving + Corinthian Pilasters (Photo 10!)
function furnishArabicBooksHero(parent, r, fy, floor){
  const bookMats = [0x6e372c, 0x2c5145, 0x99783f, 0x2a3d52, 0x5c4632, 0x8d8169].map(c => std(c, { roughness: 0.78 }));
  // Smooth warm plaster liner on North exterior wall + dark double doorway frame (Photo 10!)
  box(parent, r.w, WALL_H1, 0.08, r.cx, fy + WALL_H1/2, r.z1 - 0.12, M.wallIn, { cast:false });
  box(parent, 2.05, 2.85, 0.14, r.cx, fy + 1.425, r.z1 - 0.06, M.mahogany, { cast:false });
  // Interior warm lighting down the aisle so shelves & cranks shine brightly
  [34.5, 40.5, 44.5].forEach(lz => {
    const pt = new THREE.PointLight(0xfff1d6, 0.75, 14, 1.4);
    pt.position.set(r.cx, fy + 3.9, lz); parent.add(pt);
  });
  // Tall classical pilasters with Corinthian capitals lining both sides (Photo 10!)
  [33.0, 38.0, 43.0].forEach(pz => {
    [r.x1 + 0.35, r.x2 - 0.35].forEach(px => {
      box(parent, 0.62, WALL_H1, 0.62, px, fy + WALL_H1/2, pz, M.pilaster);
      box(parent, 0.80, 0.42, 0.80, px, fy + WALL_H1 - 0.32, pz, M.stoneLight, { cast:false });
    });
  });
  // Mobile compact shelving carriages (light grey steel panels + black 3-spoke hand cranks!)
  const aisleX = (r.x1 + r.x2) / 2;
  for (let side of [-1, 1]){
    for (let z = r.z1 + 1.4; z < r.z2 - 1.2; z += 1.65){
      const sx = aisleX + side * 2.35;
      const unitW = 2.95, unitH = 2.55, unitD = 0.68;
      box(parent, unitW, unitH, unitD, sx, fy + unitH/2, z, M.shelfGrey);
      // Black 3-spoke hand-crank wheel facing the center aisle!
      const hx = sx - side * (unitW/2 + 0.08);
      cyl(parent, 0.05, 0.05, 0.14, hx, fy + 1.15, z, M.black, 8, { rotZ: Math.PI/2, cast:false });
      for (let sp = 0; sp < 3; sp++){
        const a = sp/3 * Math.PI*2;
        const arm = box(parent, 0.03, 0.24, 0.04, hx - side*0.06, fy + 1.15 + Math.cos(a)*0.11, z + Math.sin(a)*0.11, M.black, { cast:false });
        arm.rotation.x = a;
      }
      // Colorful books peeking inside end shelves
      for (let lv = 0; lv < 5; lv++){
        for (let b = 0; b < 4; b++){
          box(parent, 0.42, 0.26 + seeded(z+lv*7+b)*0.08, 0.12, sx - side*0.95, fy + 0.38 + lv*0.44, z - 0.20 + b*0.13, bookMats[(lv+b)%bookMats.length], { cast:false });
        }
      }
      addCol(floor, sx - unitW/2, sx + unitW/2, z - unitD/2, z + unitD/2);
    }
  }
  // Rolling metal book trolley cart (Photo 10!)
  const tx = aisleX + 0.72, tz = r.z2 - 4.1;
  box(parent, 0.62, 0.04, 0.92, tx, fy + 0.45, tz, M.metalShelf, { cast:false });
  box(parent, 0.62, 0.04, 0.92, tx, fy + 0.85, tz, M.metalShelf, { cast:false });
  [-0.28, 0.28].forEach(dx => [-0.42, 0.42].forEach(dz => cyl(parent, 0.025, 0.025, 1.05, tx+dx, fy+0.55, tz+dz, M.metalShelf, 6, { cast:false })));
  // Security dome camera above dark-framed double doorway
  const cam = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), M.white);
  cam.position.set(aisleX, fy + 3.25, r.z1 + 0.35); parent.add(cam);
}

// Technical Operations Room — Oak Parquet Floor, White French Windows, Metal Shelves & Back-to-Back Dell Desks (Photo 11!)
function furnishTechOpsHero(parent, r, fy, floor){
  const bookMats = [0x723d31, 0x31564a, 0x9b7941, 0x33475c, 0x624c39].map(c => std(c, { roughness: 0.78 }));
  // Interior plaster liner on South exterior wall + warm interior light
  box(parent, r.w, WALL_H2, 0.08, r.cx, fy + WALL_H2/2, r.z2 - 0.24, M.wallIn, { cast:false });
  const techLight = new THREE.PointLight(0xfff4df, 0.85, 16, 1.3);
  techLight.position.set(r.cx, fy + 3.6, r.cz); parent.add(techLight);
  // Grey slotted-angle metal bookshelves lining North back wall packed with books
  for (let x = r.x1 + 1.0; x < r.x2 - 1.0; x += 1.45){
    box(parent, 1.38, 2.35, 0.42, x, fy + 1.175, r.z1 + 0.38, M.metalShelf);
    for (let lv = 0; lv < 5; lv++){
      for (let b = 0; b < 8; b++){
        box(parent, 0.12, 0.25 + seeded(x+lv*13+b)*0.09, 0.28, x - 0.52 + b*0.14, fy + 0.36 + lv*0.42, r.z1 + 0.40, bookMats[(lv+b)%bookMats.length], { cast:false });
      }
    }
  }
  // Tall white French grid windows on South exterior wall (proud of interior plaster liner)
  for (let x = r.x1 + 2.2; x < r.x2 - 1.5; x += 4.2){
    box(parent, 1.58, 2.48, 0.08, x, fy + 1.98, r.z2 - 0.29, M.white, { cast:false });
    box(parent, 1.34, 2.24, 0.10, x, fy + 1.98, r.z2 - 0.30, M.glass, { cast:false });
    // French grid mullions
    box(parent, 0.06, 2.24, 0.11, x, fy + 1.98, r.z2 - 0.30, M.white, { cast:false });
    box(parent, 1.34, 0.06, 0.11, x, fy + 1.98, r.z2 - 0.30, M.white, { cast:false });
    // 3 cataloger desks distributed under each window!
    addDeskPC(parent, x, fy, r.z2 - 1.05, Math.PI, floor);
  }
  // Two back-to-back rows of warm honey-wood desks in the center (Photo 11!)
  for (let rowZ of [r.cz - 0.55, r.cz + 0.55]){
    const facing = rowZ < r.cz ? Math.PI : 0;
    for (let x = r.x1 + 2.8; x < r.x2 - 2.6; x += 2.1){
      addDeskPC(parent, x, fy, rowZ, facing, floor);
    }
  }
  // Cardboard boxes stacked near right corner (Photo 11!)
  box(parent, 0.46, 0.36, 0.42, r.x2 - 1.1, fy + 0.18, r.z1 + 1.15, M.cardboard);
  box(parent, 0.42, 0.34, 0.38, r.x2 - 1.1, fy + 0.53, r.z1 + 1.15, M.cardboard);
}

function addDeskPC(parent, x, fy, z, rotY, floor){
  const g = new THREE.Group(); g.position.set(x, fy, z); g.rotation.y = rotY;
  box(g, 1.38, 0.06, 0.72, 0, 0.75, 0, M.woodWarm);
  [[-0.62, -0.30], [0.62, -0.30], [-0.62, 0.30], [0.62, 0.30]].forEach(([dx,dz]) => box(g, 0.06, 0.74, 0.06, dx, 0.37, dz, M.woodWarm, { cast:false }));
  // Dell monitor + SFF tower + keyboard
  box(g, 0.52, 0.33, 0.03, 0, 1.02, -0.16, M.black, { cast:false });
  box(g, 0.14, 0.16, 0.10, 0, 0.84, -0.16, M.black, { cast:false });
  box(g, 0.34, 0.10, 0.28, -0.36, 0.83, -0.14, M.black, { cast:false }); // SFF Dell desktop
  box(g, 0.42, 0.02, 0.15, 0, 0.79, 0.16, M.black, { cast:false }); // keyboard
  // Swivel chair
  box(g, 0.50, 0.08, 0.48, 0, 0.48, 0.58, M.seatDark, { cast:false });
  box(g, 0.50, 0.52, 0.07, 0, 0.76, 0.80, M.seatDark, { cast:false });
  cyl(g, 0.04, 0.04, 0.44, 0, 0.24, 0.58, M.black, 8, { cast:false });
  parent.add(g);
  addCol(floor, x - 0.65, x + 0.65, z - 0.35, z + 0.35);
}

/* =========================================================
   9. GENERIC ROOM WALLS, DOORS & FURNISHINGS
   ========================================================= */
function buildRoomWall(parent, floor, fy, wallH, axis, fixed, s, e, hasDoor){
  const len = e - s; if (len < 0.2) return;
  const gap = hasDoor ? Math.min(1.22, len * 0.48) : 0;
  const c = (s + e) / 2;
  const segs = hasDoor ? [[s, c - gap/2], [c + gap/2, e]] : [[s, e]];
  segs.forEach(([a, b]) => {
    if (b - a < 0.1) return;
    if (axis === 'x'){
      box(parent, b - a, wallH, WALL_T, (a+b)/2, fy + wallH/2, fixed, M.wallIn);
      addCol(floor, a, b, fixed - WALL_T/2, fixed + WALL_T/2);
    } else {
      box(parent, WALL_T, wallH, b - a, fixed, fy + wallH/2, (a+b)/2, M.wallIn);
      addCol(floor, fixed - WALL_T/2, fixed + WALL_T/2, a, b);
    }
  });
  if (hasDoor){
    // Transom wall above door + dark mahogany door leaf slightly open
    if (axis === 'x'){
      box(parent, gap, wallH - 2.38, WALL_T, c, fy + 2.38 + (wallH - 2.38)/2, fixed, M.cream, { cast:false });
      const dl = new THREE.Group(); dl.position.set(c - gap/2, fy, fixed); dl.rotation.y = 0.42;
      box(dl, gap, 2.35, 0.08, gap/2, 1.175, 0, M.mahogany); parent.add(dl);
    } else {
      box(parent, WALL_T, wallH - 2.38, gap, fixed, fy + 2.38 + (wallH - 2.38)/2, c, M.cream, { cast:false });
      const dl = new THREE.Group(); dl.position.set(fixed, fy, c - gap/2); dl.rotation.y = -Math.PI/2 + 0.42;
      box(dl, gap, 2.35, 0.08, gap/2, 1.175, 0, M.mahogany); parent.add(dl);
    }
  }
}

function furnishGeneric(parent, type, r, fy, floor){
  if (type === 'rd'){
    const nx = Math.max(1, Math.min(3, Math.floor((r.w - 1.2) / 2.6)));
    const nz = Math.max(1, Math.min(2, Math.floor((r.d - 1.2) / 2.6)));
    for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++){
      const x = r.x1 + 1.0 + (ix + 0.5) * (r.w - 2.0) / nx;
      const z = r.z1 + 1.0 + (iz + 0.5) * (r.d - 2.0) / nz;
      box(parent, 1.75, 0.07, 0.92, x, fy + 0.76, z, M.woodWarm);
      [[-0.78,-0.38],[0.78,-0.38],[-0.78,0.38],[0.78,0.38]].forEach(([dx,dz])=>box(parent,0.06,0.74,0.06,x+dx,fy+0.37,z+dz,M.mahogany,{cast:false}));
      [-0.48, 0.48].forEach(dx => {
        box(parent, 0.42, 0.07, 0.42, x+dx, fy+0.47, z+0.68, M.seatDark, { cast:false });
        box(parent, 0.42, 0.07, 0.42, x+dx, fy+0.47, z-0.68, M.seatDark, { cast:false });
      });
      addCol(floor, x-0.88, x+0.88, z-0.46, z+0.46);
    }
  } else if (type === 'bk'){
    const alongZ = r.d >= r.w;
    const rows = Math.max(1, Math.min(3, Math.floor(((alongZ ? r.w : r.d) - 1.0) / 1.7)));
    const len = Math.max(1.8, (alongZ ? r.d : r.w) - 1.6);
    const bm = [0x6d362d, 0x2d5144, 0x997940, 0x2c3e52].map(c => std(c));
    for (let i = 0; i < rows; i++){
      const pos = (alongZ ? r.x1 : r.z1) + 0.9 + (i + 0.5) * ((alongZ ? r.w : r.d) - 1.8) / rows;
      const cx = alongZ ? pos : r.cx, cz = alongZ ? r.cz : pos;
      box(parent, alongZ ? 0.58 : len, 2.25, alongZ ? len : 0.58, cx, fy + 1.125, cz, M.shelfGrey);
      for (let lv = 0; lv < 4; lv++){
        box(parent, alongZ ? 0.62 : len-0.2, 0.26, alongZ ? len-0.2 : 0.62, cx, fy + 0.42 + lv*0.48, cz, bm[(i+lv)%bm.length], { cast:false });
      }
    }
  } else if (type === 'ad'){
    addDeskPC(parent, r.cx, fy, r.cz, 0, floor);
    if (r.w > 7) addDeskPC(parent, r.cx - 2.3, fy, r.cz, 0, floor);
  } else if (type === 'sv'){
    box(parent, Math.min(r.w - 1.2, 2.6), 1.02, 0.55, r.cx, fy + 0.51, r.cz, M.woodWarm);
    box(parent, Math.min(r.w - 1.1, 2.7), 0.06, 0.62, r.cx, fy + 1.04, r.cz, M.marble, { cast:false });
    // سيرفر/معدات لمسح رقمي
    if (r.w > 4) {
      box(parent, 0.7, 1.8, 0.7, r.x1 + 0.8, fy + 0.9, r.z1 + 0.8, M.blackIron, { cast:false });
      box(parent, 0.62, 0.06, 0.62, r.x1 + 0.8, fy + 1.45, r.z1 + 0.82, M.blueLed, { cast:false });
      box(parent, 0.62, 0.06, 0.62, r.x1 + 0.8, fy + 1.25, r.z1 + 0.82, M.blueLed, { cast:false });
    }
  } else if (type === 'wc'){
    const n = Math.max(1, Math.min(3, Math.floor(r.w / 1.45)));
    for (let i = 0; i < n; i++){
      const x = r.x1 + (i + 0.5) * r.w / n;
      cyl(parent, 0.24, 0.2, 0.42, x, fy + 0.21, r.z2 - 0.55, M.white, 12);
      box(parent, 0.54, 0.08, 0.42, x, fy + 0.82, r.z1 + 0.42, M.white, { cast:false });
      box(parent, 0.48, 0.62, 0.03, x, fy + 1.28, r.z1 + 0.20, M.glass, { cast:false });
    }
  }
}

/* =========================================================
   10. ASSEMBLE BOTH FLOORS
   ========================================================= */
function buildFloors(){
  FLOOR_DATA.forEach((f, fi) => {
    const fg = new THREE.Group(); scene.add(fg);
    f.group = fg; floorGroups.push(fg);
    const fy = f.y, wh = f.wallH;

    f.rooms.forEach((rm, ri) => {
      const [name, x1, z1, x2, z2, type, door] = rm;
      const w = x2 - x1, d = z2 - z1, cx = (x1 + x2)/2, cz = (z1 + z2)/2;
      const rect = { x1, z1, x2, z2, w, d, cx, cz };

      // Skip floor slab duplication inside core ground atrium (already built cleanly with step!)
      const isCoreAtrium = (fi === 0 && (name === 'المدخل الرئيسي' || name === 'الممر المركزي' || name === 'سلم للطابق الثاني' || name === 'مدخل ذوي الهمم' || name === 'استقبال'));
      if (!isCoreAtrium){
        let floorMat = M.terrazzo;
        if (fi === 0) {
          // الدور الأول (الأرضي): رخام/بلاط طبيعي كما بالصور
          if (type === 'h' || type === 'h_f2_l' || type === 'h_f2_r') floorMat = M.corridorMarble || M.corrTile;
          else if (type === 'st') floorMat = M.marble;
          else if (type === 'wc') floorMat = M.wcTile;
          else if (type === 'bk_hero' || type === 'bk') floorMat = M.corridorMarble || M.terrazzo;
          else floorMat = M.corridorMarble || M.terrazzo; // rooms on ground floor marble
        } else {
          // الدور الثاني: قاعات باركيه خشب، الممرات والسلالم رخام/بلاط
          if (type === 'h_f2_l' || type === 'h_f2_r' || type === 'h') floorMat = M.corridorMarble || M.corrTile;
          else if (type === 'st') floorMat = M.marble;
          else if (type === 'wc') floorMat = M.wcTile;
          else floorMat = M.woodFloor; // all rooms parquet
        }
        const slab = box(fg, w, 0.22, d, cx, fy - 0.11, cz, floorMat, {
          cast: false, pick: true, userData: { floor: fi, index: ri }
        });
        roomEntries.push({ name, floor: fi, index: ri, type, rect, mesh: slab, center: [cx, cz] });
      } else {
        // Invisible click target plane inside lobby/stair spaces so clicking picks them cleanly!
        const hit = new THREE.Mesh(
          new THREE.PlaneGeometry(w, d),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hit.rotation.x = -Math.PI/2; hit.position.set(cx, fy + LOBBY_STEP + 0.04, cz);
        hit.userData = { floor: fi, index: ri }; pickables.push(hit); fg.add(hit);
        roomEntries.push({ name, floor: fi, index: ri, type, rect, mesh: hit, center: [cx, cz] });
      }

      // Room walls (skip outer facade edges & open corridors/stairwell)
      const isCorridor = type.startsWith('h') || type === 'st' || type === 'ds' || name === 'مدخل ذوي الهمم';
      if (!isCorridor){
        if (Math.abs(z1 - BLDG.zRear) > 0.6) buildRoomWall(fg, fi, fy, wh, 'x', z1, x1, x2, door === 'n');
        if (Math.abs(z2 - BLDG.zFront) > 0.6) buildRoomWall(fg, fi, fy, wh, 'x', z2, x1, x2, door === 's');
        if (Math.abs(x1 - BLDG.x0) > 0.6) buildRoomWall(fg, fi, fy, wh, 'z', x1, z1, z2, door === 'w');
        if (Math.abs(x2 - BLDG.x1) > 0.6) buildRoomWall(fg, fi, fy, wh, 'z', x2, z1, z2, door === 'e');

        // Ceiling slab (toggleable)
        const cg = new THREE.Group();
        box(cg, w, 0.14, d, cx, fy + wh + 0.07, cz, M.cream, { cast:false });
        box(cg, Math.min(1.1, w*0.35), 0.04, Math.min(0.45, d*0.25), cx, fy + wh - 0.02, cz, M.fluor, { cast:false });
        ceilingGroups.push(cg); fg.add(cg);
      }

      // Hero & generic furnishings
      const rtype = (name.toLowerCase().includes('it') || name.includes('آي تي') || name.includes('حاسب')) ? 'it' : type;
      if (type === 'bk_hero') furnishArabicBooksHero(fg, rect, fy, fi);
      else if (type === 'tech') furnishTechOpsHero(fg, rect, fy, fi);
      else if (!isCorridor) furnishGeneric(fg, rtype, rect, fy, fi);

      // Room floating Arabic label
      addLabel(fg, name, cx, fy + wh + 0.55, cz, w);
    });

    // Floor 2 special architectural details (Photos 7 & 8!)
    if (fi === 1){
      buildF2GlassDoor(fg);
      addCorridorCeilingDetails(fg, 15.0, 36.0, 39.5, fy, wh);
      addCorridorCeilingDetails(fg, 42.4, 66.2, 39.5, fy, wh);
      // Fire extinguisher at far east dead end (Photo 8!)
      addFireExt(fg, 65.8, fy + 1.55, 39.5);
      // Guardrail overlooking the double-height atrium on Floor 2 landing edge!
      box(fg, 6.4, 0.06, 0.06, AXIS_X, fy + 1.0, 42.6, M.chrome, { cast:false });
      for (let bx = HALL_X0 + 0.3; bx < HALL_X1; bx += 0.45){
        box(fg, 0.03, 1.0, 0.03, bx, fy + 0.5, 42.6, M.blackIron, { cast:false });
      }
      // Subtle lobby floor-2 parapet around stairwell void
      box(fg, 4.3, 0.06, 0.06, 38.15, fy + 1.0, 39.2, M.chrome, { cast:false });
    }
  });
}

/* =========================================================
   11. INTERACTIVE UI, PHOTO COMPARE & SCALE CALCULATOR
   ========================================================= */
function findPhotoForRoom(name){
  return REF_PHOTOS.find(p => p.rooms.includes(name)) || null;
}

function renderPresets(){
  const nav = $('presets'); nav.innerHTML = '';
  PRESETS.forEach(p => {
    const b = document.createElement('button');
    b.className = 'preset-pill'; b.dataset.id = p.id; b.textContent = p.label;
    b.onclick = () => applyPreset(p.id);
    nav.appendChild(b);
  });
}

function applyPreset(id){
  const p = PRESETS.find(x => x.id === id); if (!p) return;
  document.querySelectorAll('.preset-pill').forEach(b => b.classList.toggle('active', b.dataset.id === id));
  setFacade(p.facade !== false);
  setCeilings(Boolean(p.ceil));
  if (p.mode === 'overview'){
    mode = 'overview'; $('mode-overview').classList.add('active'); $('mode-walk').classList.remove('active');
    controls.enabled = true; $('minimap').classList.remove('show'); $('walkpad').style.display = 'none';
    setActiveFloor(p.floor);
    labelSprites.forEach(s => s.visible = showLabels && !p.ceil);
    camAnim = { fromP: camera.position.clone(), toP: new THREE.Vector3(...p.pos), fromT: controls.target.clone(), toT: new THREE.Vector3(...p.target), t: 0 };
  } else {
    mode = 'walk'; $('mode-walk').classList.add('active'); $('mode-overview').classList.remove('active');
    controls.enabled = false; $('walkpad').style.display = matchMedia('(pointer:coarse)').matches ? 'grid' : 'none';
    $('minimap').classList.add('show');
    activeFloor = p.floor;
    setActiveFloor(p.floor, true);
    labelSprites.forEach(s => s.visible = false);
    camera.position.set(...p.pos);
    yaw = p.yaw || 0; pitch = p.pitch || 0;
    camera.rotation.set(pitch, yaw, 0);
  }
  const photo = REF_PHOTOS.find(r => r.preset === id);
  if (photo){
    highlightRefCard(photo.id);
    const matched = roomEntries.find(e => photo.rooms.includes(e.name));
    if (matched) showRoom(matched);
  }
  setNotice(`لقطة: ${p.label}`);
}

function setActiveFloor(floor, keepWalk=false){
  activeFloor = floor;
  floorGroups.forEach((g, i) => {
    g.visible = (mode === 'walk' && keepWalk) ? true : (floor === -1 || floor === i);
  });
  document.querySelectorAll('#floor-all,#floor-1,#floor-2').forEach(b => b.classList.remove('active'));
  $(floor === -1 ? 'floor-all' : `floor-${floor + 1}`).classList.add('active');
}

function setCeilings(v){
  showCeilings = v;
  ceilingGroups.forEach(g => g.visible = v);
  $('toggle-ceiling').classList.toggle('active', v);
}
function setFacade(v){
  showFacade = v;
  facadeGroups.forEach(g => g.visible = v);
  $('toggle-facade').classList.toggle('active', v);
}
function setLabels(v){
  showLabels = v;
  labelSprites.forEach(s => s.visible = v && mode === 'overview' && !showCeilings);
  $('toggle-labels').classList.toggle('active', v);
}

function toggleMood(){
  isEvening = !isEvening;
  $('toggle-mood').textContent = isEvening ? '🌙' : '☀';
  if (isEvening){
    scene.background = new THREE.Color(0x16202b);
    scene.fog = new THREE.Fog(0x16202b, 65, 165);
    hemiLight.intensity = 0.28; hemiLight.color.setHex(0x88a4cc);
    sunLight.intensity = 0.22; sunLight.color.setHex(0xa8c2e8);
    rimLight.intensity = 0.14;
    lobbyGlowLight.intensity = 2.6;
    M.stained.emissiveIntensity = 0.18;
    M.lampGlow.emissiveIntensity = 2.4;
    M.blueLed.emissiveIntensity = 2.6;
    setNotice('تم تفعيل الإضاءة المسائية (توهّج النجفة وبوابات الدخول)');
  } else {
    scene.background = new THREE.Color(0xc5d5e2);
    scene.fog = new THREE.Fog(0xc5d5e2, 85, 200);
    hemiLight.intensity = 0.72; hemiLight.color.setHex(0xf5efe0);
    sunLight.intensity = 1.38; sunLight.color.setHex(0xffebd0);
    rimLight.intensity = 0.42;
    lobbyGlowLight.intensity = 0.55;
    M.stained.emissiveIntensity = 0.55;
    M.lampGlow.emissiveIntensity = 1.25;
    M.blueLed.emissiveIntensity = 1.8;
    setNotice('تم تفعيل إضاءة النهار الطبيعية');
  }
}

function showRoom(entry){
  selectedRoom = entry;
  const f = FLOOR_DATA[entry.floor];
  $('info-name').textContent = entry.name;
  $('info-floor').textContent = f.name;
  $('info-type').textContent = TYPE_LABEL[entry.type] || 'مساحة داخلية';
  $('info-dims').textContent = `~ ${entry.rect.w.toFixed(1)} × ${entry.rect.d.toFixed(1)} م  •  ارتفاع ${f.wallH.toFixed(1)} م`;
  const ph = findPhotoForRoom(entry.name);
  const btn = $('info-photo-btn');
  $('info-path-btn').classList.add('show');
  if (ph){
    btn.classList.add('show');
    btn.onclick = () => openLightbox(ph);
    $('info-detail').textContent = ph.note;
  } else {
    btn.classList.remove('show');
    $('info-detail').textContent = `${TYPE_LABEL[entry.type] || 'مساحة داخل المكتبة'} • اضغط على أي قاعة في الدليل للانتقال إليها.`;
  }
  document.querySelectorAll('.room-row').forEach(el => el.classList.toggle('selected', Number(el.dataset.floor) === entry.floor && Number(el.dataset.index) === entry.index));
}

function moveToRoom(entry){
  showRoom(entry);
  // Jump directly to curated photo-matched preset angle for hero spaces!
  const heroMap = {
    'المدخل الرئيسي': 'lobby_in',
    'استقبال': 'desk',
    'مدخل ذوي الهمم': 'rear_in',
    'سلم للطابق الثاني': 'stairs_top',
    'سلم الطابق الثاني': 'stairs_top',
    'قاعة الكتب 1 (00-02, 10-13)': 'books',
    'عمليات فنية': 'tech_ops',
    'الممر الرئيسي': 'f2_left',
    'الممر الرئيسي (شرق)': 'f2_right'
  };
  if (mode === 'walk' && heroMap[entry.name]){ applyPreset(heroMap[entry.name]); return; }
  if (mode === 'walk'){
    activeFloor = entry.floor; setActiveFloor(activeFloor, true);
    camera.position.set(entry.center[0], FLOOR_DATA[activeFloor].y + 1.65 + (entry.floor===0 && entry.center[1]<LOBBY_STEP_Z && entry.center[0]>HALL_X0 && entry.center[0]<HALL_X1 ? LOBBY_STEP : 0), entry.center[1]);
    yaw = 0; pitch = 0; camera.rotation.set(0, 0, 0);
  } else {
    setActiveFloor(entry.floor);
    setCeilings(false);
    const ty = FLOOR_DATA[entry.floor].y + 1.2;
    camAnim = {
      fromP: camera.position.clone(),
      toP: new THREE.Vector3(entry.center[0] + 10, ty + 14, entry.center[1] + 14),
      fromT: controls.target.clone(),
      toT: new THREE.Vector3(entry.center[0], ty, entry.center[1]),
      t: 0
    };
  }
  setNotice(`تم تحديد: ${entry.name}`);
}

function buildDirectory(){
  const list = $('room-list'); list.innerHTML = '';
  const q = $('search').value.trim().toLocaleLowerCase('ar');
  const kind = document.querySelector('.filter-row button.active')?.dataset.kind || 'all';
  const matchKind = (t) => {
    if (kind === 'all') return true;
    if (kind === 'rd') return t === 'rd';
    if (kind === 'bk') return t === 'bk' || t === 'bk_hero';
    if (kind === 'ad') return t === 'ad' || t === 'tech';
    if (kind === 'sv') return t === 'sv' || t === 'ds' || t === 'st';
    return true;
  };
  let total = 0;
  FLOOR_DATA.forEach((f, fi) => {
    const matches = roomEntries.filter(e => e.floor === fi && (!q || e.name.toLocaleLowerCase('ar').includes(q)) && matchKind(e.type));
    if (!matches.length) return;
    total += matches.length;
    const h = document.createElement('div'); h.className = 'floor-heading';
    h.innerHTML = `<span>${f.name}</span><span>${matches.length} مساحة</span>`;
    list.appendChild(h);
    matches.forEach(e => {
      const b = document.createElement('button');
      b.className = 'room-row'; b.dataset.floor = fi; b.dataset.index = e.index;
      const hasPh = findPhotoForRoom(e.name);
      b.innerHTML = `<span class="room-dot" style="background:${TYPE_DOT[e.type]||'#aaa'};color:${TYPE_DOT[e.type]||'#aaa'}"></span><span>${e.name}</span><span class="room-meta">${hasPh?'<span class="has-photo" title="لها صورة مرجعية">📷</span>':''}<span>${e.rect.w.toFixed(0)}×${e.rect.d.toFixed(0)}م</span></span>`;
      b.onclick = () => moveToRoom(e);
      list.appendChild(b);
    });
  });
  $('room-count').textContent = `${total} مساحة`;
  if (!total) list.innerHTML = '<div class="empty">مفيش نتائج مطابقة للبحث.</div>';
}

function renderRefDrawer(){
  const body = $('ref-body'); body.innerHTML = '';
  if (currentRefTab === 'photos'){
    REF_PHOTOS.forEach(p => {
      const card = document.createElement('div');
      card.className = 'photo-card'; card.dataset.id = p.id;
      card.innerHTML = `<img src="${encodeURI(p.file)}" loading="lazy" alt="${p.title}"><div class="photo-cap"><strong>${p.title}</strong><span>${p.note}</span></div>`;
      card.onclick = () => openLightbox(p);
      body.appendChild(card);
    });
  } else {
    body.innerHTML = `
      <div class="scale-box">
        <h4>📏 طريقة حساب المقاسات من صورة السلم الجماعية</h4>
        <p>تمت معايرة النموذج فوتوجرامتريًا (Photogrammetry) باستخدام عناصر ذات أبعاد قياسية معروفة داخل صور المكان نفسه:</p>
        <div class="scale-grid">
          <div class="scale-stat"><b>9.20 م</b><span>ارتفاع سقف البهو (مزدوج)</span></div>
          <div class="scale-stat"><b>5.00 م</b><span>ارتفاع الطابق للطابق</span></div>
          <div class="scale-stat"><b>4.45 م</b><span>صافي ارتفاع الدور الأول</span></div>
          <div class="scale-stat"><b>4.20 م</b><span>صافي ارتفاع الدور الثاني</span></div>
          <div class="scale-stat"><b>2.72 م</b><span>ارتفاع بسطة منتصف السلم</span></div>
          <div class="scale-stat"><b>17 + 15</b><span>عدد الدرجات الرخامية</span></div>
        </div>
      </div>
      <div class="scale-box">
        <h4>🔎 المراجع البشرية والمعمارية المُعتمدة</h4>
        <p>• <b>قامة الطلاب في الصورة الجماعية:</b> متوسط 1.62 م للطالبات و1.75 م للطلاب — مقارنة بحافة الدرابزين الأسود والمذهّب.</p>
        <p>• <b>درابزين بسطة السلم:</b> ارتفاع مؤسسي قياسي ~0.98 م (69 بكسل في الصورة الجماعية ⇒ 0.0142 م/بكسل عند مستوى البسطة).</p>
        <p>• <b>عدّ الدرجات الرخامية:</b> 17 درجة من أرضية البهو المرتفعة (+0.16 م) إلى البسطة (+2.72 م)، ثم 15 درجة عكسية للدور الثاني (+5.00 م).</p>
        <p>• <b>عرض البهو الرئيسي:</b> 4 بوابات ثلاثية + جناحان زجاجيان ≈ 6.40 م صافي بين الجدران.</p>
        <p>• <b>الأبواب والكونتر:</b> الباب الخلفي لذوي الهمم (~1.38 × 2.38 م)، ومكتب الاستعلامات (~1.06 م ارتفاع × 3.05 م عرض).</p>
      </div>
      <div class="scale-box">
        <h4>💡 ملاحظة مهمة</h4>
        <p>هذه الأبعاد تقديرية بنسبة دقة تقريبية (±8%) لتأسيس الخريطة التفاعلية قبل الرفع المساحي بالمتر الليزر، مع الحفاظ على جميع القاعات والطابقين متطابقين فوق بعضهما تمامًا داخل الواجهة الكلاسيكية.</p>
      </div>`;
  }
}

function highlightRefCard(id){
  document.querySelectorAll('.photo-card').forEach(c => c.classList.toggle('active', c.dataset.id === id));
}
function openLightbox(ph){
  activeLightbox = ph;
  $('lb-img').src = encodeURI(ph.file);
  $('lb-title').textContent = ph.title;
  $('lb-sub').textContent = ph.note;
  $('lightbox').classList.add('open');
}
$('lb-close').onclick = () => $('lightbox').classList.remove('open');
$('lightbox').addEventListener('click', e => { if (e.target === $('lightbox')) $('lightbox').classList.remove('open'); });
$('lb-goto').onclick = () => { if (activeLightbox?.preset) applyPreset(activeLightbox.preset); $('lightbox').classList.remove('open'); };

// New feature buttons
$('btn-tour').onclick = toggleTour;
$('tour-next').onclick = tourNext;
$('tour-prev').onclick = tourPrev;
$('tour-stop').onclick = stopTour;
$('btn-path').onclick = () => { if (selectedRoom) { showPathTo(selectedRoom); if (mode !== 'walk') applyPreset('lobby_in'); } else { setNotice('اختر قاعة أولاً من الدليل أو من النموذج ثم اضغط "ارسم لي الطريق".'); } };
$('path-stop').onclick = clearPath;
$('info-path-btn').onclick = () => { if (selectedRoom) { showPathTo(selectedRoom); if (mode !== 'walk') applyPreset('lobby_in'); } };
$('btn-fps').onclick = toggleFPS;
$('btn-blueprint').onclick = toggleBlueprint;
$('interact-close').onclick = closeHotspot;
$('btn-quality').onclick = () => {
  useComposer = !useComposer && !!composer;
  $('btn-quality').classList.toggle('active', useComposer);
  $('btn-quality').textContent = useComposer ? '✨ واقعية' : '⚡ أداء';
  setNotice(useComposer ? 'تم تفعيل الوضع الواقعي (SSAO + Bloom + FXAA).' : 'تم تفعيل وضع الأداء (إيقاف التأثيرات الثقيلة).');
};

let noticeTimer;
function setNotice(msg){
  const el = $('notice'); el.textContent = msg; el.classList.add('show');
  clearTimeout(noticeTimer); noticeTimer = setTimeout(() => el.classList.remove('show'), 2600);
}


/* =========================================================
   11B. WAYFINDING, GUIDED TOUR, HOTSPOTS, FPS & BLUEPRINT
   ========================================================= */
const Y1 = 0.28;
const Y2 = FLOOR_H + 0.28;
const ENTRANCE = new THREE.Vector3(AXIS_X, Y1, 48.6);
const LOBBY    = new THREE.Vector3(AXIS_X, Y1, 45.0);
const GATE     = new THREE.Vector3(AXIS_X, Y1, 41.2);
const DESK_PT  = new THREE.Vector3(40.2, Y1, 36.2);
const CORR_L1  = new THREE.Vector3(28.0, Y1, 39.8);
const CORR_R1  = new THREE.Vector3(50.0, Y1, 39.8);
const STAIR_BASE = new THREE.Vector3(37.1, Y1, 39.0);
const STAIR_MID  = new THREE.Vector3(39.2, MID_Y + 0.10, 31.2);
const STAIR_TOP  = new THREE.Vector3(41.2, Y2, 37.8);
const CORR_L2  = new THREE.Vector3(30.0, Y2, 39.8);
const CORR_R2  = new THREE.Vector3(50.0, Y2, 39.8);

let pathLine = null, pathDots = [], pathAnimOn = false, pathGoal = null;
let tourActive = false, tourIndex = 0, tourTimer = null, tourPaused = false;
let fpsMode = false, pointerLocked = false;
let blueprintMode = false, savedView = null;
let nearHotspot = null;
const hotspotMarkers = [];



function addHotspotMarkers(){
  HOTSPOTS.forEach(h => {
    const g = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.32, 0.42, 40);
    const ringMat = new THREE.MeshBasicMaterial({ color:0x7fe8ff, transparent:true, opacity:0.85, side:THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI/2;
    ring.position.y = 0.05;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), new THREE.MeshBasicMaterial({ color:0x7fe8ff, transparent:true, opacity:0.18, side:THREE.DoubleSide }));
    disc.rotation.x = -Math.PI/2; disc.position.y = 0.045;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.9,12), new THREE.MeshBasicMaterial({ color:0x8fefff, transparent:true, opacity:0.55 }));
    beam.position.y = 0.45;
    g.add(ring, disc, beam);
    g.position.set(h.pos[0], h.pos[1] + 0.02, h.pos[2]);
    scene.add(g);
    hotspotMarkers.push({ group:g, ring, disc, beam, data:h });
  });
}

function updateHotspots(){
  hotspotMarkers.forEach(m => {
    m.group.visible = (m.data.floor === activeFloor) || mode === 'overview';
    m.ring.material.opacity = 0.55 + Math.sin(performance.now()*0.004 + m.data.pos[0])*0.25;
    m.beam.scale.y = 0.85 + Math.sin(performance.now()*0.003 + m.data.pos[2])*0.2;
    m.beam.position.y = 0.45 * m.beam.scale.y;
  });
  nearHotspot = null;
  if (mode !== 'walk') { $('interact-prompt').classList.remove('show'); return; }
  let best = 999;
  HOTSPOTS.forEach(h => {
    if (h.floor !== activeFloor) return;
    const dx = camera.position.x - h.pos[0];
    const dz = camera.position.z - h.pos[2];
    const d = Math.hypot(dx,dz);
    if (d < h.radius && d < best){ best = d; nearHotspot = h; }
  });
  const prompt = $('interact-prompt');
  if (nearHotspot && !$('interact-card').classList.contains('show')){
    prompt.textContent = `اضغط E للتفاعل — ${nearHotspot.title}`;
    prompt.classList.add('show');
  } else {
    prompt.classList.remove('show');
  }
}

function openHotspot(h){
  if (!h) return;
  $('interact-title').textContent = h.title;
  $('interact-desc').textContent = h.desc;
  $('interact-list').innerHTML = h.items.map(x=>`<li>${x}</li>`).join('');
  $('interact-card').classList.add('show');
  $('interact-prompt').classList.remove('show');
  if (fpsMode) exitFPS();
}
function closeHotspot(){ $('interact-card').classList.remove('show'); }

function makeRouteTo(entry){
  const c = entry.center;
  const pts = [ENTRANCE.clone(), LOBBY.clone(), GATE.clone()];
  if (entry.floor === 0){
    const sideX = c[0] < HALL_X0 - 1 ? Math.min(c[0], HALL_X0-0.6) : (c[0] > HALL_X1 + 1 ? Math.max(c[0], HALL_X1+0.6) : c[0]);
    if (entry.type === 'ds' || entry.name.indexOf('استقبال') !== -1){
      pts.push(DESK_PT.clone(), new THREE.Vector3(c[0], Y1, c[1]));
    } else if (entry.type === 'st'){
      pts.push(STAIR_BASE.clone(), new THREE.Vector3(c[0], Y1, 36.5));
    } else {
      pts.push(new THREE.Vector3(AXIS_X, Y1, 39.8));
      pts.push(new THREE.Vector3(sideX, Y1, 39.8));
      pts.push(new THREE.Vector3(sideX, Y1, c[1]));
      pts.push(new THREE.Vector3(c[0], Y1, c[1]));
    }
  } else {
    pts.push(new THREE.Vector3(AXIS_X, Y1, 39.8));
    pts.push(STAIR_BASE.clone());
    pts.push(STAIR_MID.clone());
    pts.push(STAIR_TOP.clone());
    const sideX = c[0] < HALL_X0 - 1 ? Math.min(c[0], 38.0) : (c[0] > HALL_X1 + 1 ? Math.max(c[0], 42.8) : c[0]);
    pts.push(new THREE.Vector3(41.2, Y2, 39.8));
    pts.push(new THREE.Vector3(sideX, Y2, 39.8));
    pts.push(new THREE.Vector3(sideX, Y2, c[1]));
    pts.push(new THREE.Vector3(c[0], Y2, c[1]));
  }
  const clean = [];
  pts.forEach(p => { const last = clean[clean.length-1]; if (!last || last.distanceToSquared(p) > 0.04) clean.push(p); });
  return clean;
}

function clearPath(){
  if (pathLine){ scene.remove(pathLine); pathLine.geometry.dispose(); pathLine.material.dispose(); pathLine = null; }
  pathDots.forEach(d=>{ scene.remove(d); d.geometry.dispose(); if(d.material.dispose) d.material.dispose(); });
  pathDots = []; pathAnimOn = false; pathGoal = null;
  $('path-legend').classList.remove('show');
}
function showPathTo(entry){
  if (!entry) return;
  clearPath();
  pathGoal = entry;
  const pts = makeRouteTo(entry);
  const curvePts = [];
  for (let i=0;i<pts.length;i++){
    curvePts.push(pts[i]);
    if (i < pts.length-1){
      const a = pts[i], b = pts[i+1];
      const dist = a.distanceTo(b);
      const steps = Math.max(1, Math.floor(dist/0.6));
      for (let s=1;s<steps;s++) curvePts.push(new THREE.Vector3().lerpVectors(a,b,s/steps));
    }
  }
  const geo = new THREE.BufferGeometry().setFromPoints(curvePts);
  const mat = new THREE.LineDashedMaterial({ color:0x67e6ff, dashSize:0.55, gapSize:0.28, transparent:true, opacity:0.95 });
  pathLine = new THREE.Line(geo, mat);
  pathLine.computeLineDistances();
  pathLine.renderOrder = 5;
  scene.add(pathLine);

  const dotGeo = new THREE.SphereGeometry(0.12, 12, 12);
  for (let i=0;i<curvePts.length;i+=3){
    const d = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color:0x9ff3ff, transparent:true, opacity:0.95 }));
    d.position.copy(curvePts[i]); d.position.y += 0.03;
    d.userData.baseY = d.position.y; d.userData.phase = i*0.25;
    scene.add(d); pathDots.push(d);
  }
  const end = new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,0.05,20), new THREE.MeshBasicMaterial({ color:0x67e6ff, transparent:true, opacity:0.9 }));
  end.position.copy(curvePts[curvePts.length-1]); end.position.y += 0.02; scene.add(end); pathDots.push(end);
  const end2 = new THREE.Mesh(new THREE.RingGeometry(0.28,0.42,28), new THREE.MeshBasicMaterial({color:0x67e6ff,transparent:true,opacity:0.7,side:THREE.DoubleSide}));
  end2.rotation.x = -Math.PI/2; end2.position.copy(curvePts[curvePts.length-1]); end2.position.y += 0.04; scene.add(end2); pathDots.push(end2);

  pathAnimOn = true;
  const fd = FLOOR_DATA[entry.floor];
  $('path-dest').textContent = entry.name + ' — ' + fd.name;
  $('path-note').textContent = entry.floor === 0 ? 'اتبع الخط المضيء من المدخل عبر البهو حتى الوجهة.' : 'اتبع الخط: المدخل ← السلم الرئيسي ← الدور الثاني ← الوجهة.';
  $('path-legend').classList.add('show');
  setNotice('تم رسم المسار إلى: ' + entry.name);
  if (mode === 'walk') { $('minimap').classList.add('show'); drawMinimap(); }
}

function animatePath(dt){
  if (!pathLine || !pathAnimOn) return;
  pathLine.material.dashOffset -= dt * 1.4;
  const t = performance.now() * 0.003;
  pathDots.forEach((d,i)=>{ if (d.userData.baseY !== undefined){ d.position.y = d.userData.baseY + Math.sin(t + d.userData.phase)*0.05; d.material.opacity = 0.55 + Math.sin(t + d.userData.phase)*0.35; } });
}

/* Guided cinematic tour */


function startTour(startIdx){
  if (startIdx === undefined) startIdx = 0;
  tourActive = true; tourPaused = false; tourIndex = startIdx;
  $('btn-tour').classList.add('active');
  $('btn-tour').textContent = '⏸ إيقاف الجولة';
  $('tour-card').classList.add('show');
  applyTourStep();
}
function stopTour(){
  tourActive = false; tourPaused = false;
  clearTimeout(tourTimer);
  $('btn-tour').classList.remove('active');
  $('btn-tour').textContent = '▶ جولة تعريفية';
  $('tour-card').classList.remove('show');
}
function applyTourStep(){
  if (!tourActive) return;
  const s = TOUR_STEPS[tourIndex];
  $('tour-title').textContent = s.title;
  $('tour-text').textContent = s.text;
  $('tour-steps').textContent = 'محطة ' + (tourIndex+1) + ' / ' + TOUR_STEPS.length;
  $('tour-bar-fill').style.width = (((tourIndex+1)/TOUR_STEPS.length)*100) + '%';
  applyPreset(s.preset);
  $('tour-card').classList.add('show');
  clearTimeout(tourTimer);
  if (!tourPaused){
    tourTimer = setTimeout(() => { if (!tourActive || tourPaused) return; tourIndex = (tourIndex + 1) % TOUR_STEPS.length; applyTourStep(); }, 5200);
  }
}
function tourNext(){ if (!tourActive) return startTour(0); tourIndex = (tourIndex + 1) % TOUR_STEPS.length; applyTourStep(); }
function tourPrev(){ if (!tourActive) return startTour(0); tourIndex = (tourIndex - 1 + TOUR_STEPS.length) % TOUR_STEPS.length; applyTourStep(); }
function toggleTour(){
  if (!tourActive) return startTour(0);
  tourPaused = !tourPaused;
  $('btn-tour').textContent = tourPaused ? '▶ استئناف الجولة' : '⏸ إيقاف مؤقت';
  if (!tourPaused) applyTourStep(); else clearTimeout(tourTimer);
}

/* FPS pointer-lock */
function enterFPS(){
  if (mode !== 'walk') applyPreset('lobby_in');
  fpsMode = true;
  $('btn-fps').classList.add('active');
  $('btn-fps').textContent = '🖱 خروج FPS';
  if (renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
  setNotice('وضع FPS: حرّك الماوس للنظر، WASD للحركة، E للتفاعل، Esc للخروج');
}
function exitFPS(){
  fpsMode = false;
  $('btn-fps').classList.remove('active');
  $('btn-fps').textContent = '🎮 تجول FPS';
  if (document.pointerLockElement === renderer.domElement && document.exitPointerLock) document.exitPointerLock();
  $('crosshair').classList.remove('show');
}
function toggleFPS(){ fpsMode ? exitFPS() : enterFPS(); }

document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === renderer.domElement;
  $('crosshair').classList.toggle('show', pointerLocked && fpsMode);
  if (!pointerLocked && fpsMode && !$('interact-card').classList.contains('show')) {
    fpsMode = false;
    $('btn-fps').classList.remove('active');
    $('btn-fps').textContent = '🎮 تجول FPS';
    $('crosshair').classList.remove('show');
  }
});
document.addEventListener('mousemove', (e) => {
  if (!pointerLocked || !fpsMode || mode !== 'walk') return;
  yaw -= e.movementX * 0.0026;
  pitch = Math.max(-1.05, Math.min(1.05, pitch - e.movementY * 0.0026));
  camera.rotation.set(pitch, yaw, 0);
});

/* Blueprint 2D view */
function toggleBlueprint(){
  blueprintMode = !blueprintMode;
  $('btn-blueprint').classList.toggle('active', blueprintMode);
  $('blueprint-badge').classList.toggle('show', blueprintMode);
  if (blueprintMode){
    savedView = { pos: camera.position.clone(), target: controls.target.clone(), mode: mode, floor: activeFloor, ceil: showCeilings, facade: showFacade, presetActive: (document.querySelector('.preset-pill.active')||{}).dataset ? document.querySelector('.preset-pill.active').dataset.id : null };
    mode = 'overview';
    controls.enabled = true;
    $('mode-overview').classList.add('active'); $('mode-walk').classList.remove('active');
    $('walkpad').style.display = 'none'; $('minimap').classList.remove('show');
    setActiveFloor(-1);
    setFacade(false);
    setCeilings(false);
    setLabels(true);
    labelSprites.forEach(s => s.visible = true);
    camAnim = { fromP: camera.position.clone(), toP: new THREE.Vector3(42, 95, 38.2), fromT: controls.target.clone(), toT: new THREE.Vector3(42, 0, 38.2), t: 0 };
    setNotice('وضع المخطط الأفقي 2D — للمقارنة والطباعة');
  } else {
    if (savedView){
      setFacade(savedView.facade); setCeilings(savedView.ceil); setActiveFloor(savedView.floor);
      camAnim = { fromP: camera.position.clone(), toP: savedView.pos, fromT: controls.target.clone(), toT: savedView.target, t: 0 };
      mode = savedView.mode;
      if (mode === 'walk'){ controls.enabled = false; $('mode-walk').classList.add('active'); $('mode-overview').classList.remove('active'); $('minimap').classList.add('show'); $('walkpad').style.display = matchMedia('(pointer:coarse)').matches ? 'grid' : 'none'; }
      else { controls.enabled = true; $('mode-overview').classList.add('active'); $('mode-walk').classList.remove('active'); }
    }
    $('blueprint-badge').classList.remove('show');
    setNotice('تمت العودة للعرض ثلاثي الأبعاد');
  }
}
/* =========================================================
   12. WALK MODE, COLLISION, STAIR CLIMBING & MINIMAP
   ========================================================= */
function isBlocked(x, z, floor){
  if (x < BLDG.x0 - 2 || x > BLDG.x1 + 2 || z < BLDG.zRear - 6 || z > BLDG.zFront + 8) return true;
  return colliders.some(c => c.i === floor && x > c.x1 - 0.25 && x < c.x2 + 0.25 && z > c.z1 - 0.25 && z < c.z2 + 0.25);
}

function updateWalk(dt){
  const fwd = (keys.w||keys.arrowup?1:0) - (keys.s||keys.arrowdown?1:0);
  const side = (keys.d||keys.arrowright?1:0) - (keys.a||keys.arrowleft?1:0);
  if (fwd || side){
    const spd = (keys.shift ? 6.5 : 3.8) * dt;
    const dx = (-Math.sin(yaw)*fwd + Math.cos(yaw)*side) * spd;
    const dz = (-Math.cos(yaw)*fwd - Math.sin(yaw)*side) * spd;
    const p = camera.position;
    if (!isBlocked(p.x + dx, p.z, activeFloor)) p.x += dx;
    if (!isBlocked(p.x, p.z + dz, activeFloor)) p.z += dz;

    // Realistic floor elevation including lobby step & full U-shaped staircase!
    let targetY = FLOOR_DATA[activeFloor].y + 1.65;
    if (p.x > HALL_X0 && p.x < HALL_X1 && p.z < LOBBY_STEP_Z && p.z > BLDG.zRear && activeFloor === 0){
      targetY += LOBBY_STEP;
    }
    // Lower flight (West side)
    if (p.x >= 36.0 && p.x <= 38.2 && p.z <= STAIR_Z_BOT && p.z >= STAIR_Z_MID){
      const t = (STAIR_Z_BOT - p.z) / (STAIR_Z_BOT - STAIR_Z_MID);
      targetY = 1.65 + LOBBY_STEP + t * (MID_Y - LOBBY_STEP);
    }
    // Mid-landing
    else if (p.x >= 36.0 && p.x <= 42.4 && p.z < STAIR_Z_MID && p.z > 29.2 && (p.y > 3.2 || activeFloor === 1)){
      targetY = 1.65 + MID_Y;
    }
    // Upper flight (East side)
    else if (p.x >= 40.1 && p.x <= 42.4 && p.z <= STAIR_Z_BOT && p.z >= STAIR_Z_MID && (p.y > 3.2 || activeFloor === 1)){
      const t = (p.z - STAIR_Z_MID) / (STAIR_Z_BOT - STAIR_Z_MID);
      targetY = 1.65 + MID_Y + t * (FLOOR_H - MID_Y);
      if (t > 0.92 && activeFloor === 0){ activeFloor = 1; setActiveFloor(1, true); setNotice('وصلت إلى الطابق الثاني'); }
      if (t < 0.08 && activeFloor === 1){ activeFloor = 0; setActiveFloor(0, true); }
    }
    p.y += (targetY - p.y) * Math.min(1, dt * 10);
  }
  camera.rotation.set(pitch, yaw, 0);
  drawMinimap();
}

function drawMinimap(){
  if (!$('minimap').classList.contains('show')) return;
  const c = $('minimap-canvas'), ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  const sx = c.width / (BLDG.x1 - BLDG.x0 + 4), sz = c.height / (BLDG.zFront - BLDG.zRear + 4);
  const toX = x => (x - BLDG.x0 + 2) * sx;
  const toZ = z => (z - BLDG.zRear + 2) * sz;
  FLOOR_DATA[activeFloor].rooms.forEach(r => {
    ctx.fillStyle = r[5].startsWith('h') ? 'rgba(216,182,111,.22)' : r[5] === 'st' ? 'rgba(143,196,216,.38)' : 'rgba(255,255,255,.10)';
    ctx.fillRect(toX(r[1]), toZ(r[2]), (r[3]-r[1])*sx, (r[4]-r[2])*sz);
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.strokeRect(toX(r[1]), toZ(r[2]), (r[3]-r[1])*sx, (r[4]-r[2])*sz);
  });
  const px = toX(camera.position.x), pz = toZ(camera.position.z);
  ctx.fillStyle = '#f3d89c'; ctx.beginPath(); ctx.arc(px, pz, 4.5, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#f3d89c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px, pz); ctx.lineTo(px - Math.sin(yaw)*14, pz - Math.cos(yaw)*14); ctx.stroke();
  // path overlay
  if (pathLine){
    const pos = pathLine.geometry.getAttribute('position');
    ctx.strokeStyle = '#67e6ff'; ctx.lineWidth = 2; ctx.beginPath();
    let started = false;
    for (let i=0;i<pos.count;i++){
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const isF2 = y > 2.5;
      if ((activeFloor === 1) !== isF2) { started = false; continue; }
      const mx = toX(x), mz = toZ(z);
      if (!started){ ctx.moveTo(mx,mz); started = true; } else ctx.lineTo(mx,mz);
    }
    ctx.stroke();
  }
}

// Event bindings
$('search').addEventListener('input', buildDirectory);
document.querySelectorAll('.filter-row button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.filter-row button').forEach(x => x.classList.toggle('active', x === b));
  buildDirectory();
}));
$('mode-overview').onclick = () => applyPreset('overview');
$('mode-walk').onclick = () => applyPreset('lobby_in');
$('floor-all').onclick = () => { if (mode === 'walk') applyPreset('overview'); else { setActiveFloor(-1); setCeilings(false); } };
$('floor-1').onclick = () => { setActiveFloor(0, mode==='walk'); if (mode==='overview') setCeilings(false); };
$('floor-2').onclick = () => { setActiveFloor(1, mode==='walk'); if (mode==='overview') setCeilings(false); };
$('toggle-ceiling').onclick = () => { setCeilings(!showCeilings); setLabels(showLabels); };
$('toggle-facade').onclick = () => setFacade(!showFacade);
$('toggle-labels').onclick = () => setLabels(!showLabels);
$('toggle-mood').onclick = toggleMood;
$('go-home').onclick = () => applyPreset('lobby_in');
$('toggle-sidebar').onclick = () => {
  const col = $('sidebar').classList.toggle('collapsed');
  $('toggle-sidebar').classList.toggle('active', !col);
  $('presets').classList.toggle('wide', col);
};
$('toggle-refs').onclick = () => {
  const o = $('ref-drawer').classList.toggle('open');
  $('toggle-refs').classList.toggle('active', o);
};
$('close-refs').onclick = () => { $('ref-drawer').classList.remove('open'); $('toggle-refs').classList.remove('active'); };
document.querySelectorAll('.ref-tabs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.ref-tabs button').forEach(x => x.classList.toggle('active', x === b));
  currentRefTab = b.dataset.tab; renderRefDrawer();
}));

// Keyboard & pointer controls
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (document.activeElement.tagName === 'INPUT') return;
  if (k === 'escape'){
    closeHotspot();
    if (fpsMode) { exitFPS(); return; }
    if (tourActive) { stopTour(); return; }
    if (blueprintMode) { toggleBlueprint(); return; }
    return;
  }
  if (k === 'e'){ if (nearHotspot) openHotspot(nearHotspot); return; }
  if (['w','a','s','d','shift','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
    keys[k] = true; if (k.startsWith('arrow')) e.preventDefault();
  }
});
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
addEventListener('blur', () => keys = {});
document.querySelectorAll('#walkpad button').forEach(b => {
  b.addEventListener('pointerdown', e => { e.preventDefault(); keys[b.dataset.key] = true; });
  ['pointerup','pointerleave','pointercancel'].forEach(ev => b.addEventListener(ev, () => keys[b.dataset.key] = false));
});

let dragStart = null, lastPtr = null;
renderer.domElement.addEventListener('pointerdown', e => { dragStart = { x: e.clientX, y: e.clientY }; lastPtr = { x: e.clientX, y: e.clientY }; camAnim = null; });
renderer.domElement.addEventListener('pointermove', e => {
  if (mode === 'walk' && dragStart && e.buttons && !pointerLocked){
    yaw -= (e.clientX - lastPtr.x) * 0.0042;
    pitch = Math.max(-1.05, Math.min(1.05, pitch - (e.clientY - lastPtr.y) * 0.0042));
    lastPtr = { x: e.clientX, y: e.clientY };
    camera.rotation.set(pitch, yaw, 0);
  }
});
renderer.domElement.addEventListener('pointerup', e => {
  if (!dragStart) return;
  const moved = Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
  dragStart = null; lastPtr = null;
  if (moved > 7 || mode === 'walk') return;
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2 - 1, -(e.clientY/innerHeight)*2 + 1), camera);
  const visiblePick = pickables.filter(o => o.parent?.visible !== false && (floorGroups[o.userData.floor]?.visible));
  const hits = ray.intersectObjects(visiblePick, false);
  if (hits.length){
    const d = hits[0].object.userData;
    const entry = roomEntries.find(r => r.floor === d.floor && r.index === d.index);
    if (entry) moveToRoom(entry);
  }
});

addEventListener('resize', () => {
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (composer) composer.setSize(innerWidth, innerHeight);
  if (fxaaPass && fxaaPass.material && fxaaPass.material.uniforms['resolution']){
    const pr = renderer.getPixelRatio();
    fxaaPass.material.uniforms['resolution'].value.set(1/(innerWidth*pr), 1/(innerHeight*pr));
  }
});

/* =========================================================
   13. INITIALIZE & RENDER LOOP
   ========================================================= */
scene.background = new THREE.Color(0xc5d5e2);
scene.fog = new THREE.Fog(0xc5d5e2, 85, 200);

buildGround();
buildFacades();
buildGrandLobby();
buildFloors();
addHotspotMarkers();
renderPresets();
buildDirectory();
renderRefDrawer();

// Default crisp hero overview shot showing neoclassical front facade + cutaway floors
camera.position.set(8, 44, 82);
controls.target.set(42, 3.2, 38);
controls.update();
setCeilings(false);
setFacade(true);
setLabels(true);
setActiveFloor(-1);
const entrance = roomEntries.find(e => e.name === 'المدخل الرئيسي');
if (entrance) showRoom(entrance);

function animate(now){
  requestAnimationFrame(animate);
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  // Gentle ceiling fan spin in Floor 2 corridors!
  fanBlades.forEach(f => f.rotation.y += dt * 1.4);
  animatePath(dt);
  updateHotspots();
  if (camAnim){
    camAnim.t = Math.min(1, camAnim.t + dt * 1.6);
    const k = 1 - Math.pow(1 - camAnim.t, 3);
    camera.position.lerpVectors(camAnim.fromP, camAnim.toP, k);
    controls.target.lerpVectors(camAnim.fromT, camAnim.toT, k);
    controls.update();
    if (camAnim.t >= 1) camAnim = null;
  } else if (mode === 'walk'){
    updateWalk(dt);
  } else {
    controls.update();
  }
  // Rotate compass needle to camera heading
  const heading = mode === 'walk' ? -yaw : Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
  $('compass-needle').style.transform = `rotate(${heading * 180 / Math.PI}deg)`;
  if (useComposer && composer) composer.render(); else renderer.render(scene, camera);
}

requestAnimationFrame(animate);
setTimeout(() => $('loading').classList.add('done'), 420);
})();
