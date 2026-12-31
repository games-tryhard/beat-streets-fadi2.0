(()=>{const $=id=>document.getElementById(id),wrap=document.querySelector('.canvas-wrap');$('gameCanvas').style.display='none';const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(wrap.clientWidth,wrap.clientWidth*500/960);R.outputColorSpace=THREE.SRGBColorSpace;R.domElement.style.cssText='display:block;width:100%;height:auto;aspect-ratio:960/500;touch-action:none';wrap.insertBefore(R.domElement,wrap.firstChild);const S=new THREE.Scene();S.background=new THREE.Color(0x101b2c);S.fog=new THREE.Fog(0x101b2c,25,80);const C=new THREE.PerspectiveCamera(58,1.92,.1,150);C.position.set(0,9,15);S.add(new THREE.HemisphereLight(0xbad7ff,0x263044,2));let sun=new THREE.DirectionalLight(0xffffff,2.5);sun.position.set(-8,18,10);S.add(sun);const M=c=>new THREE.MeshStandardMaterial({color:c,roughness:.65});let floor=new THREE.Mesh(new THREE.BoxGeometry(100,1,40),M(0x26384c));floor.position.y=-.55;S.add(floor);let road=new THREE.Mesh(new THREE.BoxGeometry(100,.04,13),M(0x17283b));road.position.y=.01;S.add(road);for(let x=-48;x<50;x+=6){let l=new THREE.Mesh(new THREE.BoxGeometry(2.3,.04,.12),M(0xc7ff45));l.position.set(x,.04,0);S.add(l);}for(let i=0;i<22;i++){let h=4+(i*13%9),b=new THREE.Mesh(new THREE.BoxGeometry(2.5,h,3),M(i%2?0x1a2a40:0x22344b));b.position.set(-48+i*4.6,h/2,-17);S.add(b);}const L=new THREE.TextureLoader(),T={};function sprite(f,w,h){if(!T[f]){T[f]=L.load('assets/'+f);T[f].colorSpace=THREE.SRGBColorSpace;}let o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:T[f],transparent:true,side:THREE.DoubleSide,depthWrite:false}));S.add(o);return o;}const P={x:0,z:3,y:0,vy:0,hp:100,face:1,inv:0,dash:0,ground:true},hero=sprite('fadi.png',1.5,2.6);const types={cup:['brainrot_cup.png',1.1,1.7,30,3,7,15,1.3,100],monkey:['brainrot_monkey.png',1.4,2.1,55,3.4,10,18,1.6,180],shark:['brainrot_shark.png',1.6,2.2,42,5,9,21,1.9,220],croc:['brainrot_croc.png',3,3.2,420,2.5,18,28,2.6,1500]};let E=[],B=[],Q=[],keys={},state='menu',score=0,kills=0,wave=1,timer=1,boss=false,paused=false,build=false,kind='wall',heavy=0,ulti=0,best=+(localStorage.getItem('bs-fadi-best')||0),mouse={x:0,z:0,ok:false};
// Battle-royale layer: third-person shoulder camera, hitscan weapon, ammo and shrinking storm.
let ammo=30,maxAmmo=30,reload=0,fireCd=0,stormTime=0,stormRadius=43,matchTime=180;
const battleHud=document.createElement('div');
battleHud.id='battleHud';
battleHud.innerHTML='<div class="br-left"><b>⚡ ZONE</b><span id="stormText">180 s</span></div><div class="br-center"><div class="br-crosshair">＋</div><small id="weaponText">FUSIL D’ASSAUT</small></div><div class="br-right"><b id="ammoText">30 / ∞</b><small>R : RECHARGER · CLIC : TIRER</small></div>';
Object.assign(battleHud.style,{position:'absolute',inset:'0',pointerEvents:'none',zIndex:'5',fontFamily:'Orbitron, sans-serif',color:'#fff'});
wrap.appendChild(battleHud);
const style=document.createElement('style');style.textContent='#battleHud .br-left,#battleHud .br-right{position:absolute;bottom:14px;padding:10px 14px;background:#081321cc;border:1px solid #c7ff45;border-radius:8px;display:flex;flex-direction:column;gap:4px;font-size:12px}#battleHud .br-left{left:14px}#battleHud .br-right{right:14px;text-align:right}#battleHud small{font:10px Rajdhani,sans-serif;color:#c7ff45}#battleHud .br-center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;text-shadow:0 2px 5px #000}#battleHud .br-crosshair{font:30px Arial;color:#c7ff45;text-shadow:0 0 8px #c7ff45}#battleHud .br-center small{background:#081321bb;padding:4px 8px;border-radius:4px}';
document.head.appendChild(style);
function updateBattleHud(){const a=document.getElementById('ammoText'),s=document.getElementById('stormText');if(a)a.textContent=reload>0?'RECHARGEMENT…':ammo+' / ∞';if(s)s.textContent=Math.max(0,Math.ceil(matchTime-stormTime))+' s';}
function shoot(){if(state!=='play'||paused||build||fireCd>0||reload>0)return;if(ammo<=0){toast('CHARGEUR VIDE — APPUIE SUR R');return;}ammo--;fireCd=.16;updateBattleHud();let target=null,bestD=999;for(const e of E){const dx=e.x-P.x,dz=e.z-P.z,d=Math.hypot(dx,dz),forward=P.face;const inFront=(dx*forward)>-1;if(inFront&&d<32&&d<bestD&&Math.abs(dz)<Math.max(3,d*.32)){target=e;bestD=d;}}if(target){hurt(target,target.k==='croc'?22:38);burst(target.x,target.z);}else{toast('TIR RATÉ !');}}
function reloadGun(){if(reload<=0&&ammo<maxAmmo){reload=1.25;toast('RECHARGEMENT…');}}
$('bestScore').textContent=String(best).padStart(6,'0');function hud(){$('healthFill').style.width=Math.max(0,P.hp)+'%';$('scoreValue').textContent=String(score).padStart(6,'0');$('waveValue').textContent=String(wave).padStart(2,'0');}function toast(t){$('toast').textContent=t;$('toast').classList.remove('show');void $('toast').offsetWidth;$('toast').classList.add('show');}function spawn(k){let a=types[k],side=Math.random()>.5?1:-1,e={k,x:P.x+side*(13+Math.random()*4),z:(Math.random()-.5)*8,hp:a[3]*(1+Math.min(wave-1,6)*.12),cd:.7};e.o=sprite(a[0],a[1],a[2]);E.push(e);}function burst(x,z){for(let i=0;i<8;i++){let o=new THREE.Mesh(new THREE.SphereGeometry(.07,6,6),new THREE.MeshBasicMaterial({color:0xc7ff45}));o.position.set(x+Math.random()-.5,.7+Math.random(),z+Math.random()-.5);S.add(o);Q.push({o,life:.5});}}function hurt(e,d){e.hp-=d;burst(e.x,e.z);if(e.hp<=0){score+=types[e.k][8];kills++;S.remove(e.o);E=E.filter(v=>v!==e);if(e.k==='croc'){score+=500;end(true);}else if(Math.random()<.2){P.hp=Math.min(100,P.hp+15);toast('+15 PV');}if(kills&&kills%8===0)wave=Math.min(9,1+Math.floor(kills/8));hud();}}function hit(d=36,r=2.7){if(state!=='play'||paused)return;for(let e of [...E]){let dx=e.x-P.x;if(Math.abs(dx)<r&&Math.abs(e.z-P.z)<2.5&&Math.sign(dx||1)===P.face){hurt(e,e.k==='croc'?d*.65:d);e.x+=P.face*.7;}}}function construct(k,x,z){let o;if(k==='wall'){o=new THREE.Mesh(new THREE.BoxGeometry(2.3,2.6,.65),M(0x718d3a));o.position.set(x,1.3,z);}else if(k==='floor'){o=new THREE.Mesh(new THREE.BoxGeometry(3.2,.25,2.6),M(0x1685a8));o.position.set(x,.2,z);}else{o=new THREE.Mesh(new THREE.BoxGeometry(3.2,.3,2.6),M(0xb96a32));o.rotation.z=-.25;o.position.set(x,.8,z);}S.add(o);B.push({x,z,o});}const ray=new THREE.Raycaster(),ptr=new THREE.Vector2(),pl=new THREE.Plane(new THREE.Vector3(0,1,0),0);R.domElement.addEventListener('pointermove',e=>{let r=R.domElement.getBoundingClientRect();ptr.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ptr,C);let p=new THREE.Vector3();if(ray.ray.intersectPlane(pl,p))mouse={x:p.x,z:p.z,ok:true};});R.domElement.addEventListener('pointerleave',()=>mouse.ok=false);R.domElement.addEventListener('pointerdown',e=>{if(e.button===0&&!build){shoot();}if(e.button===0&&build&&mouse.ok){let x=Math.round(mouse.x/2)*2,z=Math.round(mouse.z/2)*2;if(Math.abs(x)<45&&Math.abs(z)<16&&!B.some(b=>Math.hypot(b.x-x,b.z-z)<1.8)){construct(kind,x,z);toast('CONSTRUCTION POSÉE');}}if(e.button===2&&mouse.ok){let b=B.find(b=>Math.hypot(b.x-mouse.x,b.z-mouse.z)<2.5);if(b){S.remove(b.o);B=B.filter(v=>v!==b);}}});R.domElement.addEventListener('contextmenu',e=>e.preventDefault());function start(){E.forEach(e=>S.remove(e.o));B.forEach(b=>S.remove(b.o));Q.forEach(p=>S.remove(p.o));E=[];B=[];Q=[];P.x=0;P.z=3;P.hp=100;ammo=maxAmmo;reload=0;stormTime=0;stormRadius=43;matchTime=180;updateBattleHud();P.y=0;P.vy=0;P.ground=true;score=0;kills=0;wave=1;timer=.8;boss=false;paused=false;build=false;heavy=ulti=0;state='play';$('gameOverlay').classList.add('hidden');$('statusText').textContent='COMBAT 3D';hud();}function end(win){state=win?'win':'over';$('overlayTitle').textContent=win?'VILLE NETTOYÉE !':'FADI EST À TERRE';$('overlayText').textContent='Score final : '+score.toLocaleString('fr-FR')+' · Ennemis éliminés : '+kills+'.';$('overlayBtn').textContent='↻ REJOUER';$('gameOverlay').classList.remove('hidden');if(score>best){best=score;localStorage.setItem('bs-fadi-best',best);$('bestScore').textContent=String(best).padStart(6,'0');}}function sync(){document.querySelectorAll('[data-build-type]').forEach(b=>b.classList.toggle('selected',b.dataset.buildType===kind));}function down(e){let k=e.key.toLowerCase();keys[k]=true;if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(e.repeat)return;if(e.code==='Space')hit();if(k==='r')reloadGun();if(k==='f'&&heavy<=0){heavy=.7;hit(70,3.2);toast('FRAPPE PUISSANTE !');}if(k==='g'&&ulti<=0){ulti=8;E.slice().forEach(e=>{if(Math.hypot(e.x-P.x,e.z-P.z)<8)hurt(e,e.k==='croc'?48:95);});burst(P.x,P.z);toast('ULTIME !');}if(['x','w','arrowup'].includes(k)&&P.ground){P.vy=8;P.ground=false;}if(k==='shift'){P.dash=.22;P.inv=.4;}if(k==='b'){build=!build;$('buildToggle').classList.toggle('selected',build);}if(k==='1')kind='wall',sync();if(k==='2')kind='floor',sync();if(k==='3')kind='ramp',sync();if(k==='4')kind='cone',sync();if(k==='p')paused=!paused;}window.addEventListener('keydown',down);window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);$('playBtn').onclick=()=>{document.getElementById('game').scrollIntoView({behavior:'smooth'});start();};$('overlayBtn').onclick=start;$('howBtn').onclick=()=>document.getElementById('controls').scrollIntoView({behavior:'smooth'});$('buildToggle').onclick=()=>{build=!build;$('buildToggle').classList.toggle('selected',build);};document.querySelectorAll('[data-build-type]').forEach(b=>b.onclick=()=>{kind=b.dataset.buildType;sync();});let last=0;function frame(t){requestAnimationFrame(frame);let dt=Math.min(.033,(t-last)/1000||0);last=t;if(state==='play'&&!paused){fireCd=Math.max(0,fireCd-dt);if(reload>0){reload=Math.max(0,reload-dt);if(reload===0)ammo=maxAmmo;}stormTime=Math.min(matchTime,stormTime+dt);stormRadius=Math.max(9,43-34*(stormTime/matchTime));updateBattleHud();let dx=0,dz=0;if(keys.a||keys.arrowleft)dx--;if(keys.d||keys.arrowright)dx++;if(keys.w||keys.arrowup)dz--;if(keys.s||keys.arrowdown)dz++;let n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;let sp=P.dash>0?17:7.5;let mx=dx*Math.cos(camYaw)+dz*Math.sin(camYaw),mz=-dx*Math.sin(camYaw)+dz*Math.cos(camYaw);P.x=Math.max(-46,Math.min(46,P.x+mx*sp*dt));P.z=Math.max(-16,Math.min(16,P.z+mz*sp*dt));if(dx||dz)P.face=Math.sign(-Math.sin(camYaw)*dz+Math.cos(camYaw)*dx)||P.face;P.dash=Math.max(0,P.dash-dt);P.inv=Math.max(0,P.inv-dt);heavy=Math.max(0,heavy-dt);ulti=Math.max(0,ulti-dt);P.vy-=22*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.vy=0;P.ground=true;}timer-=dt;if(timer<=0&&E.length<5&&!boss){if(kills>=18){spawn('croc');boss=true;}else{let r=Math.random();spawn(r<.43?'cup':r<.75?'monkey':'shark');}timer=Math.max(.8,2.1-wave*.08);}for(let e of [...E]){let dx=P.x-e.x,dz=P.z-e.z,d=Math.hypot(dx,dz),a=types[e.k];if(d<a[6]){if(d>a[7]){e.x+=Math.sign(dx)*a[4]*dt;e.z+=Math.sign(dz)*a[4]*.55*dt;}else if(e.cd<=0&&P.inv<=0&&P.y<.6){P.hp-=a[5];P.inv=.6;e.cd=1.05;toast('OUCH ! -'+a[5]);hud();if(P.hp<=0)end(false);}}e.cd-=dt;e.o.position.set(e.x,a[2]/2,e.z);e.o.lookAt(C.position.x,e.o.position.y,C.position.z);}for(let p of Q){p.life-=dt;p.o.position.y+=dt*1.4;if(p.life<=0)S.remove(p.o);}Q=Q.filter(p=>p.life>0);}if(stormTime>12&&Math.hypot(P.x,P.z)>stormRadius){P.hp=Math.max(0,P.hp-5*dt);if(Math.floor(stormTime*2)%2===0)toast('⚡ HORS DE LA ZONE !');if(P.hp<=0)end(false);}hero.position.set(P.x,1.3+P.y,P.z);hero.lookAt(C.position.x,hero.position.y,C.position.z);hero.scale.x=P.face;const back=new THREE.Vector3(Math.sin(camYaw)*9,3.2+camPitch*5,Math.cos(camYaw)*9);C.position.lerp(new THREE.Vector3(P.x+back.x, P.y+back.y, P.z+back.z),.18);C.lookAt(P.x,1.55+P.y,P.z);R.render(S,C);if(state==='play')$('statusText').textContent=paused?'PAUSE':build?'CONSTRUCTION 3D':'COMBAT 3D';}
// === FORTNITE-INSPIRED THIRD PERSON + BUILD/EDIT SYSTEM ===
let camYaw=0,camPitch=.16,mouseLocked=false,editTarget=null,editCells=[],editMode=false;
const GRID=2.56,BUILD_RANGE=18,buildPieces=[];
const matWood=new THREE.MeshStandardMaterial({color:0xb9824b,roughness:.85});
const matStone=new THREE.MeshStandardMaterial({color:0x89939d,roughness:.9});
const matMetal=new THREE.MeshStandardMaterial({color:0x738b9e,metalness:.7,roughness:.35});
const ghostMat=new THREE.MeshBasicMaterial({color:0x73e8ff,transparent:true,opacity:.34,wireframe:false});
const gridMat=new THREE.LineBasicMaterial({color:0x8df4ff,transparent:true,opacity:.85});
let activeMaterial='wood',pieceRotation=0,preview=null;
function snap(v){return Math.round(v/GRID)*GRID;}
function matFor(){return activeMaterial==='wood'?matWood:activeMaterial==='stone'?matStone:matMetal;}
function pieceMesh(type,x,y,z,rot=0,material=matFor()){
 const group=new THREE.Group();group.position.set(x,y,z);group.rotation.y=rot;
 const add=(geo,px,py,pz,rz=0)=>{const m=new THREE.Mesh(geo,material);m.position.set(px,py,pz);m.rotation.z=rz;group.add(m);};
 const t=GRID;
 if(type==='wall'){
   add(new THREE.BoxGeometry(t,3.5,.22),0,1.75,0);
   for(let i=-1;i<=1;i++)add(new THREE.BoxGeometry(.1,3.5,.27),i*t/3,1.75,0);
   for(let j=1;j<=2;j++)add(new THREE.BoxGeometry(t,.1,.27),0,j*3.5/3,0);
 }else if(type==='floor'){
   add(new THREE.BoxGeometry(t,.18,t),0,0,0);
   for(let i=-1;i<=1;i++)add(new THREE.BoxGeometry(.08,.22,t),i*t/3,.08,0);
   for(let i=-1;i<=1;i++)add(new THREE.BoxGeometry(t,.22,.08),0,.08,i*t/3);
 }else if(type==='stair'){
   for(let i=0;i<7;i++){let z=-t/2+(i+.5)*t/7,y=(i+.5)*2.15/7;add(new THREE.BoxGeometry(t,.18,t/7),0,y,z,-Math.atan2(2.15,t));}
   add(new THREE.BoxGeometry(t,.16,.16),0,2.15,t/2);
 }else if(type==='cone'){
   const geo=new THREE.ConeGeometry(t*.72,2.15,4,1);geo.rotateY(Math.PI/4);add(geo,0,1.075,0);
 }
 S.add(group);return group;
}
function createBuild(type,x,z,rot=pieceRotation){
 const y=type==='floor'?P.y+1.15:type==='wall'?P.y: P.y;
 const o=pieceMesh(type,x,y,z,rot);
 const p={type,x,y,z,rot,o,owner:'player',hp:activeMaterial==='wood'?150:activeMaterial==='stone'?300:500,full:true,edit:[]};
 buildPieces.push(p);B.push({x,z,o,piece:p});return p;
}
function nearestBuild(){
 let best=null,dist=BUILD_RANGE;
 for(const p of buildPieces){const d=Math.hypot(p.x-P.x,p.z-P.z);if(d<dist){dist=d;best=p;}}
 return best;
}
function clearEdit(){editMode=false;editTarget=null;editCells=[];toast('ÉDITION ANNULÉE');}
function showEditGrid(p){
 clearEdit();editTarget=p;editMode=true;
 const n=p.type==='wall'?3:2, size=GRID/n;
 for(let a=0;a<n;a++)for(let b=0;b<n;b++){
  const geo=new THREE.BoxGeometry(size*.92,.035,size*.92);
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0x65d9ff,transparent:true,opacity:.23,side:THREE.DoubleSide}));
  if(p.type==='wall')m.position.set(p.x+(a-(n-1)/2)*size,p.y+.45+(b-(n-1)/2)*size,p.z);else m.position.set(p.x+(a-(n-1)/2)*size,p.y+.2,p.z+(b-(n-1)/2)*size);
  S.add(m);editCells.push({a,b,m});
 }
 toast('ÉDITION : clique les cases, E pour confirmer');
}
function applyEdit(){
 if(!editTarget)return;
 const p=editTarget;
 if(p.type==='wall'&&editCells.length){
   const chosen=editCells.filter(c=>c.selected);
   if(chosen.length){p.edit=chosen.map(c=>[c.a,c.b]);S.remove(p.o);p.o=pieceMesh('wall',p.x,p.y,p.z,p.rot,matFor());}
 }
 editCells.forEach(c=>S.remove(c.m));editCells=[];editMode=false;editTarget=null;toast('ÉDITION CONFIRMÉE');
}
function enterBuild(){build=true;editMode=false;$('buildToggle').classList.add('selected');toast('MODE BUILD — 1 MUR · 2 SOL · 3 ESCALIER · 4 CÔNE');}
function leaveBuild(){build=false;editMode=false;editTarget=null;$('buildToggle').classList.remove('selected');}
function placeFortnitePiece(){
 const d=5.12,fx=-Math.sin(camYaw),fz=-Math.cos(camYaw);
 const x=snap(P.x+fx*d),z=snap(P.z+fz*d);
 if(Math.hypot(x-P.x,z-P.z)>BUILD_RANGE)return;
 const exists=buildPieces.some(p=>Math.hypot(p.x-x,p.z-z)<1.15);
 if(exists){toast('CASE OCCUPÉE');return;}
 createBuild(kind==='ramp'?'stair':kind,x,z,pieceRotation);
}
function tryEditCell(){
 if(!editMode||!editTarget)return;
 const p=editTarget,n=p.type==='wall'?3:2,size=GRID/n;
 ray.setFromCamera(ptr,C);
 const plane=p.type==='wall'?new THREE.Plane(new THREE.Vector3(0,0,1),-p.z):new THREE.Plane(new THREE.Vector3(0,1,0),-(p.y+.2));
 const hitPoint=new THREE.Vector3();if(!ray.ray.intersectPlane(plane,hitPoint))return;
 const a=Math.floor((hitPoint.x-(p.x-GRID/2))/size),b=p.type==='wall'?Math.floor((hitPoint.y-(p.y+.45-GRID/2))/size):Math.floor((hitPoint.z-(p.z-GRID/2))/size);
 const c=editCells.find(v=>v.a===a&&v.b===b);
 if(c){c.selected=!c.selected;c.m.material.color.set(c.selected?0xffd34e:0x65d9ff);c.m.material.opacity=c.selected?.72:.23;}
}
R.domElement.addEventListener('click',()=>{if(state==='play'&&!mouseLocked){R.domElement.requestPointerLock?.();}});
document.addEventListener('pointerlockchange',()=>{mouseLocked=document.pointerLockElement===R.domElement;});
document.addEventListener('mousemove',e=>{if(!mouseLocked||state!=='play')return;camYaw-=e.movementX*.0025;camPitch=Math.max(-.12,Math.min(.62,camPitch+e.movementY*.0018));});
R.domElement.addEventListener('pointerdown',e=>{
 if(state!=='play')return;
 if(e.button===0&&editMode){e.preventDefault();e.stopImmediatePropagation();tryEditCell();return;}
 if(e.button===0&&build){e.preventDefault();e.stopImmediatePropagation();placeFortnitePiece();return;}
 if(e.button===2&&build){e.preventDefault();e.stopImmediatePropagation();const p=nearestBuild();if(p){S.remove(p.o);buildPieces.splice(buildPieces.indexOf(p),1);B=B.filter(v=>v.piece!==p);toast('PIÈCE DÉTRUITE');}return;}
 if(e.button===2&&!build){const p=nearestBuild();if(p&&p.owner==='player'){e.preventDefault();e.stopImmediatePropagation();showEditGrid(p);}}
},true);
document.addEventListener('keydown',e=>{
 if(state!=='play')return;
 const k=e.key.toLowerCase();
 if(editMode){if(k==='e'||k==='enter'){e.preventDefault();applyEdit();}if(k==='escape')clearEdit();if(k==='r'){e.preventDefault();const p=editTarget;if(p){p.edit=[];S.remove(p.o);p.o=pieceMesh(p.type,p.x,p.y,p.z,p.rot,matFor());clearEdit();toast('RESET ÉDITION');}}return;}
 if(k==='b'){e.preventDefault();build?leaveBuild():enterBuild();}
 if(build&&['1','2','3','4'].includes(k)){e.preventDefault();kind=({'1':'wall','2':'floor','3':'ramp','4':'cone'})[k];sync();toast('PIÈCE : '+kind.toUpperCase());}
 if(build&&k==='q'){pieceRotation=(pieceRotation+Math.PI/2)%(Math.PI*2);toast('ROTATION '+Math.round(pieceRotation*180/Math.PI)+'°');}
 if(build&&k==='m'){activeMaterial=activeMaterial==='wood'?'stone':activeMaterial==='stone'?'metal':'wood';toast('MATÉRIAU : '+activeMaterial.toUpperCase());}
 if(k==='g'&&mouseLocked)document.exitPointerLock?.();
});

function resize(){let w=wrap.clientWidth;C.aspect=1.92;C.updateProjectionMatrix();R.setSize(w,w/1.92,false);}window.addEventListener('resize',resize);resize();hud();updateBattleHud();requestAnimationFrame(frame);})();