import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// ===========================
// CONFIG
// ===========================
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;
const CONFIG = {
  particleCount: isMobile ? 400 : 1200,
  inkDropCount: isMobile ? 15 : 40,
  cameraDistance: isMobile ? 18 : 14,
  bloomStrength: 0.4,
  bloomRadius: 0.5,
  bloomThreshold: 0.7,
  scrollCooldown: 800,
  lerpSpeed: 0.03,
};

const SECTIONS = 7;
let currentSection = 0;
let targetSection = 0;
let isTransitioning = false;
let lastScrollTime = 0;
let scrollAccumulator = 0;

// ===========================
// THREE.JS SETUP
// ===========================
const canvas = document.getElementById('three-canvas');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0a0515, 0.025);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 3, CONFIG.cameraDistance);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobile,
  alpha: false,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// Post-processing
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  CONFIG.bloomStrength,
  CONFIG.bloomRadius,
  CONFIG.bloomThreshold
);
composer.addPass(bloomPass);

// ===========================
// LIGHTING
// ===========================
const ambientLight = new THREE.AmbientLight(0x1a0a2e, 0.8);
scene.add(ambientLight);

const mainLight = new THREE.DirectionalLight(0xf0e6d3, 0.6);
mainLight.position.set(5, 10, 5);
scene.add(mainLight);

const goldLight = new THREE.PointLight(0xc9a96e, 1.5, 30);
goldLight.position.set(0, 5, 0);
scene.add(goldLight);

const purpleLight1 = new THREE.PointLight(0x673de6, 1, 25);
purpleLight1.position.set(-8, 3, -5);
scene.add(purpleLight1);

const purpleLight2 = new THREE.PointLight(0x4a2db0, 0.8, 20);
purpleLight2.position.set(8, 2, 5);
scene.add(purpleLight2);

const accentLight = new THREE.PointLight(0xc9a96e, 0.6, 15);
accentLight.position.set(0, 1, 8);
scene.add(accentLight);

// ===========================
// MATERIALS
// ===========================
const goldMaterial = new THREE.MeshStandardMaterial({
  color: 0xc9a96e,
  metalness: 0.9,
  roughness: 0.2,
  emissive: 0xc9a96e,
  emissiveIntensity: 0.1,
});

const darkMaterial = new THREE.MeshStandardMaterial({
  color: 0x1a0a2e,
  metalness: 0.5,
  roughness: 0.8,
});

const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x2d1b69,
  metalness: 0.1,
  roughness: 0.1,
  transmission: 0.6,
  thickness: 0.5,
  transparent: true,
  opacity: 0.3,
});

// ===========================
// GROUND PLANE
// ===========================
const groundGeo = new THREE.PlaneGeometry(80, 80);
const groundMat = new THREE.MeshStandardMaterial({
  color: 0x080312,
  metalness: 0.8,
  roughness: 0.4,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -2;
scene.add(ground);

// Ground grid
const gridHelper = new THREE.GridHelper(60, 40, 0x1a0a2e, 0x0d0620);
gridHelper.position.y = -1.99;
scene.add(gridHelper);

// ===========================
// CALLIGRAPHY QUILL (Central Object)
// ===========================
const quillGroup = new THREE.Group();

// Quill nib
const nibGeo = new THREE.ConeGeometry(0.08, 1.5, 4);
const nibMesh = new THREE.Mesh(nibGeo, goldMaterial);
nibMesh.rotation.z = Math.PI;
nibMesh.position.y = -0.3;
quillGroup.add(nibMesh);

// Quill shaft
const shaftGeo = new THREE.CylinderGeometry(0.06, 0.08, 3, 8);
const shaftMat = new THREE.MeshStandardMaterial({
  color: 0x2d1b69,
  metalness: 0.6,
  roughness: 0.3,
});
const shaftMesh = new THREE.Mesh(shaftGeo, shaftMat);
shaftMesh.position.y = 1.2;
quillGroup.add(shaftMesh);

// Feather vane
const featherShape = new THREE.Shape();
featherShape.moveTo(0, 0);
featherShape.bezierCurveTo(0.8, 0.5, 0.6, 1.5, 0, 2.5);
featherShape.bezierCurveTo(-0.3, 1.5, -0.2, 0.5, 0, 0);
const featherGeo = new THREE.ShapeGeometry(featherShape);
const featherMat = new THREE.MeshStandardMaterial({
  color: 0xf0e6d3,
  metalness: 0.1,
  roughness: 0.6,
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0.8,
});
const feather = new THREE.Mesh(featherGeo, featherMat);
feather.position.set(0.05, 2.2, 0);
feather.rotation.z = -0.1;
quillGroup.add(feather);

quillGroup.position.set(0, 2.5, 0);
quillGroup.rotation.z = 0.3;
scene.add(quillGroup);

// ===========================
// FLOATING LETTERS
// ===========================
const letterGroup = new THREE.Group();
const letters = [];
const letterChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ&'.split('');
const letterCount = isMobile ? 12 : 25;

for (let i = 0; i < letterCount; i++) {
  const charCanvas = document.createElement('canvas');
  charCanvas.width = 128;
  charCanvas.height = 128;
  const ctx = charCanvas.getContext('2d');
  ctx.fillStyle = 'transparent';
  ctx.fillRect(0, 0, 128, 128);
  ctx.font = 'italic 80px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const alpha = 0.15 + Math.random() * 0.3;
  ctx.fillStyle = `rgba(201, 169, 110, ${alpha})`;
  ctx.fillText(letterChars[Math.floor(Math.random() * letterChars.length)], 64, 64);

  const texture = new THREE.CanvasTexture(charCanvas);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const geo = new THREE.PlaneGeometry(1.2, 1.2);
  const mesh = new THREE.Mesh(geo, mat);

  const angle = Math.random() * Math.PI * 2;
  const radius = 4 + Math.random() * 12;
  mesh.position.set(
    Math.cos(angle) * radius,
    -1 + Math.random() * 8,
    Math.sin(angle) * radius
  );
  mesh.rotation.y = Math.random() * Math.PI * 2;

  letters.push({
    mesh,
    baseY: mesh.position.y,
    speed: 0.2 + Math.random() * 0.5,
    rotSpeed: (Math.random() - 0.5) * 0.3,
    phase: Math.random() * Math.PI * 2,
  });
  letterGroup.add(mesh);
}
scene.add(letterGroup);

// ===========================
// INK DROPS (3D spheres)
// ===========================
const inkDrops = [];
const inkGeo = new THREE.SphereGeometry(1, 16, 16);

for (let i = 0; i < CONFIG.inkDropCount; i++) {
  const scale = 0.05 + Math.random() * 0.15;
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x1a0a2e,
    metalness: 0.3,
    roughness: 0.1,
    transmission: 0.4,
    thickness: 1,
    transparent: true,
    opacity: 0.4 + Math.random() * 0.3,
  });
  const mesh = new THREE.Mesh(inkGeo, mat);
  mesh.scale.setScalar(scale);

  const angle = Math.random() * Math.PI * 2;
  const radius = 2 + Math.random() * 15;
  mesh.position.set(
    Math.cos(angle) * radius,
    -1 + Math.random() * 10,
    Math.sin(angle) * radius
  );

  inkDrops.push({
    mesh,
    baseY: mesh.position.y,
    speed: 0.1 + Math.random() * 0.4,
    phase: Math.random() * Math.PI * 2,
    driftX: (Math.random() - 0.5) * 0.005,
    driftZ: (Math.random() - 0.5) * 0.005,
  });
  scene.add(mesh);
}

// ===========================
// PARTICLE SYSTEM (golden dust)
// ===========================
const particleGeo = new THREE.BufferGeometry();
const particlePositions = new Float32Array(CONFIG.particleCount * 3);
const particleSizes = new Float32Array(CONFIG.particleCount);
const particleAlphas = new Float32Array(CONFIG.particleCount);

for (let i = 0; i < CONFIG.particleCount; i++) {
  particlePositions[i * 3] = (Math.random() - 0.5) * 40;
  particlePositions[i * 3 + 1] = -2 + Math.random() * 15;
  particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 40;
  particleSizes[i] = 0.5 + Math.random() * 2;
  particleAlphas[i] = Math.random();
}

particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
particleGeo.setAttribute('size', new THREE.BufferAttribute(particleSizes, 1));

const particleMat = new THREE.PointsMaterial({
  color: 0xc9a96e,
  size: 0.06,
  transparent: true,
  opacity: 0.4,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  sizeAttenuation: true,
});

const particles = new THREE.Points(particleGeo, particleMat);
scene.add(particles);

// ===========================
// DECORATIVE RINGS
// ===========================
const rings = [];
for (let i = 0; i < 5; i++) {
  const ringGeo = new THREE.TorusGeometry(1.5 + i * 0.8, 0.02, 8, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xc9a96e,
    transparent: true,
    opacity: 0.08 - i * 0.012,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.set(0, 0.5, 0);
  ring.rotation.x = Math.PI / 2;
  rings.push(ring);
  scene.add(ring);
}

// ===========================
// FLOATING GEOMETRIC SHAPES
// ===========================
const floatingShapes = [];
const shapeGeometries = [
  new THREE.OctahedronGeometry(0.3),
  new THREE.TetrahedronGeometry(0.3),
  new THREE.IcosahedronGeometry(0.25),
  new THREE.DodecahedronGeometry(0.2),
];

for (let i = 0; i < (isMobile ? 8 : 18); i++) {
  const geo = shapeGeometries[i % shapeGeometries.length];
  const mat = new THREE.MeshStandardMaterial({
    color: i % 2 === 0 ? 0xc9a96e : 0x673de6,
    metalness: 0.8,
    roughness: 0.2,
    transparent: true,
    opacity: 0.15 + Math.random() * 0.2,
    wireframe: Math.random() > 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);

  const angle = Math.random() * Math.PI * 2;
  const radius = 5 + Math.random() * 12;
  mesh.position.set(
    Math.cos(angle) * radius,
    Math.random() * 8,
    Math.sin(angle) * radius
  );

  floatingShapes.push({
    mesh,
    baseY: mesh.position.y,
    speed: 0.15 + Math.random() * 0.3,
    rotSpeed: new THREE.Vector3(
      (Math.random() - 0.5) * 0.01,
      (Math.random() - 0.5) * 0.01,
      (Math.random() - 0.5) * 0.01
    ),
    phase: Math.random() * Math.PI * 2,
  });
  scene.add(mesh);
}

// ===========================
// CALLIGRAPHY STROKES (curved tubes)
// ===========================
const strokeGroup = new THREE.Group();
for (let s = 0; s < (isMobile ? 3 : 6); s++) {
  const points = [];
  const startAngle = Math.random() * Math.PI * 2;
  const radius = 6 + Math.random() * 6;
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const angle = startAngle + t * (Math.PI * 0.5);
    points.push(new THREE.Vector3(
      Math.cos(angle) * radius + Math.sin(t * Math.PI * 3) * 0.5,
      1 + Math.sin(t * Math.PI) * 3 + s * 0.5,
      Math.sin(angle) * radius + Math.cos(t * Math.PI * 2) * 0.3
    ));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const tubeGeo = new THREE.TubeGeometry(curve, 40, 0.015, 6, false);
  const tubeMat = new THREE.MeshBasicMaterial({
    color: 0xc9a96e,
    transparent: true,
    opacity: 0.12,
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  strokeGroup.add(tube);
}
scene.add(strokeGroup);

// ===========================
// CAMERA POSITIONS PER SECTION
// ===========================
const cameraPositions = [
  // 0: Hero - wide front view
  { pos: new THREE.Vector3(0, 3, CONFIG.cameraDistance), lookAt: new THREE.Vector3(0, 1.5, 0) },
  // 1: Services - higher angled view
  { pos: new THREE.Vector3(6, 5, CONFIG.cameraDistance - 2), lookAt: new THREE.Vector3(0, 1, 0) },
  // 2: Wedding - orbit right
  { pos: new THREE.Vector3(CONFIG.cameraDistance - 4, 3, 6), lookAt: new THREE.Vector3(0, 1, 0) },
  // 3: Live Events - low dramatic
  { pos: new THREE.Vector3(-5, 1.5, CONFIG.cameraDistance - 3), lookAt: new THREE.Vector3(0, 2, 0) },
  // 4: About - close, personal
  { pos: new THREE.Vector3(0, 4, CONFIG.cameraDistance - 5), lookAt: new THREE.Vector3(0, 2.5, 0) },
  // 5: Testimonials - orbit left
  { pos: new THREE.Vector3(-CONFIG.cameraDistance + 4, 3, 5), lookAt: new THREE.Vector3(0, 1, 0) },
  // 6: Contact - elevated overview
  { pos: new THREE.Vector3(0, 6, CONFIG.cameraDistance - 1), lookAt: new THREE.Vector3(0, 0, 0) },
];

const currentCamPos = camera.position.clone();
const currentLookAt = new THREE.Vector3(0, 1.5, 0);
const targetCamPos = cameraPositions[0].pos.clone();
const targetLookAt = cameraPositions[0].lookAt.clone();

// ===========================
// SECTION NAVIGATION
// ===========================
function goToSection(index) {
  if (index < 0 || index >= SECTIONS || index === currentSection) return;

  currentSection = index;
  targetCamPos.copy(cameraPositions[index].pos);
  targetLookAt.copy(cameraPositions[index].lookAt);

  // Update content
  document.querySelectorAll('.content-section').forEach((el, i) => {
    el.classList.toggle('active', i === index);
  });

  // Update nav
  document.querySelectorAll('.nav-link').forEach((el) => {
    el.classList.toggle('active', parseInt(el.dataset.section) === index);
  });

  // Update dots
  document.querySelectorAll('.dot').forEach((el) => {
    el.classList.toggle('active', parseInt(el.dataset.section) === index);
  });

  // Update quill based on section
  isTransitioning = true;
  setTimeout(() => { isTransitioning = false; }, CONFIG.scrollCooldown);
}

// ===========================
// INPUT HANDLING
// ===========================

// Wheel
window.addEventListener('wheel', (e) => {
  e.preventDefault();
  const now = Date.now();
  if (now - lastScrollTime < CONFIG.scrollCooldown) return;

  scrollAccumulator += e.deltaY;
  if (Math.abs(scrollAccumulator) > 50) {
    const dir = scrollAccumulator > 0 ? 1 : -1;
    goToSection(currentSection + dir);
    scrollAccumulator = 0;
    lastScrollTime = now;
  }
}, { passive: false });

// Touch
let touchStartY = 0;
window.addEventListener('touchstart', (e) => {
  touchStartY = e.touches[0].clientY;
}, { passive: true });

window.addEventListener('touchend', (e) => {
  const delta = touchStartY - e.changedTouches[0].clientY;
  const now = Date.now();
  if (Math.abs(delta) > 50 && now - lastScrollTime > CONFIG.scrollCooldown) {
    goToSection(currentSection + (delta > 0 ? 1 : -1));
    lastScrollTime = now;
  }
}, { passive: true });

// Keyboard
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
    e.preventDefault();
    goToSection(currentSection + 1);
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
    e.preventDefault();
    goToSection(currentSection - 1);
  }
});

// Nav dots
document.querySelectorAll('.dot').forEach((dot) => {
  dot.addEventListener('click', () => {
    goToSection(parseInt(dot.dataset.section));
  });
});

// Nav links
document.querySelectorAll('[data-section]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    goToSection(parseInt(el.dataset.section));
  });
});

// data-goto links
document.querySelectorAll('[data-goto]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    goToSection(parseInt(el.dataset.goto));
    // Close mobile menu if open
    document.getElementById('mobile-menu').classList.remove('open');
    document.querySelector('.nav-toggle').classList.remove('open');
  });
});

// Mobile menu toggle
const navToggle = document.querySelector('.nav-toggle');
const mobileMenu = document.getElementById('mobile-menu');
navToggle.addEventListener('click', () => {
  navToggle.classList.toggle('open');
  mobileMenu.classList.toggle('open');
});

mobileMenu.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    goToSection(parseInt(link.dataset.section));
    navToggle.classList.remove('open');
    mobileMenu.classList.remove('open');
  });
});

// ===========================
// RAYCASTER (hover interaction)
// ===========================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(-999, -999);
const interactiveObjects = [
  ...floatingShapes.map(s => s.mesh),
  ...letters.map(l => l.mesh),
  nibMesh, shaftMesh, feather,
];
let hoveredObject = null;

canvas.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

canvas.addEventListener('click', () => {
  if (hoveredObject) {
    // Pulse effect on click
    const obj = hoveredObject;
    const origScale = obj.scale.clone();
    obj.scale.multiplyScalar(1.5);
    const shrink = () => {
      obj.scale.lerp(origScale, 0.1);
      if (obj.scale.distanceTo(origScale) > 0.01) requestAnimationFrame(shrink);
      else obj.scale.copy(origScale);
    };
    requestAnimationFrame(shrink);
  }
});

// ===========================
// CURSOR GLOW (desktop only)
// ===========================
if (!isMobile) {
  const glow = document.createElement('div');
  glow.className = 'cursor-glow';
  document.body.appendChild(glow);

  document.addEventListener('mousemove', (e) => {
    glow.style.left = e.clientX + 'px';
    glow.style.top = e.clientY + 'px';
  });
}

// ===========================
// MOUSE PARALLAX
// ===========================
let mouseX = 0, mouseY = 0;
document.addEventListener('mousemove', (e) => {
  mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
  mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
});

// ===========================
// CONTACT FORM
// ===========================
document.getElementById('contact-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('.btn');
  btn.textContent = 'Gesendet!';
  btn.style.background = '#4ade80';
  setTimeout(() => {
    btn.textContent = 'Nachricht senden';
    btn.style.background = '';
    e.target.reset();
  }, 3000);
});

// ===========================
// RESIZE
// ===========================
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
});

// ===========================
// ANIMATION LOOP
// ===========================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // Raycaster hover detection
  raycaster.setFromCamera(pointer, camera);
  const intersects = raycaster.intersectObjects(interactiveObjects, false);
  if (hoveredObject && (!intersects.length || intersects[0].object !== hoveredObject)) {
    if (hoveredObject.material.emissive) {
      hoveredObject.material.emissiveIntensity = hoveredObject.userData.origEmissive || 0;
    }
    canvas.style.cursor = 'default';
    hoveredObject = null;
  }
  if (intersects.length > 0) {
    const obj = intersects[0].object;
    if (obj !== hoveredObject) {
      hoveredObject = obj;
      if (obj.material.emissive) {
        obj.userData.origEmissive = obj.material.emissiveIntensity || 0;
        obj.material.emissiveIntensity = 0.5;
      }
      canvas.style.cursor = 'pointer';
    }
  }

  // Smooth camera movement
  currentCamPos.lerp(targetCamPos, CONFIG.lerpSpeed);
  currentLookAt.lerp(targetLookAt, CONFIG.lerpSpeed);

  // Mouse parallax offset
  const parallaxX = mouseX * 0.3;
  const parallaxY = mouseY * 0.15;

  camera.position.set(
    currentCamPos.x + parallaxX,
    currentCamPos.y + parallaxY,
    currentCamPos.z
  );
  camera.lookAt(currentLookAt);

  // Quill animation
  quillGroup.rotation.y = Math.sin(t * 0.3) * 0.2;
  quillGroup.rotation.z = 0.3 + Math.sin(t * 0.5) * 0.05;
  quillGroup.position.y = 2.5 + Math.sin(t * 0.4) * 0.3;

  // Floating letters
  for (const letter of letters) {
    letter.mesh.position.y = letter.baseY + Math.sin(t * letter.speed + letter.phase) * 0.5;
    letter.mesh.rotation.y += letter.rotSpeed * 0.02;
    // Always partially face camera
    letter.mesh.quaternion.slerp(camera.quaternion, 0.02);
  }

  // Ink drops
  for (const drop of inkDrops) {
    drop.mesh.position.y = drop.baseY + Math.sin(t * drop.speed + drop.phase) * 0.8;
    drop.mesh.position.x += drop.driftX;
    drop.mesh.position.z += drop.driftZ;
    // Wrap around
    if (Math.abs(drop.mesh.position.x) > 20) drop.driftX *= -1;
    if (Math.abs(drop.mesh.position.z) > 20) drop.driftZ *= -1;
  }

  // Particles
  const positions = particles.geometry.attributes.position.array;
  for (let i = 0; i < CONFIG.particleCount; i++) {
    positions[i * 3 + 1] += 0.005;
    if (positions[i * 3 + 1] > 12) {
      positions[i * 3 + 1] = -2;
      positions[i * 3] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    // Subtle sway
    positions[i * 3] += Math.sin(t + i) * 0.001;
  }
  particles.geometry.attributes.position.needsUpdate = true;

  // Rings
  for (let i = 0; i < rings.length; i++) {
    rings[i].rotation.z = t * 0.05 * (i % 2 === 0 ? 1 : -1);
    rings[i].position.y = 0.5 + Math.sin(t * 0.3 + i) * 0.2;
    rings[i].material.opacity = (0.08 - i * 0.012) + Math.sin(t * 0.5 + i) * 0.02;
  }

  // Floating shapes
  for (const shape of floatingShapes) {
    shape.mesh.position.y = shape.baseY + Math.sin(t * shape.speed + shape.phase) * 0.6;
    shape.mesh.rotation.x += shape.rotSpeed.x;
    shape.mesh.rotation.y += shape.rotSpeed.y;
    shape.mesh.rotation.z += shape.rotSpeed.z;
  }

  // Stroke group slow rotation
  strokeGroup.rotation.y = t * 0.02;

  // Light animations
  goldLight.intensity = 1.5 + Math.sin(t * 0.8) * 0.3;
  accentLight.position.x = Math.sin(t * 0.3) * 5;
  accentLight.position.z = Math.cos(t * 0.3) * 5;
  purpleLight1.intensity = 1 + Math.sin(t * 0.6) * 0.3;

  // Section-specific: bloom intensity shift
  const targetBloom = currentSection === 0 ? 0.4 : currentSection === 4 ? 0.6 : 0.3;
  bloomPass.strength += (targetBloom - bloomPass.strength) * 0.02;

  composer.render();
}

// ===========================
// INIT
// ===========================
function init() {
  // Hide loader after a brief delay
  setTimeout(() => {
    document.getElementById('loader').classList.add('hidden');
  }, 1500);

  animate();
}

init();
