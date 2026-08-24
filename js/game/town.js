import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { calcBuildingCost, getUnlockedSections } from '../utils/xp-formulas.js';
import { getCurrentPlayer } from '../auth/auth.js';
import { api } from '../utils/api.js';

let scene, camera, renderer, controls;
let buildings = [];
let onBeitMidrashClick = null;
let houseCount = 0;

const GRID_SIZE = 4;
const PLOT_SIZE = 3;

export function initTown(onBeitMidrashOpen) {
  onBeitMidrashClick = onBeitMidrashOpen;
  const container = document.getElementById('town-canvas-container');
  const canvas = document.getElementById('town-canvas');

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 40, 120);

  const aspect = container.clientWidth / container.clientHeight;
  camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 200);
  camera.position.set(25, 25, 25);
  camera.lookAt(0, 0, 0);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableRotate = true;
  controls.maxPolarAngle = Math.PI / 2.5;
  controls.minDistance = 10;
  controls.maxDistance = 60;
  controls.target.set(0, 0, 0);

  const ambient = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xfff5e0, 1.2);
  sun.position.set(20, 30, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun);

  createGround();
  createClouds();
  createBeitMidrash(0, 0);
  createPlotGrid();

  document.getElementById('build-house-btn')?.addEventListener('click', () => buildHouse());
  window.addEventListener('resize', onResize);

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(buildings, true);
    if (hits.length) {
      let obj = hits[0].object;
      while (obj.parent && !obj.userData.type) obj = obj.parent;
      if (obj.userData.type === 'beitMidrash' && onBeitMidrashClick) {
        onBeitMidrashClick();
      }
    }
  });

  animate();
}

function createGround() {
  const geo = new THREE.PlaneGeometry(80, 80);
  const mat = new THREE.MeshLambertMaterial({ color: 0x7ec850 });
  const ground = new THREE.Mesh(geo, mat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const pathGeo = new THREE.PlaneGeometry(60, 3);
  const pathMat = new THREE.MeshLambertMaterial({ color: 0xc4a882 });
  const path = new THREE.Mesh(pathGeo, pathMat);
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.01;
  scene.add(path);
}

function createPlotGrid() {
  const player = getCurrentPlayer();
  const level = Number(player?.Level) || 1;
  const sections = getUnlockedSections(level);

  for (let s = 0; s < sections; s++) {
    const offsetX = s * (GRID_SIZE * PLOT_SIZE + 4);
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let z = 0; z < GRID_SIZE; z++) {
        if (x === 1 && z === 1 && s === 0) continue;
        const marker = new THREE.Mesh(
          new THREE.PlaneGeometry(PLOT_SIZE - 0.3, PLOT_SIZE - 0.3),
          new THREE.MeshLambertMaterial({ color: 0x8fbc8f, transparent: true, opacity: 0.4 })
        );
        marker.rotation.x = -Math.PI / 2;
        marker.position.set(offsetX + x * PLOT_SIZE - 4.5, 0.02, z * PLOT_SIZE - 4.5);
        scene.add(marker);
      }
    }
  }
}

function createBeitMidrash(x, z) {
  const group = new THREE.Group();
  group.userData.type = 'beitMidrash';
  group.position.set(x, 0, z);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(5, 3, 4),
    new THREE.MeshLambertMaterial({ color: 0xf5f0e0 })
  );
  base.position.y = 1.5;
  base.castShadow = true;
  group.add(base);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(4, 2, 4),
    new THREE.MeshLambertMaterial({ color: 0x4a3728 })
  );
  roof.position.y = 4;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 2, 0.1),
    new THREE.MeshLambertMaterial({ color: 0x5c3a1e })
  );
  door.position.set(0, 1, 2.05);
  group.add(door);

  const label = createLabelSprite('בית מדרש');
  label.position.set(0, 5.5, 0);
  group.add(label);

  scene.add(group);
  buildings.push(group);
}

function buildHouse() {
  const player = getCurrentPlayer();
  const level = Number(player?.Level) || 1;
  const cost = calcBuildingCost('house', level);

  if (Number(player?.Zuzim) < cost) {
    alert(`אין מספיק זוזים. נדרשים ${cost} זוז.`);
    return;
  }

  houseCount++;
  const offset = houseCount * 3.5;
  const group = new THREE.Group();
  group.userData.type = 'house';

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 2, 2.5),
    new THREE.MeshLambertMaterial({ color: 0xe8dcc8 })
  );
  body.position.y = 1;
  body.castShadow = true;
  group.add(body);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2, 1.2, 4),
    new THREE.MeshLambertMaterial({ color: 0x8b4513 })
  );
  roof.position.y = 2.6;
  roof.rotation.y = Math.PI / 4;
  group.add(roof);

  group.position.set(-8 + (houseCount % 3) * 3.5, 0, 4 + Math.floor(houseCount / 3) * 3.5);
  scene.add(group);
  buildings.push(group);

  try {
    api.placeBuilding({
      email: player?.Email,
      type: 'house',
      sectionIndex: 0,
      plotIndex: houseCount,
    });
    api.updatePlayer(player.Email, { Zuzim: Number(player.Zuzim) - cost });
  } catch { /* demo mode */ }

  if (window.talmudGame?.onHouseBuilt) {
    window.talmudGame.onHouseBuilt(cost);
  }
}

function createClouds() {
  for (let i = 0; i < 6; i++) {
    const cloud = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(1 + Math.random() * 0.5, 8, 8),
        new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
      );
      puff.position.set(j * 1.2 - 1.2, Math.random() * 0.3, 0);
      cloud.add(puff);
    }
    cloud.position.set(
      (Math.random() - 0.5) * 50,
      15 + Math.random() * 8,
      (Math.random() - 0.5) * 50
    );
    cloud.userData.speed = 0.005 + Math.random() * 0.01;
    scene.add(cloud);
    buildings.push(cloud);
  }
}

function createLabelSprite(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(text, 128, 42);

  const texture = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: texture });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4, 1, 1);
  return sprite;
}

function animate() {
  requestAnimationFrame(animate);
  buildings.forEach((b) => {
    if (b.userData.speed) {
      b.position.x += b.userData.speed;
      if (b.position.x > 40) b.position.x = -40;
    }
  });
  controls.update();
  renderer.render(scene, camera);
}

function onResize() {
  const container = document.getElementById('town-canvas-container');
  if (!container || !camera || !renderer) return;
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}

export function getHouseCount() {
  return houseCount;
}

export function resizeTown() {
  onResize();
}
