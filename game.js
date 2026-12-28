import * as THREE from 'three';

const canvas = document.querySelector('#game-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x899083);
scene.fog = new THREE.FogExp2(0x899083, 0.0105);
const camera = new THREE.PerspectiveCamera(76, innerWidth / innerHeight, 0.08, 180);
camera.position.set(0, 1.68, 15);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.17;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const hemi = new THREE.HemisphereLight(0xc8d1c5, 0x343b2e, 2.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd5a2, 3.1); sun.position.set(-32, 42, 18); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -55; sun.shadow.camera.right = 55; sun.shadow.camera.top = 50; sun.shadow.camera.bottom = -50; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; scene.add(sun);
const fill = new THREE.DirectionalLight(0x9caeae, 0.75); fill.position.set(28, 12, -30); scene.add(fill);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mat = (color, roughness = .85, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const mats = {
  dirt: mat(0x676958), grass: mat(0x5e694f), darkGrass: mat(0x434d3c), concrete: mat(0x77796d), concreteDark: mat(0x4a5048), metal: mat(0x47504b,.55,.72), rust: mat(0x694a36,.76,.36), wood: mat(0x5c5140), tarp: mat(0x4b584b,.98), black: mat(0x171c19,.45,.42), amber: mat(0xf0a755,.48,.12), glass: new THREE.MeshStandardMaterial({color:0x333e3a,roughness:.2,metalness:.6}), white: mat(0xbcbba7), leaf1: mat(0x303d31), leaf2: mat(0x46523d), leaf3: mat(0x596047), bark: mat(0x443d31), sandbag: mat(0x777362), red: mat(0x9e4735)
};
function box(parent, x,y,z, sx,sy,sz, material, cast=true, receive=true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz), material); mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=receive; parent.add(mesh); return mesh;
}
function cyl(parent,x,y,z,r1,r2,h,material,segments=8) { const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m; }
function makeTexture(base, speckle, size=256, count=4500) {
  const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,size,size);
  for(let i=0;i<count;i++){g.globalAlpha=Math.random()*.22;g.fillStyle=speckle[Math.floor(Math.random()*speckle.length)];const s=rand(1,5);g.fillRect(Math.random()*size,Math.random()*size,s,s)}g.globalAlpha=1;
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;
}
const groundTexture=makeTexture('#626654',['#87876e','#434a3c','#aaa187','#384136'],256,7000); groundTexture.repeat.set(28,28);
const groundMat=new THREE.MeshStandardMaterial({map:groundTexture,roughness:1});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(140,130),groundMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.06;ground.receiveShadow=true;scene.add(ground);
// Broken gravel service road, the visual route through the compound.
const roadMat=new THREE.MeshStandardMaterial({map:makeTexture('#777668',['#999584','#565649','#b0a78e'],256,3000),roughness:1});roadMat.map.repeat.set(2,8);
const road=new THREE.Mesh(new THREE.PlaneGeometry(13,100),roadMat);road.rotation.x=-Math.PI/2;road.position.set(2,-.025,-8);road.receiveShadow=true;scene.add(road);
// Road shoulders and worn patches.
for(let i=0;i<45;i++){const x=rand(-7,11),z=rand(-53,38);const r=rand(.3,1.7);const p=new THREE.Mesh(new THREE.CircleGeometry(r,7),Math.random()>.5?mats.concreteDark:mats.dirt);p.rotation.x=-Math.PI/2;p.position.set(x,.005,z);p.scale.set(rand(.7,1.5),rand(.5,1.4),1);scene.add(p)}
// Distant wooded perimeter.
const treeGroup=new THREE.Group();scene.add(treeGroup);
function addTree(x,z,scale=1){const group=new THREE.Group();group.position.set(x,0,z);group.scale.setScalar(scale);treeGroup.add(group);cyl(group,0,2.1,0,.19,.3,4.2,mats.bark,7);
  for(let i=0;i<3;i++){const cone=new THREE.Mesh(new THREE.ConeGeometry(rand(1.5,2.2),rand(3.2,4.8),7),[mats.leaf1,mats.leaf2,mats.leaf3][Math.floor(Math.random()*3)]);cone.position.set(rand(-.18,.18),3.7+i*1.35,0);cone.castShadow=true;cone.receiveShadow=true;group.add(cone)}
}
for(let i=0;i<95;i++){let x,z;if(Math.random()<.5){x=rand(-58,-29);z=rand(-53,46)}else{x=rand(30,58);z=rand(-53,46)}addTree(x,z,rand(.75,1.45))}
for(let i=0;i<20;i++){addTree(rand(-53,53),rand(-58,-47),rand(.8,1.4))}
// Wire perimeter fence and concrete posts.
for(const side of [-1,1]){
  const fenceX=side*29;
  for(let z=-42;z<=32;z+=4.5){box(scene,fenceX,1.15,z,.14,2.3,.14,mats.concreteDark);box(scene,fenceX,1.9,z,.22,.12,.22,mats.rust)}
  const wire=new THREE.Mesh(new THREE.BoxGeometry(.045,1.5,75),new THREE.MeshStandardMaterial({color:0x414941,metalness:.65,roughness:.6,wireframe:true}));wire.position.set(fenceX,1.05,-5);scene.add(wire);
  box(scene,fenceX+side*.4,2.03,-5,.08,.08,75,mats.metal,false);
}
// Warehouse shells with roof seams, loading bays, grimy skylights.
function warehouse(x,z,w,d,rotation=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
  box(g,0,2.65,0,w,5.3,d,mats.concreteDark);box(g,0,5.35,0,w+.4,.22,d+.4,mats.rust);
  for(let xx=-w/2+.5;xx<w/2;xx+=1.3){box(g,xx,2.7,d/2+.03,.045,4.9,.05,mats.metal,false)}
  box(g,0,1.6,d/2+.04,4.6,3.2,.09,mats.black);box(g,0,3.26,d/2+.1,4.85,.13,.15,mats.rust);
  box(g,-w/2+.22,2.7,0,.3,5.5,.4,mats.rust);box(g,w/2-.22,2.7,0,.3,5.5,.4,mats.rust);
  for(let i=-1;i<=1;i++){box(g,i*3.1,4.5,-d/2-.05,1.2,.55,.08,mats.glass);box(g,i*3.1,4.5,-d/2-.1,.08,.7,.1,mats.metal)}
  for(let i=0;i<5;i++){box(g,-w/2+1+i*(w-2)/4,.35,d/2+.24,.12,.24,.13,mats.amber,false)}
  return g;
}
warehouse(-12,-12,16,12,-.08);warehouse(12,-29,18,14,.1);
// Guard shack, watch tower and utility cabinets.
const shack=new THREE.Group();shack.position.set(21,0,5);scene.add(shack);box(shack,0,1.7,0,5.4,3.4,5,mats.concrete);box(shack,0,3.45,0,5.8,.22,5.4,mats.rust);
for(const x of [-1.6,1.6])box(shack,x,2.25,2.54,1.15,.85,.08,mats.glass);
box(shack,-.2,1.2,2.57,.85,2.4,.1,mats.black);
const tower=new THREE.Group();tower.position.set(-22,0,-36);scene.add(tower);for(const x of [-1.6,1.6])for(const z of [-1.6,1.6])box(tower,x,3,z,.18,6,.18,mats.metal);box(tower,0,5.6,0,4.3,.22,4.3,mats.metal);box(tower,0,3.2,0,4,.16,4,mats.metal);
for(let y=.8;y<5;y+=.75)box(tower,0,y,1.6,3.3,.09,.08,mats.metal,false);
box(tower,0,6.35,0,4.5,1.2,4.5,mats.concreteDark);box(tower,0,7.05,0,4.8,.18,4.8,mats.rust);
// Containers and field clutter.
function container(x,z,color,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);const cm=mat(color,.62,.48);box(g,0,1.3,0,7,2.6,2.7,cm);for(let xx=-3.2;xx<=3.2;xx+=.5)box(g,xx,1.3,1.37,.055,2.45,.055,mats.metal,false);box(g,0,2.62,0,7.08,.12,2.8,mats.metal)}
container(-22,12,0x59634f,.08);container(23,-13,0x555d50,-.08);
// Sandbag emplacements.
function sandbagLine(x,z,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);for(let row=0;row<2;row++)for(let i=0;i<5;i++){const b=box(g,(i-2)*1.12,.32+row*.48,0,1.05,.48,.53,mats.sandbag);b.rotation.y=rand(-.08,.08)}}
sandbagLine(-3,-8,.1);sandbagLine(17,-4,Math.PI/2);sandbagLine(-19,-28,.2);
// Barrels, tires, crates and power equipment.
for(const [x,z] of [[-5,6],[8,-7],[17,-20],[-23,-7],[4,-33]]){cyl(scene,x,.55,z,.42,.42,1.1,Math.random()>.4?mats.rust:mats.metal,12);cyl(scene,x,1.12,z,.42,.42,.08,mats.metal,12)}
function crate(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);box(g,0,.55,0,1.1*s,1.1*s,1.1*s,mats.wood);for(const yy of [.18,.87]){box(g,0,yy,.57,1.12,.09,.08,mats.metal,false);box(g,0,yy,-.57,1.12,.09,.08,mats.metal,false)}box(g,0,.55,0,1.16,.08,1.16,mats.wood)}
for(const [x,z] of [[-8,3],[-16,-3],[7,-22],[17,-34],[-4,-37],[25,10]])crate(x,z,rand(.8,1.2));
for(const [x,z] of [[-8,-20],[5,-15],[19,-27],[-25,3],[3,7],[24,-39]]){const tire=new THREE.Mesh(new THREE.TorusGeometry(.56,.17,8,18),mats.black);tire.position.set(x,.5,z);tire.rotation.x=Math.PI/2;tire.castShadow=true;scene.add(tire)}
// Yard lights, cable runs, warning placards, and vegetation clumps add scale to the compound.
for(const [x,z] of [[-25,-8],[25,-22],[-7,-39],[8,5]]){
  const pole=new THREE.Group();pole.position.set(x,0,z);scene.add(pole);cyl(pole,0,4.2,0,.11,.15,8.4,mats.metal,8);box(pole,.7,7.8,0,1.5,.1,.12,mats.metal);box(pole,1.3,7.68,0,.35,.18,.28,mats.amber,false);const lamp=new THREE.PointLight(0xffc984,17,18,2);lamp.position.set(x+1.3,7.4,z);scene.add(lamp);
}
for(let i=0;i<110;i++){const x=rand(-31,31),z=rand(-43,30);if(Math.abs(x)<4&&z>-40)continue;const h=rand(.07,.24);const tuft=new THREE.Group();tuft.position.set(x,0,z);scene.add(tuft);for(let n=0;n<3;n++){const blade=new THREE.Mesh(new THREE.ConeGeometry(.035,h,4),Math.random()>.5?mats.grass:mats.darkGrass);blade.position.set(rand(-.12,.12),h/2,rand(-.12,.12));blade.rotation.z=rand(-.3,.3);tuft.add(blade)}}
// Red boundary markers and a weathered site sign.
for(let z=-38;z<30;z+=12){box(scene,-28.4,1.2,z,.24,2.4,.24,mats.red);box(scene,28.4,1.2,z,.24,2.4,.24,mats.red)}
const sign=new THREE.Group();sign.position.set(1,2.3,-43);scene.add(sign);box(sign,0,0,0,7,1.8,.18,mats.concreteDark);box(sign,-1.7,.1,.11,2.8,1.15,.04,mats.red,false);box(sign,1.4,.1,.12,2.7,.14,.05,mats.white,false);box(sign,1.4,-.23,.12,2.1,.09,.05,mats.white,false);
// Interactive encrypted drives with a warm signal LED and projected beacon.
const objectives=[{x:-3,z:-10},{x:8,z:-27},{x:-20,z:-31}];
const driveMeshes=[];
for(let i=0;i<objectives.length;i++){
  const o=objectives[i],g=new THREE.Group();g.position.set(o.x,.25,o.z);scene.add(g);
  const body=box(g,0,.22,0,.48,.12,.3,mats.black);body.rotation.y=.35;box(g,.18,.28,.05,.12,.05,.12,mats.amber,false);const antenna=cyl(g,-.15,.39,-.07,.018,.018,.3,mats.metal,6);antenna.rotation.z=-.22;
  const halo=new THREE.Mesh(new THREE.RingGeometry(.48,.57,32),new THREE.MeshBasicMaterial({color:0xe8a95f,side:THREE.DoubleSide,transparent:true,opacity:.8}));halo.rotation.x=-Math.PI/2;halo.position.y=.025;g.add(halo);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.11,.42,2.5,16,1,true),new THREE.MeshBasicMaterial({color:0xe1a45c,transparent:true,opacity:.08,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=1.3;g.add(beam);
  const light=new THREE.PointLight(0xe6a45e,2.2,5);light.position.y=.8;g.add(light);driveMeshes.push({group:g,obj:o,halo,beam,light,index:i,collected:false});
}
// Extraction flare and landing pad sit beyond the far perimeter approach.
const extract={x:22,z:-39};
const pad=new THREE.Group();pad.position.set(extract.x,0,extract.z);scene.add(pad);
const padBase=new THREE.Mesh(new THREE.CircleGeometry(4.4,48),new THREE.MeshStandardMaterial({color:0x39463d,roughness:.92,metalness:.1}));padBase.rotation.x=-Math.PI/2;padBase.position.y=.015;pad.add(padBase);
for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.RingGeometry(3.15-i*.75,3.22-i*.75,48),new THREE.MeshBasicMaterial({color:i===0?0x78d59b:0x78d59b,transparent:true,opacity:.65-i*.12,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.04+i*.002;pad.add(ring)}
for(const [dx,dz] of [[-3.4,-3.4],[3.4,-3.4],[-3.4,3.4],[3.4,3.4]]){cyl(pad,dx,.5,dz,.09,.11,1,mats.metal,8);const fl=new THREE.PointLight(0x7be0a4,2.5,7);fl.position.set(dx,.8,dz);pad.add(fl);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.11,8,8),new THREE.MeshBasicMaterial({color:0x8cfcba}));bulb.position.set(dx,1,dz);pad.add(bulb)}
const smoke=new THREE.Group();smoke.position.set(extract.x,0,extract.z);scene.add(smoke);for(let i=0;i<8;i++){const puff=new THREE.Mesh(new THREE.SphereGeometry(rand(.4,.8),8,8),new THREE.MeshBasicMaterial({color:0x8ae0a8,transparent:true,opacity:.065,depthWrite:false}));puff.position.set(rand(-.4,.4),rand(1,5),rand(-.4,.4));puff.scale.set(.8,rand(1,2),.8);smoke.add(puff)}
// First-person carbine view model: machined receiver, rails, optics, handguard, and gloved support arm.
const weapon=new THREE.Group();camera.add(weapon);weapon.position.set(.35,-.34,-.68);
const gunMetal=mat(0x303632,.42,.76), gunPoly=mat(0x252b28,.7,.08), rubber=mat(0x191d1a,.9), steel=mat(0x647068,.34,.8);
box(weapon,0,0,0,.2,.17,.48,gunMetal);box(weapon,0,.095,-.02,.16,.08,.28,gunPoly);box(weapon,0,-.105,.035,.16,.1,.24,gunPoly);
box(weapon,0,-.13,-.04,.17,.1,.12,rubber);box(weapon,0,-.31,.1,.18,.35,.21,gunPoly);box(weapon,0,-.43,.07,.14,.08,.12,rubber);
box(weapon,0,.04,-.35,.13,.11,.44,gunPoly);box(weapon,0,.01,-.59,.11,.1,.2,gunMetal);cyl(weapon,0,.04,-.87,.045,.045,.55,steel,12).rotation.x=Math.PI/2;
box(weapon,0,.12,-.26,.22,.055,.52,gunMetal);for(let z=-.46;z>-.8;z-=.11)box(weapon,0,.155,z,.19,.014,.025,steel,false);
box(weapon,0,.22,-.16,.13,.1,.17,gunPoly);box(weapon,0,.29,-.16,.075,.045,.14,steel,false);box(weapon,0,.35,-.16,.025,.075,.04,rubber,false);
for(const x of [-.04,.04])box(weapon,x,.19,-.29,.018,.08,.04,steel,false);
const forearm=box(weapon,-.18,-.21,-.37,.19,.17,.39,mat(0x4c584a,.95),true);forearm.rotation.z=-.2;
const glove=box(weapon,-.12,-.19,-.13,.14,.13,.22,mat(0x353b32,.88),true);glove.rotation.z=-.17;
const muzzleFlash=new THREE.Group();muzzleFlash.position.set(0,.04,-1.16);weapon.add(muzzleFlash);const flashBall=new THREE.Mesh(new THREE.SphereGeometry(.12,8,8),new THREE.MeshBasicMaterial({color:0xffdf8a}));flashBall.scale.set(.75,.75,1.8);muzzleFlash.add(flashBall);const flashLight=new THREE.PointLight(0xffb456,0,5);muzzleFlash.add(flashLight);muzzleFlash.visible=false;
const tracerMat=new THREE.LineBasicMaterial({color:0xffd69a,transparent:true,opacity:.8});
// Hostile patrols: layered uniforms, plate carriers, helmets, and short rifles.
const enemies=[];
function makeEnemy(x,z,seed){
  const root=new THREE.Group();root.position.set(x,0,z);scene.add(root);const body=new THREE.Group();root.add(body);const shade=[0x41483b,0x4c493b,0x384239,0x56503f][seed%4];const cloth=mat(shade,.97), vest=mat(0x292f2b,.85), skin=mat(0x89745e,.98), eGun=mat(0x272d2a,.56,.65);
  const torso=box(body,0,1.15,0,.58,.75,.34,cloth);box(body,0,1.25,.19,.56,.48,.12,vest);box(body,0,1.42,.258,.25,.13,.025,mat(seed%2?0x5b5645:0x454c3f),false);box(body,0,1.61,0,.22,.25,.24,skin);const helmet=new THREE.Mesh(new THREE.SphereGeometry(.15,10,8),mat(0x30362f,.72));helmet.scale.set(1.3,.74,1.15);helmet.position.y=1.77;helmet.castShadow=true;body.add(helmet);box(body,0,1.63,.13,.2,.055,.06,vest);
  const armL=box(body,-.39,1.2,.01,.18,.59,.19,cloth);armL.rotation.z=-.17;const armR=box(body,.39,1.2,.01,.18,.59,.19,cloth);armR.rotation.z=.17;
  const legL=box(body,-.17,.46,0,.23,.69,.27,cloth);const legR=box(body,.17,.46,0,.23,.69,.27,cloth);box(body,-.17,.09,.045,.25,.17,.38,rubber);box(body,.17,.09,.045,.25,.17,.38,rubber);
  const rifle=box(body,.22,1.03,.37,.11,.1,.72,eGun);rifle.rotation.x=-.06;box(body,.22,1.08,.04,.16,.22,.22,vest);
  const hitbox=new THREE.Mesh(new THREE.SphereGeometry(.52,10,8),new THREE.MeshBasicMaterial({transparent:true,opacity:.001,depthWrite:false}));hitbox.position.set(0,1.22,0);root.add(hitbox);
  const eye=new THREE.PointLight(0xff563c,.15,1);eye.position.set(0,1.65,.3);body.add(eye);
  const e={root,body,hitbox,health:100,alive:true,cooldown:rand(1,3),seed,walk:rand(0,10),origin:new THREE.Vector3(x,0,z),alert:false};hitbox.userData.enemy=e;enemies.push(e);return e;
}
[[-7,-20],[14,-16],[-20,-37],[5,-38],[25,-26]].forEach((p,i)=>makeEnemy(p[0],p[1],i));
const player={pos:new THREE.Vector3(0,1.68,15),yaw:0,pitch:0,health:100,armor:68,stamina:100,ammo:30,reserve:120,drives:0,kills:0,alive:true,started:false,paused:false,ended:false,reloading:false,shootCooldown:0,hitTime:0,toastTime:0,extractTime:0,extracting:false,operationTime:0};
camera.position.copy(player.pos);camera.rotation.order='YXZ';
const keys={};let mouseLocked=false,lookTouch=null,joystick=null,fireHeld=false;const raycaster=new THREE.Raycaster();raycaster.far=90;
const $=s=>document.querySelector(s);
const ui={title:$('#title-screen'),hud:$('#hud'),loading:$('#loading-screen'),pause:$('#pause-overlay'),end:$('#end-overlay'),endCard:$('#end-overlay .pause-card'),toast:$('#toast'),crosshair:$('#crosshair'),prompt:$('#interact-prompt'),interactText:$('#interact-text'),extractProgress:$('#extract-progress'),extractFill:$('#extract-fill'),extractSeconds:$('#extract-seconds'),hit:$('#hit-marker'),damage:$('#damage-flash'),healthFill:$('#health-fill'),healthValue:$('#health-value'),armor:$('#armor-value'),stamina:$('#stamina-value'),ammo:$('#ammo-current'),reserve:$('#ammo-reserve'),driveCount:$('#drive-count'),objective:$('#objective-text'),objectiveProgress:$('#objective-progress'),threat:$('#threat-callout'),radio:$('#radio-text')};

const colliders=[{x:-12,z:-12,w:16,d:12},{x:12,z:-29,w:18,d:14},{x:21,z:5,w:5.4,d:5},{x:-22,z:12,w:7,d:2.7},{x:23,z:-13,w:7,d:2.7}];
function blocked(x,z){if(Math.abs(x)>27.7||z<-45||z>38)return true;for(const c of colliders)if(Math.abs(x-c.x)<c.w/2+.38&&Math.abs(z-c.z)<c.d/2+.38)return true;return false}
function showToast(message,duration=2.1){ui.toast.textContent=message;ui.toast.classList.add('show');player.toastTime=duration}
function updateObjective(){ui.driveCount.textContent=`${player.drives} / 3`;ui.objectiveProgress.style.width=`${player.drives/3*100}%`;if(player.drives>=3){ui.objective.innerHTML='REACH EXTRACTION POINT <span>PAD 04</span>';ui.radio.textContent='“All drives accounted for. Get to the green smoke. Move!”';$('#zone-status-text').textContent='EXTRACTION OPEN'}else{$('#zone-status-text').textContent='CONTESTED'}}
function updateHUD(dt){
  ui.healthValue.textContent=Math.max(0,Math.ceil(player.health));ui.healthFill.style.width=`${Math.max(0,player.health)}%`;ui.armor.textContent=Math.ceil(player.armor);ui.stamina.textContent=Math.ceil(player.stamina);ui.ammo.textContent=player.ammo;ui.reserve.textContent=player.reserve;
  ui.healthFill.style.background=player.health<30?'#ef745f':'#c1d0aa';
  const activeEnemies=enemies.filter(e=>e.alive);ui.threat.classList.toggle('hidden',!activeEnemies.some(e=>e.root.position.distanceTo(player.pos)<19));
  const nearest=driveMeshes.filter(d=>!d.collected).sort((a,b)=>a.group.position.distanceTo(player.pos)-b.group.position.distanceTo(player.pos))[0];const driveNear=nearest&&nearest.group.position.distanceTo(player.pos)<2.6;const atExtract=player.pos.distanceTo(new THREE.Vector3(extract.x,player.pos.y,extract.z))<4.6;
  let showPrompt=false;if(driveNear){showPrompt=true;ui.interactText.textContent=`PICK UP ENCRYPTED DRIVE 0${nearest.index+1}`}else if(atExtract&&player.drives<3){showPrompt=true;ui.interactText.textContent='SECURE ALL 3 DATA DRIVES FIRST'}else if(atExtract&&player.drives>=3){showPrompt=true;ui.interactText.textContent=keys.KeyE?'RELEASING EXTRACTION BEACON':'HOLD E TO EXTRACT'}
  ui.prompt.classList.toggle('hidden',!showPrompt);ui.extractProgress.classList.toggle('hidden',!player.extracting);
  if(player.extracting){const left=Math.max(0,5-player.extractTime);ui.extractSeconds.textContent=left.toFixed(1);ui.extractFill.style.width=`${player.extractTime/5*100}%`}
  updateMap();
}
function updateMap(){
  const px=player.pos.x,pz=player.pos.z;const playerDot=$('.map-player');playerDot.style.left=`${50+px/60*100}%`;playerDot.style.top=`${50+pz/100*100}%`;playerDot.style.transform=`rotate(${-player.yaw}rad)`;
  const mapEnemies=$('#map-enemies');mapEnemies.innerHTML='';for(const e of enemies)if(e.alive){const d=document.createElement('i');d.className='map-enemy';d.style.left=`${50+e.root.position.x/60*100}%`;d.style.top=`${50+e.root.position.z/100*100}%`;mapEnemies.append(d)}
  const loot=$('#map-loot');loot.innerHTML='';for(const d of driveMeshes)if(!d.collected){const el=document.createElement('i');el.className='map-loot-dot';el.style.left=`${50+d.obj.x/60*100}%`;el.style.top=`${50+d.obj.z/100*100}%`;loot.append(el)}
}
function damagePlayer(amount){if(!player.alive||player.ended)return;const absorb=Math.min(player.armor,amount*.62);player.armor-=absorb;player.health-=amount-absorb;player.hitTime=.22;ui.damage.classList.add('show');if(player.health<=0){player.health=0;finish(false)}}
function finish(success){if(player.ended)return;player.ended=true;player.extracting=false;document.exitPointerLock?.();ui.end.classList.remove('hidden');ui.end.setAttribute('data-state','active');ui.endCard.classList.toggle('failure',!success);$('#end-kicker').textContent=success?'MISSION COMPLETE':'OPERATOR DOWN';$('#end-title').textContent=success?'EXTRACTED.':'LOST IN THE ZONE.';$('#end-copy').textContent=success?'Intel recovered. The perimeter team has you. Good work, operator.':'Your signal went dark before the extraction window. The zone keeps what it takes.';$('#debrief-intel').textContent=`${String(player.drives).padStart(2,'0')} / 03`;$('#debrief-hostiles').textContent=String(player.kills).padStart(2,'0');$('#debrief-status').textContent=success?'ALIVE':'KIA';}
function collectDrive(d){if(d.collected)return;d.collected=true;player.drives++;scene.remove(d.group);updateObjective();showToast(`ENCRYPTED DRIVE 0${d.index+1} SECURED`);if(player.drives===3)showToast('ALL INTEL SECURED — EXTRACTION POINT MARKED',3)}
function reload(){if(player.reloading||player.ammo===30||player.reserve<=0||!player.started||player.paused)return;player.reloading=true;showToast('RELOADING',1.5);weapon.rotation.x=-.14;setTimeout(()=>{if(player.ended)return;const n=Math.min(30-player.ammo,player.reserve);player.ammo+=n;player.reserve-=n;player.reloading=false;weapon.rotation.x=0;},1450)}
function shoot(){if(!player.started||player.paused||player.ended||player.reloading||player.shootCooldown>0)return;if(player.ammo<=0){showToast('MAGAZINE EMPTY — PRESS R',1.1);player.shootCooldown=.35;return}player.ammo--;player.shootCooldown=.18;player.hitTime=0;weapon.position.z=-.61;weapon.rotation.x=.035;camera.rotation.x=clamp(camera.rotation.x-.006,-1.35,1.35);muzzleFlash.visible=true;flashLight.intensity=18;setTimeout(()=>{muzzleFlash.visible=false;flashLight.intensity=0;},65);
  raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const targets=enemies.filter(e=>e.alive).map(e=>e.hitbox);const hits=raycaster.intersectObjects(targets,false);let end=raycaster.ray.origin.clone().add(raycaster.ray.direction.clone().multiplyScalar(68));
  if(hits.length){const target=hits[0].object.userData.enemy;if(target?.alive){target.health-=38;target.alert=true;target.cooldown=Math.min(target.cooldown,.3);end.copy(hits[0].point);ui.hit.classList.add('show');setTimeout(()=>ui.hit.classList.remove('show'),105);if(target.health<=0){target.alive=false;player.kills++;target.root.rotation.x=-1.25;target.root.position.y=-.3;showToast('HOSTILE NEUTRALIZED',1.2)}}}
  const traceGeom=new THREE.BufferGeometry().setFromPoints([camera.position.clone(),end]);const trace=new THREE.Line(traceGeom,tracerMat);scene.add(trace);setTimeout(()=>{scene.remove(trace);traceGeom.dispose()},65);
}

function deploy(){if(player.started)return;player.started=true;player.paused=false;ui.title.classList.remove('visible');ui.title.style.display='none';ui.title.setAttribute('data-state','closed');ui.hud.classList.remove('hidden');ui.hud.setAttribute('data-state','active');canvas.requestPointerLock?.();showToast('INSERTION COMPLETE — MOVE TO THE FIRST MARKER',3)}
$('#deploy-button').addEventListener('click',deploy);
$('#resume-button').addEventListener('click',()=>{player.paused=false;ui.pause.classList.add('hidden');ui.pause.setAttribute('data-state','closed');canvas.requestPointerLock?.()});
$('#retry-button').addEventListener('click',()=>location.reload());
canvas.addEventListener('click',()=>{if(player.started&&!player.paused&&!player.ended&&!mouseLocked)canvas.requestPointerLock?.()});
document.addEventListener('pointerlockchange',()=>{const was=mouseLocked;mouseLocked=document.pointerLockElement===canvas;if(was&&!mouseLocked&&player.started&&!player.ended&&!player.paused){player.paused=true;ui.pause.classList.remove('hidden');ui.pause.setAttribute('data-state','active')}});
document.addEventListener('mousemove',e=>{if(!mouseLocked||player.paused||!player.started)return;player.yaw-=e.movementX*.0022;player.pitch=clamp(player.pitch-e.movementY*.0019,-1.34,1.34);camera.rotation.set(player.pitch,player.yaw,0,'YXZ')});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;if(e.code==='KeyR')reload();if(e.code==='Escape'&&player.started&&mouseLocked){document.exitPointerLock?.()}
  if(e.code==='KeyE'&&player.started&&!player.paused&&!player.ended){const nearest=driveMeshes.filter(d=>!d.collected).sort((a,b)=>a.group.position.distanceTo(player.pos)-b.group.position.distanceTo(player.pos))[0];if(nearest&&nearest.group.position.distanceTo(player.pos)<2.6)collectDrive(nearest)}
});
document.addEventListener('keyup',e=>{keys[e.code]=false});
document.addEventListener('mousedown',e=>{if(e.button===0&&player.started&&!player.paused&&!player.ended){if(!mouseLocked)canvas.requestPointerLock?.();else shoot()}});
document.addEventListener('contextmenu',e=>e.preventDefault());
// Simple mobile controls: thumbstick, drag-to-look, and large fire/interact buttons.
if(('ontouchstart'in window)||navigator.maxTouchPoints>0){
  const controls=document.createElement('div');controls.id='touch-controls';controls.innerHTML='<div class="touch-stick" id="touch-stick"><i></i><b></b></div><div class="touch-actions"><button id="touch-fire">FIRE</button><button id="touch-interact">USE</button><button id="touch-reload">R</button></div>';document.body.append(controls);
  const stick=$('#touch-stick'),nub=stick.querySelector('b');let stickId=null,stickX=0,stickY=0;
  stick.addEventListener('pointerdown',e=>{e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(e.pointerId);const r=stick.getBoundingClientRect();stickX=r.left+r.width/2;stickY=r.top+r.height/2;moveStick(e)});
  stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e)});
  function moveStick(e){const dx=e.clientX-stickX,dy=e.clientY-stickY,len=Math.max(1,Math.hypot(dx,dy)),mag=Math.min(34,len);nub.style.transform=`translate(${dx/len*mag}px,${dy/len*mag}px)`;keys.KeyA=dx/len*mag<-8;keys.KeyD=dx/len*mag>8;keys.KeyW=dy/len*mag<-8;keys.KeyS=dy/len*mag>8}
  function resetStick(){stickId=null;nub.style.transform='';keys.KeyA=keys.KeyD=keys.KeyW=keys.KeyS=false}
  stick.addEventListener('pointerup',resetStick);stick.addEventListener('pointercancel',resetStick);
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){lookTouch={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)}});
  canvas.addEventListener('pointermove',e=>{if(lookTouch&&e.pointerId===lookTouch.id){const dx=e.clientX-lookTouch.x,dy=e.clientY-lookTouch.y;player.yaw-=dx*.006;player.pitch=clamp(player.pitch-dy*.005,-1.34,1.34);camera.rotation.set(player.pitch,player.yaw,0,'YXZ');lookTouch.x=e.clientX;lookTouch.y=e.clientY}});
  canvas.addEventListener('pointerup',()=>lookTouch=null);canvas.addEventListener('pointercancel',()=>lookTouch=null);
  const fire=$('#touch-fire');fire.addEventListener('pointerdown',e=>{e.preventDefault();fireHeld=true;shoot()});fire.addEventListener('pointerup',()=>fireHeld=false);fire.addEventListener('pointercancel',()=>fireHeld=false);
  $('#touch-interact').addEventListener('pointerdown',e=>{e.preventDefault();keys.KeyE=true;const nearest=driveMeshes.filter(d=>!d.collected).sort((a,b)=>a.group.position.distanceTo(player.pos)-b.group.position.distanceTo(player.pos))[0];if(nearest&&nearest.group.position.distanceTo(player.pos)<2.6)collectDrive(nearest)});$('#touch-interact').addEventListener('pointerup',()=>keys.KeyE=false);
  $('#touch-reload').addEventListener('pointerdown',e=>{e.preventDefault();reload()});
}
let mapTick=0,walkClock=0;
function update(dt){
  if(!player.started||player.paused||player.ended)return;
  player.operationTime+=dt;player.shootCooldown=Math.max(0,player.shootCooldown-dt);if(player.hitTime>0){player.hitTime-=dt;if(player.hitTime<=0)ui.damage.classList.remove('show')}
  if(player.toastTime>0){player.toastTime-=dt;if(player.toastTime<=0)ui.toast.classList.remove('show')}
  const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);const sprint=(keys.ShiftLeft||keys.ShiftRight)&&forward>0&&player.stamina>2;const speed=sprint?7.4:4.15;
  const moving=forward!==0||side!==0;if(moving){const length=Math.hypot(forward,side)||1;const fx=Math.sin(player.yaw),fz=-Math.cos(player.yaw),rx=Math.cos(player.yaw),rz=Math.sin(player.yaw);const dx=(fx*forward+rx*side)/length*speed*dt,dz=(fz*forward+rz*side)/length*speed*dt;if(!blocked(player.pos.x+dx,player.pos.z))player.pos.x+=dx;if(!blocked(player.pos.x,player.pos.z+dz))player.pos.z+=dz;walkClock+=dt*(sprint?13:8);if(sprint)player.stamina=Math.max(0,player.stamina-24*dt)}else player.stamina=Math.min(100,player.stamina+14*dt);
  if(fireHeld)shoot();camera.position.set(player.pos.x,1.68+Math.sin(walkClock)*(.012*(moving?1:0)),player.pos.z);camera.rotation.set(player.pitch,player.yaw,0,'YXZ');weapon.position.y=-.34+Math.sin(walkClock*2)*(.008*(moving?1:0));weapon.position.z=THREE.MathUtils.damp(weapon.position.z,-.68,15,dt);weapon.rotation.x=THREE.MathUtils.damp(weapon.rotation.x,0,12,dt);
  for(const d of driveMeshes)if(!d.collected){d.halo.material.opacity=.55+Math.sin(player.operationTime*3+d.index)*.25;d.group.rotation.y+=dt*.32;d.light.intensity=2.2+Math.sin(player.operationTime*4)*.5}
  // AI patrols close in when alerted and engage from a defensible distance.
  const active=enemies.filter(e=>e.alive);for(const e of active){const dx=player.pos.x-e.root.position.x,dz=player.pos.z-e.root.position.z,dist=Math.hypot(dx,dz);e.cooldown-=dt;e.walk+=dt*6;const engaged=dist<24||e.alert;
    if(engaged){e.alert=true;e.root.rotation.y=Math.atan2(dx,dz);if(dist>8){const step=Math.min(dt*.72,Math.max(0,dist-7));const nx=e.root.position.x+dx/dist*step,nz=e.root.position.z+dz/dist*step;if(!blocked(nx,nz)){e.root.position.x=nx;e.root.position.z=nz}e.body.position.y=Math.abs(Math.sin(e.walk))*.035;e.body.children[5].rotation.x=Math.sin(e.walk)*.22;e.body.children[6].rotation.x=-Math.sin(e.walk)*.22}
      if(e.cooldown<=0&&dist<22){e.cooldown=rand(1.7,2.7);if(Math.random()<(dist<10?.27:.16)){damagePlayer(rand(5,9));e.root.userData.lastFire=player.operationTime}}
    }else{e.root.position.x=e.origin.x+Math.sin(player.operationTime*.28+e.seed)*.65;e.root.position.z=e.origin.z+Math.cos(player.operationTime*.24+e.seed)*.55;e.root.rotation.y=Math.sin(player.operationTime*.18+e.seed)*.2}
  }
  const remaining=driveMeshes.filter(d=>!d.collected);const closeDrive=remaining.some(d=>d.group.position.distanceTo(player.pos)<2.6);const atPad=player.pos.distanceTo(new THREE.Vector3(extract.x,player.pos.y,extract.z))<4.6;
  if(atPad&&player.drives>=3&&keys.KeyE){player.extracting=true;player.extractTime+=dt;if(player.extractTime>=5)finish(true)}else if(player.extracting){player.extracting=false;player.extractTime=0;showToast('EXTRACTION INTERRUPTED',1.2)}
  if(atPad&&player.drives<3&&!closeDrive){};
  mapTick-=dt;if(mapTick<=0){mapTick=.22;updateHUD(dt)}
}
function animate(){requestAnimationFrame(animate);const now=performance.now();const dt=Math.min(.04,(now-(animate.last||now))/1000);animate.last=now;update(dt);smoke.children.forEach((p,i)=>{p.position.y=1.4+((now*.00035+i*.21)%1)*4.5;p.material.opacity=.035+Math.sin(now*.001+i)*.025});renderer.render(scene,camera)}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))});
setTimeout(()=>ui.loading.classList.add('done'),700);
updateObjective();updateMap();animate();


