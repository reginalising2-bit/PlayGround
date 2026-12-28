import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#world');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x536255);
scene.fog = new THREE.FogExp2(0x718071, 0.012);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.08, 180);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const ambient = new THREE.HemisphereLight(0xc9d9c0, 0x18251b, 1.55);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffddb0, 2.2);
sun.position.set(-32, 48, 22);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -65; sun.shadow.camera.right = 65;
sun.shadow.camera.top = 65; sun.shadow.camera.bottom = -65;
scene.add(sun);

const player = { x: 0, z: 52, y: 1.72, yaw: 0, pitch: 0, hp: 100, water: 82, food: 76, temp: 36.8, ammo: 30, reserve: 120, support: 3, weapon: 'rifle' };
const keys = Object.create(null);
const obstacles = [], enemies = [], allies = [], objectives = [];
let running = false, paused = false, finished = false, elapsed = 0, kills = 0;
let toastTimer = 0, squadTimer = 0, supportCooldown = 0, fireCooldown = 0, damageFlash = 0;
const raycaster = new THREE.Raycaster();
const clock = new THREE.Clock();
const fogP = new THREE.Group();
scene.add(fogP);
const beacon = new THREE.PointLight(0xc5e885, 2, 14);
scene.add(beacon);

function mat(color, roughness = 1, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness, ...extra }); }
function addMesh(geometry, material, x, y, z, parent = scene) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh); return mesh;
}
function addObstacle(x, z, r, mesh) { obstacles.push({ x, z, r, mesh }); }
function showToast(message) {
  const toast = $('#toast'); toast.textContent = message; toast.classList.add('show'); toastTimer = 2.4;
}
function setPhase() {
  const done = objectives.filter(o => o.done).length;
  let phase, title, copy, count;
  if (!objectives[0].done) {
    phase = 'PHASE 01 / RECON'; title = 'Find the relay';
    copy = 'Locate the ridge signal station. Mark the enemy garrison before moving in.'; count = 0;
  } else if (objectives.slice(1, 4).some(o => !o.done)) {
    phase = 'PHASE 02 / SABOTAGE'; title = 'Plant the charges';
    copy = 'Infiltrate the garrison and arm charges at all three marked supply points.'; count = done - 1;
  } else if (enemies.some(e => e.officer && e.alive)) {
    phase = 'PHASE 03 / HIGH VALUE'; title = 'Eliminate the commander';
    copy = 'The command post is exposed. Find the officer and take him out.'; count = 3;
  } else {
    phase = 'PHASE 04 / EXFIL'; title = 'Reach extraction';
    copy = 'The command net is down. Regroup at the extraction clearing to finish the mission.'; count = 4;
  }
  $('#phase').textContent = phase; $('#objTitle').textContent = title; $('#objCopy').textContent = copy;
  $('#progress').querySelectorAll('i').forEach((el, i) => el.classList.toggle('done', i < count));
}

// The basin is a broad, uneven-looking forest floor framed by dense rainforest.
const ground = addMesh(new THREE.PlaneGeometry(150, 150, 1, 1), mat(0x344735), 0, -0.18, 0);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
const clearing = addMesh(new THREE.CircleGeometry(24, 48), mat(0x46523a), 0, -0.16, 5);
clearing.rotation.x = -Math.PI / 2; clearing.receiveShadow = true;

// Low ferns and broad-leaf plants add layered silhouettes without obscuring navigation.
const leafMat = [mat(0x304d32), mat(0x3d5d38), mat(0x53643b), mat(0x263e2e)];
const trunkMat = mat(0x493b2b), canopyMat = [mat(0x263d2d), mat(0x304a32), mat(0x3c5133)];
function makeTree(x, z, scale = 1, variant = 0) {
  const trunk = addMesh(new THREE.CylinderGeometry(.18 * scale, .34 * scale, 4.8 * scale, 7), trunkMat, x, 2.4 * scale - .1, z);
  const crown = addMesh(new THREE.SphereGeometry(2.2 * scale, 8, 6), canopyMat[variant % canopyMat.length], x, 4.7 * scale, z);
  crown.scale.set(1.05, 1.15, 1.05); crown.castShadow = true;
  addObstacle(x, z, 1.05 * scale, trunk);
  for (let j = 0; j < 3; j++) {
    const leaf = addMesh(new THREE.ConeGeometry(.65 * scale, 2.4 * scale, 5), leafMat[(variant + j) % leafMat.length], x + (j - 1) * .45 * scale, .8 * scale, z + (j % 2 - .5) * .5 * scale);
    leaf.rotation.z = (j - 1) * .34; leaf.rotation.x = (j - 1) * .18;
  }
}
let seed = 907;
function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
for (let i = 0; i < 245; i++) {
  const x = (random() - .5) * 142, z = (random() - .5) * 142;
  if (Math.hypot(x, z - 5) < 15 || (Math.abs(x) < 13 && z < -28 && z > -50)) continue;
  if (Math.hypot(x, z - 52) < 6) continue;
  makeTree(x, z, .7 + random() * .8, i % 3);
}
// Fallen timber and boulders are solid cover and help define small paths.
for (let i = 0; i < 33; i++) {
  const x = (random() - .5) * 100, z = (random() - .5) * 105;
  if (Math.hypot(x, z - 5) < 10 || (Math.abs(x) < 14 && z < -29 && z > -50)) continue;
  const rock = addMesh(new THREE.DodecahedronGeometry(.55 + random() * .7, 0), mat(i % 2 ? 0x515649 : 0x625e4d), x, .35, z);
  rock.scale.y = .65; addObstacle(x, z, .8, rock);
}

// Warm camp lights and the compact enemy installation mark the mission area.
function makeBuilding(x, z, w, d, color = 0x665d46) {
  const body = addMesh(new THREE.BoxGeometry(w, 2.5, d), mat(color), x, 1.25, z);
  const roof = addMesh(new THREE.BoxGeometry(w + .35, .22, d + .35), mat(0x383c31), x, 2.62, z);
  addObstacle(x, z, Math.max(w, d) * .48, body);
  return body;
}
makeBuilding(-7, -34, 8, 6, 0x625b45);
makeBuilding(8, -34, 8, 6, 0x625b45);
makeBuilding(0, -44, 8, 7, 0x554d3c);
for (const x of [-14, 14]) {
  const post = addMesh(new THREE.CylinderGeometry(.12, .15, 5.2, 7), trunkMat, x, 2.6, -37);
  const lamp = new THREE.PointLight(0xffb565, 1.4, 13); lamp.position.set(x, 4.4, -37); scene.add(lamp);
  addMesh(new THREE.SphereGeometry(.18, 8, 6), mat(0xffbb75, .35, { emissive: 0xff8a35, emissiveIntensity: 1.2 }), x, 4.7, -37);
}
// Relay mast and a pulsing green marker.
const mast = addMesh(new THREE.CylinderGeometry(.09, .16, 7, 6), mat(0x646858), -25, 3.5, -12);
for (let i = 0; i < 3; i++) {
  const arm = addMesh(new THREE.BoxGeometry(2.3 - i * .45, .08, .08), mat(0x777a65), -25, 5.8 - i * .8, -12);
  arm.rotation.z = (i - 1) * .12;
}
const relayLamp = addMesh(new THREE.SphereGeometry(.26, 10, 8), mat(0xbde886, .3, { emissive: 0x70b442, emissiveIntensity: 2 }), -25, 7.2, -12);
beacon.position.set(-25, 7.3, -12);

function addMarker(objective, color) {
  const group = new THREE.Group(); group.position.set(objective.x, .1, objective.z); scene.add(group);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, .06, 7, 28), mat(color, .4, { emissive: color, emissiveIntensity: .65 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = .07; group.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.045, .18, 2.8, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .24, depthWrite: false }));
  beam.position.y = 1.45; group.add(beam); objective.marker = group;
}
objectives.push(
  { kind: 'recon', x: -25, z: -12, done: false },
  { kind: 'charge', x: -11, z: -35, done: false },
  { kind: 'charge', x: 11, z: -35, done: false },
  { kind: 'charge', x: 0, z: -47, done: false },
  { kind: 'extract', x: 0, z: 54, done: false }
);
objectives.forEach((o, i) => addMarker(o, i === 0 ? 0xb9df83 : i === 4 ? 0x8bc4ce : 0xd8875f));

// Patrols use simple low-poly silhouettes; the commander is visually distinct.
const skinMat = mat(0x9b8064), uniformMat = mat(0x35463a), darkMat = mat(0x252c26), officerMat = mat(0x5c4938);
function makeEnemy(x, z, officer = false) {
  const root = new THREE.Group(); root.position.set(x, 0, z); scene.add(root);
  const cloth = officer ? officerMat : uniformMat;
  const torso = addMesh(new THREE.BoxGeometry(.62, .92, .35), cloth, 0, 1.15, 0, root);
  torso.userData.enemyRoot = root;
  const head = addMesh(new THREE.SphereGeometry(.23, 8, 7), skinMat, 0, 1.83, 0, root); head.userData.enemyRoot = root;
  const legs = addMesh(new THREE.BoxGeometry(.46, .66, .32), darkMat, 0, .37, 0, root); legs.userData.enemyRoot = root;
  const pack = addMesh(new THREE.BoxGeometry(.48, .55, .2), mat(0x414638), 0, 1.15, -.25, root); pack.userData.enemyRoot = root;
  if (officer) {
    const sash = addMesh(new THREE.BoxGeometry(.68, .12, .39), mat(0xb66b46), 0, 1.38, .01, root);
    sash.rotation.z = -.3; sash.userData.enemyRoot = root;
    const marker = addMesh(new THREE.SphereGeometry(.11, 8, 6), mat(0xd67a55, .4, { emissive: 0x9d3e2d, emissiveIntensity: .65 }), 0, 2.2, 0, root);
    marker.userData.enemyRoot = root;
  }
  const enemy = { x, z, mesh: root, alive: true, hp: officer ? 100 : 55, officer, alert: 0, lastAttack: -10, patrol: Math.random() * Math.PI * 2 };
  root.userData.enemy = enemy; enemies.push(enemy); return enemy;
}
for (const [x, z] of [[-12,-28],[-1,-29],[13,-31],[-15,-39],[14,-41],[-4,-49],[5,-40],[21,-28],[-20,-31]]) makeEnemy(x, z);
makeEnemy(0, -42, true);

// Four distant squadmates reinforce the insertion/extraction story.
for (let i = 0; i < 4; i++) {
  const group = new THREE.Group(); group.position.set((i - 1.5) * 1.25, 0, 57 + (i % 2) * 1.3); scene.add(group);
  addMesh(new THREE.BoxGeometry(.48, .8, .3), mat(0x4c5945), 0, 1.1, 0, group);
  addMesh(new THREE.SphereGeometry(.2, 8, 7), skinMat, 0, 1.72, 0, group);
  allies.push(group);
}

// A minimal first-person rifle silhouette stays attached to the camera.
const weaponRig = new THREE.Group(); camera.add(weaponRig); scene.add(camera);
const gunMat = mat(0x252a25, .6), metalMat = mat(0x454a42, .45);
const receiver = addMesh(new THREE.BoxGeometry(.16, .15, .55), gunMat, .34, -.31, -.72, weaponRig);
const barrel = addMesh(new THREE.CylinderGeometry(.035, .035, .62, 8), metalMat, .34, -.27, -1.17, weaponRig);
barrel.rotation.x = Math.PI / 2;
addMesh(new THREE.BoxGeometry(.13, .32, .16), gunMat, .34, -.52, -.56, weaponRig);
addMesh(new THREE.BoxGeometry(.09, .11, .26), metalMat, .34, -.19, -.58, weaponRig);

// Procedural rain and low mist are centered on the player as the patrol moves.
const rainCount = 520;
const rainPositions = new Float32Array(rainCount * 3);
for (let i = 0; i < rainCount; i++) {
  rainPositions[i * 3] = (random() - .5) * 38;
  rainPositions[i * 3 + 1] = random() * 18;
  rainPositions[i * 3 + 2] = (random() - .5) * 38;
}
const rainGeometry = new THREE.BufferGeometry();
rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
const rain = new THREE.Points(rainGeometry, new THREE.PointsMaterial({ color: 0xc3d0c0, size: .045, transparent: true, opacity: 0, depthWrite: false }));
scene.add(rain);
const mist = new THREE.Mesh(new THREE.CircleGeometry(17, 32), new THREE.MeshBasicMaterial({ color: 0xc0cbbb, transparent: true, opacity: .055, depthWrite: false, side: THREE.DoubleSide }));
mist.rotation.x = -Math.PI / 2; mist.position.y = .015; fogP.add(mist);

function blocked(x, z, r = .38) {
  if (x < -70 || x > 70 || z < -70 || z > 70) return true;
  for (const o of obstacles) if (Math.hypot(o.x - x, o.z - z) < o.r + r) return true;
  for (const b of [[-7,-34,4,3],[8,-34,4,3],[0,-44,4,3.5]])
    if (Math.abs(x - b[0]) < b[2] + r && Math.abs(z - b[1]) < b[3] + r) return true;
  return false;
}
function updateMovement(dt) {
  if (!running || paused || finished) return;
  let forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  let strafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (!forward && !strafe) return;
  const len = Math.hypot(forward, strafe) || 1; forward /= len; strafe /= len;
  const speed = (keys.ShiftLeft || keys.ShiftRight) ? 5.8 : 3.25;
  const dx = (-Math.sin(player.yaw) * forward + Math.cos(player.yaw) * strafe) * speed * dt;
  const dz = (-Math.cos(player.yaw) * forward - Math.sin(player.yaw) * strafe) * speed * dt;
  if (!blocked(player.x + dx, player.z)) player.x += dx;
  if (!blocked(player.x, player.z + dz)) player.z += dz;
  camera.position.set(player.x, player.y, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
}
function updateEnemies(dt) {
  for (const e of enemies) {
    if (!e.alive) continue;
    const dx = player.x - e.x, dz = player.z - e.z, dist = Math.hypot(dx, dz) || .01;
    if (dist < 55) e.alert = Math.max(e.alert, .55);
    if (dist < 12) e.alert = Math.min(1, e.alert + .12 * dt);
    if (e.alert > .35 && dist > 8 && dist < 42) {
      const move = (e.officer ? 1.1 : 1.55) * dt;
      const nx = e.x + dx / dist * move, nz = e.z + dz / dist * move;
      if (!blocked(nx, nz, .32)) { e.x = nx; e.z = nz; e.mesh.position.set(e.x, 0, e.z); }
    }
    if (dist < 20) e.mesh.rotation.y = Math.atan2(dx, dz);
    if (e.alert > .45 && dist < 38 && elapsed - e.lastAttack > (e.officer ? 1.5 : 2.1)) {
      e.lastAttack = elapsed;
      if (Math.random() < Math.min(.48, dist < 16 ? .48 : .28)) {
        const damage = (e.officer ? 13 : 8) + Math.random() * 5;
        player.hp = Math.max(0, player.hp - damage * (dist < 18 ? 1 : .72));
        $('#damage').classList.add('on'); setTimeout(() => $('#damage').classList.remove('on'), 120);
        showToast('UNDER FIRE'); if (player.hp <= 0) loseMission('WOUNDED IN ACTION');
      }
    }
  }
  allies.forEach((ally, i) => { ally.position.z -= Math.sin(elapsed * .35 + i) * .0008; });
}
function updatePrompt() {
  let target = null, best = 99;
  const phase = !objectives[0].done ? 'recon' : objectives.slice(1, 4).some(o => !o.done) ? 'charge' : enemies.some(e => e.officer && e.alive) ? 'officer' : 'extract';
  const list = phase === 'recon' ? [objectives[0]] : phase === 'charge' ? objectives.slice(1, 4) : phase === 'extract' ? [objectives[4]] : [];
  for (const o of list) {
    if (o.done) continue;
    const d = Math.hypot(player.x - o.x, player.z - o.z);
    if (d < best) { best = d; target = o; }
  }
  $('#prompt').innerHTML = target && best < 3.2
    ? phase === 'recon' ? '<b>E</b> MARK SIGNAL RELAY' : phase === 'charge' ? '<b>E</b> ARM CHARGE' : '<b>E</b> MOVE TO EXTRACTION'
    : phase === 'officer' ? 'COMMANDER IN THE AO · ELIMINATE' : '';
}
function interact() {
  if (!running || paused || finished) return;
  let phase = !objectives[0].done ? 'recon' : objectives.slice(1, 4).some(o => !o.done) ? 'charge' : enemies.some(e => e.officer && e.alive) ? 'officer' : 'extract';
  const list = phase === 'recon' ? [objectives[0]] : phase === 'charge' ? objectives.slice(1, 4) : phase === 'extract' ? [objectives[4]] : [];
  const target = list.filter(o => !o.done).sort((a, b) => Math.hypot(player.x - a.x, player.z - a.z) - Math.hypot(player.x - b.x, player.z - b.z))[0];
  if (!target || Math.hypot(player.x - target.x, player.z - target.z) > 3.2) return;
  target.done = true; target.marker.visible = false;
  if (target.kind === 'recon') showToast('RELAY MARKED · GARRISON LOCATED');
  else if (target.kind === 'charge') showToast(`CHARGE ARMED · ${objectives.filter(o => o.kind === 'charge' && o.done).length}/3`);
  else { winMission(); return; }
  setPhase();
}
function shoot() {
  if (!running || paused || finished || fireCooldown > 0) return;
  fireCooldown = player.weapon === 'knife' ? .55 : .13;
  if (player.weapon === 'knife') {
    const target = enemies.filter(e => e.alive && Math.hypot(player.x - e.x, player.z - e.z) < 2.4)
      .sort((a, b) => Math.hypot(player.x-a.x, player.z-a.z) - Math.hypot(player.x-b.x, player.z-b.z))[0];
    if (target) damageEnemy(target, 48, true);
    else showToast('KNIFE · OUT OF REACH');
    return;
  }
  if (player.ammo <= 0) { showToast('MAGAZINE EMPTY · PRESS R'); return; }
  player.ammo--;
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const targets = enemies.filter(e => e.alive).flatMap(e => e.mesh.children);
  const hit = raycaster.intersectObjects(targets, false).find(h => h.distance < 58);
  if (hit) {
    const target = hit.object.userData.enemyRoot?.userData.enemy;
    if (target) damageEnemy(target, target.officer ? 38 : 55, false);
  }
  $('#crosshair').classList.add('hit'); setTimeout(() => $('#crosshair').classList.remove('hit'), 90);
  updateHUD();
}
function damageEnemy(enemy, amount, melee) {
  if (!enemy?.alive) return;
  enemy.hp -= amount; enemy.alert = 1;
  if (enemy.hp <= 0) {
    enemy.alive = false; enemy.mesh.visible = false; kills++;
    showToast(enemy.officer ? 'COMMANDER DOWN' : melee ? 'HOSTILE NEUTRALIZED' : 'TARGET DOWN');
    if (enemy.officer) setPhase();
  } else showToast('TARGET HIT');
}
function reload() {
  if (player.weapon !== 'rifle' || player.ammo >= 30 || player.reserve <= 0 || !running || paused) return;
  const amount = Math.min(30 - player.ammo, player.reserve); player.ammo += amount; player.reserve -= amount;
  showToast('MAGAZINE RELOADED'); updateHUD();
}
function useKit(type) {
  if (!running || paused || finished) return;
  if (type === 'water' && player.water < 100) { player.water = Math.min(100, player.water + 38); showToast('CANTEEN · HYDRATION RESTORED'); }
  else if (type === 'food' && player.food < 100) { player.food = Math.min(100, player.food + 36); showToast('FIELD RATION · ENERGY RESTORED'); }
  else showToast('KIT UNAVAILABLE');
  updateHUD();
}
function callSupport() {
  if (!running || paused || finished || supportCooldown > 0) return;
  if (player.support <= 0) { showToast('NO SUPPORT ASSETS AVAILABLE'); return; }
  player.support--; supportCooldown = 18;
  const point = new THREE.Vector3(player.x, 0, player.z).add(new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)).multiplyScalar(22));
  const flare = addMesh(new THREE.SphereGeometry(.24, 8, 6), mat(0xff9a5c, .3, { emissive: 0xff6132, emissiveIntensity: 2 }), point.x, 1, point.z);
  const light = new THREE.PointLight(0xff8552, 4, 20); light.position.set(point.x, 4, point.z); scene.add(light);
  const nearby = enemies.filter(e => e.alive && Math.hypot(e.x - point.x, e.z - point.z) < 17);
  nearby.forEach(e => damageEnemy(e, 120, false));
  showToast(nearby.length ? `SUPPORT STRIKE · ${nearby.length} HOSTILE${nearby.length > 1 ? 'S' : ''} NEUTRALIZED` : 'SUPPORT STRIKE · AREA CLEAR');
  setTimeout(() => { scene.remove(flare); scene.remove(light); flare.geometry.dispose(); flare.material.dispose(); }, 2300);
  updateHUD();
}
function drawMap() {
  const map = $('#map'), ctx = map.getContext('2d'), w = map.width, h = map.height;
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#17231b'; ctx.fillRect(0, 0, w, h);
  const px = x => w / 2 + x * 1.65, py = z => h / 2 + z * 1.65;
  ctx.strokeStyle = '#53634a'; ctx.lineWidth = 1;
  for (let x = 20; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
  for (let y = 20; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.fillStyle = '#334631';
  for (const o of obstacles) { ctx.beginPath(); ctx.arc(px(o.x), py(o.z), 2.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#be7957';
  for (const e of enemies) if (e.alive) { ctx.beginPath(); ctx.arc(px(e.x), py(e.z), e.officer ? 4 : 2.7, 0, Math.PI * 2); ctx.fill(); }
  objectives.forEach((o, i) => {
    if (o.done) return; ctx.fillStyle = i === 4 ? '#8bc4ce' : '#c4dc88';
    ctx.beginPath(); ctx.arc(px(o.x), py(o.z), 4, 0, Math.PI * 2); ctx.fill();
  });
  ctx.save(); ctx.translate(px(player.x), py(player.z)); ctx.rotate(-player.yaw);
  ctx.fillStyle = '#f2f0dc'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(-5, 5); ctx.lineTo(0, 3); ctx.lineTo(5, 5); ctx.closePath(); ctx.fill(); ctx.restore();
}
function updateHUD() {
  $('#healthNum').textContent = `${Math.ceil(player.hp)}%`; $('#healthBar').style.width = `${player.hp}%`;
  $('#waterNum').textContent = `${Math.floor(player.water)}%`; $('#waterBar').style.width = `${player.water}%`;
  $('#foodNum').textContent = `${Math.floor(player.food)}%`; $('#foodBar').style.width = `${player.food}%`;
  $('#tempNum').textContent = `${player.temp.toFixed(1)}° C`; $('#tempBar').style.width = `${Math.max(0, Math.min(100, (player.temp - 32) * 28))}%`;
  $('#ammo').textContent = player.ammo; $('#reserve').textContent = player.reserve; $('#supportNum').textContent = player.support;
  const deg = (((-player.yaw * 180 / Math.PI) % 360) + 360) % 360;
  const dirs = ['N','NE','E','SE','S','SW','W','NW'];
  $('#heading').textContent = dirs[Math.round(deg / 45) % 8]; $('#degrees').textContent = `${String(Math.round(deg)).padStart(3, '0')}°`;
  $('#coords').textContent = `${String(Math.round(20 + player.x / 8)).padStart(2, '0')} / ${String(Math.round(20 - player.z / 8)).padStart(2, '0')}`;
  const mins = (342 + elapsed * .32) % 1440 | 0;
  $('#clock').textContent = `${String(Math.floor(mins / 60) % 24).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}
function winMission() {
  if (finished) return; finished = true; running = false; document.exitPointerLock?.();
  $('#endcard').classList.remove('hidden'); $('#endTitle').textContent = 'MISSION COMPLETE';
  $('#endCopy').textContent = 'The garrison has been broken and the extraction team is airborne. Operation Nightfall is a confirmed success.';
  $('#endStats').innerHTML = `<div>HOSTILES KIA<strong>${kills}</strong></div><div>CHARGES SET<strong>${objectives.filter(o => o.kind === 'charge' && o.done).length}/3</strong></div><div>MISSION TIME<strong>${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}</strong></div><div>STATUS<strong>EXTRACTED</strong></div>`;
}
function loseMission(reason) {
  if (finished) return; finished = true; running = false; document.exitPointerLock?.();
  $('#endcard').classList.remove('hidden'); $('#endTitle').textContent = 'MISSION FAILED';
  $('#endCopy').textContent = `${reason}. Your team will remain inside the basin until recovery forces arrive.`;
  $('#endStats').innerHTML = `<div>HOSTILES KIA<strong>${kills}</strong></div><div>OBJECTIVES<strong>${objectives.filter(o => o.done).length}/5</strong></div><div>MISSION TIME<strong>${Math.floor(elapsed / 60)}:${String(Math.floor(elapsed % 60)).padStart(2, '0')}</strong></div><div>STATUS<strong>KIA</strong></div>`;
}
function togglePause(force) {
  if (!running || finished) return;
  paused = force ?? !paused;
  $('#pause').classList.toggle('hidden', !paused);
  if (paused) document.exitPointerLock?.();
}
function launch() {
  running = true; paused = false; $('#intro').classList.add('hidden');
  camera.position.set(player.x, player.y, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  renderer.domElement.requestPointerLock?.();
  showToast('RADIO CHECK · SQUAD GREEN');
}
$('#deploy').addEventListener('click', launch);
$('#resume').addEventListener('click', () => { togglePause(false); renderer.domElement.requestPointerLock?.(); });
let pointerLockJustAcquired = false;
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === renderer.domElement) {
    pointerLockJustAcquired = true;
    return;
  }
  if (running && !finished && !paused) togglePause(true);
});
document.addEventListener('keydown', event => {
  keys[event.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  if (event.repeat) return;
  if (event.code === 'Escape') { if (running) togglePause(); return; }
  if (event.code === 'KeyE' || event.code === 'Enter') interact();
  if (event.code === 'KeyR') reload();
  if (event.code === 'KeyG') useKit('water');
  if (event.code === 'KeyX') useKit('food');
  if (event.code === 'KeyQ') callSupport();
  if (event.code === 'Digit1') { player.weapon = 'rifle'; weaponRig.visible = true; $('#weaponSub').textContent = 'SAFE · SELECT-FIRE'; }
  if (event.code === 'Digit2') { player.weapon = 'knife'; weaponRig.visible = false; $('#weaponSub').textContent = 'FIELD KNIFE · CLOSE QUARTERS'; }
  if (event.code === 'Space') shoot();
});
document.addEventListener('keyup', event => { keys[event.code] = false; });
document.addEventListener('mousemove', event => {
  if (!running || paused || finished) return;
  if (document.pointerLockElement === renderer.domElement) {
    if (pointerLockJustAcquired) {
      pointerLockJustAcquired = false;
      if (Math.abs(event.movementX) > 120 || Math.abs(event.movementY) > 120) return;
    }
    player.yaw -= event.movementX * .0022;
    player.pitch = THREE.MathUtils.clamp(player.pitch - event.movementY * .0018, -1.25, 1.25);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  }
});
renderer.domElement.addEventListener('mousedown', event => {
  if (event.button !== 0 || !running || paused) return;
  if (document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.();
  shoot();
});
renderer.domElement.addEventListener('contextmenu', event => event.preventDefault());
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7)); renderer.setSize(innerWidth, innerHeight);
});

// Touch controls: left-side drag moves; right-side drag looks; buttons perform core actions.
const touchStyle = document.createElement('style');
touchStyle.textContent = `#touchControls{display:none;position:fixed;inset:auto 0 0;z-index:8;height:155px;pointer-events:none;color:#eef1e6;font:10px 'DM Mono',monospace}.touchpad{position:absolute;left:16px;bottom:15px;width:118px;height:118px;border:1px solid #d5e0c566;border-radius:50%;background:#0b100c66;pointer-events:auto;touch-action:none}.touchpad:after{content:'MOVE';position:absolute;inset:0;display:grid;place-items:center;opacity:.7}.touchbuttons{position:absolute;right:13px;bottom:14px;display:grid;grid-template-columns:repeat(2,54px);gap:7px;pointer-events:auto}.touchbuttons button{height:42px;padding:0 3px;background:#0b100cbb;border:1px solid #d5e0c577;color:#e7e6d9;font:9px 'DM Mono',monospace;touch-action:none}@media(max-width:700px){#touchControls{display:block}#status{bottom:165px!important}#weapon{bottom:164px!important}.kit{bottom:232px!important}}`;
document.head.appendChild(touchStyle);
const touchControls = document.createElement('div'); touchControls.id = 'touchControls';
touchControls.innerHTML = '<div class="touchpad"></div><div class="touchbuttons"><button data-act="fire">FIRE</button><button data-act="interact">USE</button><button data-act="reload">RELOAD</button><button data-act="knife">KNIFE</button></div>';
document.body.appendChild(touchControls);
const touchpad = touchControls.querySelector('.touchpad');
let moveTouch = null, lookTouch = null, lastLook = null;
touchpad.addEventListener('pointerdown', event => { moveTouch = event.pointerId; touchpad.setPointerCapture(event.pointerId); });
touchpad.addEventListener('pointermove', event => {
  if (event.pointerId !== moveTouch) return;
  const rect = touchpad.getBoundingClientRect(), dx = event.clientX - (rect.left + rect.width / 2), dy = event.clientY - (rect.top + rect.height / 2);
  keys.KeyW = dy < -12; keys.KeyS = dy > 12; keys.KeyA = dx < -12; keys.KeyD = dx > 12;
});
function clearMove() { moveTouch = null; keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; }
touchpad.addEventListener('pointerup', clearMove); touchpad.addEventListener('pointercancel', clearMove);
renderer.domElement.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch' || !running || paused) return;
  if (event.clientX > innerWidth * .42) { lookTouch = event.pointerId; lastLook = { x: event.clientX, y: event.clientY }; }
});
renderer.domElement.addEventListener('pointermove', event => {
  if (event.pointerType !== 'touch' || event.pointerId !== lookTouch || !lastLook) return;
  player.yaw -= (event.clientX - lastLook.x) * .006; player.pitch = THREE.MathUtils.clamp(player.pitch - (event.clientY - lastLook.y) * .005, -1.25, 1.25);
  lastLook = { x: event.clientX, y: event.clientY }; camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
});
renderer.domElement.addEventListener('pointerup', event => { if (event.pointerId === lookTouch) { lookTouch = null; lastLook = null; } });
touchControls.querySelectorAll('button').forEach(button => button.addEventListener('pointerdown', event => {
  event.preventDefault();
  if (button.dataset.act === 'fire') shoot();
  if (button.dataset.act === 'interact') interact();
  if (button.dataset.act === 'reload') reload();
  if (button.dataset.act === 'knife') { player.weapon = player.weapon === 'knife' ? 'rifle' : 'knife'; weaponRig.visible = player.weapon === 'rifle'; $('#weaponSub').textContent = player.weapon === 'knife' ? 'FIELD KNIFE · CLOSE QUARTERS' : 'SAFE · SELECT-FIRE'; }
}));

setPhase();
const gameClock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(.05, gameClock.getDelta());
  if (running && !paused && !finished) {
    elapsed += dt; fireCooldown = Math.max(0, fireCooldown - dt); supportCooldown = Math.max(0, supportCooldown - dt);
    updateMovement(dt); updateEnemies(dt); updatePrompt(); updateHUD(); drawMap();
    player.water = Math.max(0, player.water - dt * .085); player.food = Math.max(0, player.food - dt * .045);
    if (player.water < 8 || player.food < 8) player.hp = Math.max(0, player.hp - dt * 1.2);
    if (player.hp <= 0) loseMission('WOUNDED IN ACTION');
  }
  rain.visible = elapsed > 25 || Math.random() < .0008; rain.material.opacity = rain.visible ? .26 : 0;
  if (rain.visible) {
    const positions = rain.geometry.attributes.position.array;
    for (let i = 1; i < positions.length; i += 3) { positions[i] -= dt * 14; if (positions[i] < 0) positions[i] = 18; }
    rain.geometry.attributes.position.needsUpdate = true; rain.position.set(player.x, 0, player.z);
  }
  fogP.rotation.y += dt * .008; fogP.position.set(player.x, 0, player.z);
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('#toast').classList.remove('show'); }
  if (squadTimer > 0) { squadTimer -= dt; if (squadTimer <= 0) $('#squadmsg').style.opacity = 0; }
  objectives.forEach(o => { if (o.marker?.visible) o.marker.rotation.y += dt * 1.4; });
  beacon.intensity = 2 + Math.sin(elapsed * 4) * 1.5;
  renderer.render(scene, camera);
}
updateHUD(); drawMap();
requestAnimationFrame(animate);
