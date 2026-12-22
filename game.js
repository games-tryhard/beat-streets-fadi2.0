(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const images = {};
  const files = {fadi:'fadi.png',cup:'brainrot_cup.png',monkey:'brainrot_monkey.png',shark:'brainrot_shark.png',croc:'brainrot_croc.png'};
  let loaded = 0;
  Object.entries(files).forEach(([key,file]) => { const im = new Image(); im.src = `assets/${file}`; im.onload = () => loaded++; images[key] = im; });

  const floor = 390;
  let cameraY=0,afkTimer=0,lastPlayerX=220,lastPlayerY=390;
  const player = {x:220,y:floor,hp:100,maxHp:100,face:1,attack:0,dash:0,invuln:0,walk:0,jumpHeight:0,jumpVelocity:0,vy:0,grounded:true};
  let enemies=[],particles=[],pickups=[],keys={},state='menu',score=0,wave=1,kills=0,spawnTimer=0,last=0,paused=false,bossSpawned=false,bossBanner=0;
  // Construction system: unlimited walls and floor tiles on a 48px grid.
  const builds=[]; let buildMode=false, buildType='wall', mouse={x:480,y:360,inside:false};
  let combo=0,comboTimer=0,heavyCooldown=0,ultimateCooldown=0,screenFlash=0;
  let best=Number(localStorage.getItem('bs-fadi-best')||0);
  $('bestScore').textContent=String(best).padStart(6,'0');
  const types={cup:{img:'cup',w:43,h:67,hp:30,speed:1.0,damage:7,points:100,aggro:430,reach:48},monkey:{img:'monkey',w:54,h:90,hp:55,speed:1.15,damage:10,points:180,aggro:500,reach:62},shark:{img:'shark',w:60,h:90,hp:42,speed:2.0,damage:9,points:220,aggro:580,reach:78},croc:{img:'croc',w:112,h:145,hp:420,speed:.72,damage:18,points:1500,aggro:760,reach:112}};
  function updateHud(){ $('healthFill').style.width=Math.max(0,player.hp/player.maxHp*100)+'%'; $('scoreValue').textContent=String(score).padStart(6,'0'); $('waveValue').textContent=String(wave).padStart(2,'0'); }
  function start(){builds.length=0;pickups=[];bossBanner=0;buildMode=false;buildType='wall';$('buildToggle').classList.remove('selected');syncBuildButtons();combo=0;comboTimer=0;heavyCooldown=0;ultimateCooldown=0;screenFlash=0;player.x=220;player.y=floor;player.hp=100;player.face=1;player.attack=0;player.dash=0;player.invuln=0;player.jumpHeight=0;player.jumpVelocity=0;player.vy=0;player.grounded=true;cameraY=0;afkTimer=0;lastPlayerX=player.x;lastPlayerY=player.y;enemies=[];particles=[];score=0;wave=1;kills=0;spawnTimer=.7;bossSpawned=false;paused=false;state='play';$('gameOverlay').classList.add('hidden');$('statusText').textContent='COMBAT EN COURS';updateHud();}
  function end(win=false){state=win?'win':'over';$('statusText').textContent=win?'ZONE NETTOYÉE':'K.O.';if(score>best){best=score;localStorage.setItem('bs-fadi-best',best);$('bestScore').textContent=String(best).padStart(6,'0');}$('overlayTitle').textContent=win?'VILLE NETTOYÉE !':'FADI EST À TERRE';$('overlayText').textContent=`Score final : ${score.toLocaleString('fr-FR')} · Ennemis éliminés : ${kills}.`; $('overlayBtn').textContent='↻ REJOUER';$('gameOverlay').classList.remove('hidden');}
  function spawn(type,nearPlayer=false){const t=types[type];const fromRight=Math.random()>.5;const elite=type!=='croc'&&wave>=3&&Math.random()<Math.min(.28,.06+wave*.025);const scale=elite?1.28:1;enemies.push({type,x:nearPlayer?Math.max(35,Math.min(925,player.x+(fromRight?150:-150))):(fromRight?920:-30),y:nearPlayer?player.y:floor,w:t.w*scale,h:t.h*scale,hp:Math.round(t.hp*scale*(1+Math.min(wave-1,6)*.12)),maxHp:Math.round(t.hp*scale*(1+Math.min(wave-1,6)*.12)),speed:t.speed*(1+Math.min(wave-1,7)*.075)*(elite?1.12:1),damage:Math.round(t.damage*(elite?1.35:1)),attackCd:.5+Math.random(),hit:0,face:fromRight?-1:1,elite,phase:1,charge:0});}
  function spawnNext(){if(kills>=18&&!bossSpawned){spawn('croc');bossSpawned=true;return;}const r=Math.random();spawn(r<.43?'cup':r<.75?'monkey':'shark');}
  function hitEnemy(e,damage){e.hp-=damage;e.hit=.16;burst(e.x,e.y-e.h*.55,'#c7ff45',8);if(e.type==='croc'&&e.hp>0){const ratio=e.hp/e.maxHp;const next=ratio<=.32?3:ratio<=.68?2:1;if(next>e.phase){e.phase=next;e.charge=1.15;bossBanner=2.2;burst(e.x,e.y-e.h*.55,'#ff477e',32);$('toast').textContent=next===3?'CROCO JET : MODE FURIE !':'CROCO JET : PHASE '+next+' !';$('toast').classList.remove('show');void $('toast').offsetWidth;$('toast').classList.add('show');}}if(e.hp<=0){score+=types[e.type].points;kills++;if(score>best){best=score;$('bestScore').textContent=String(best).padStart(6,'0');}enemies=enemies.filter(x=>x!==e);if(e.type==='croc'){score+=500;end(true);}else if(Math.random()<.22){pickups.push({x:e.x,y:e.y-28,type:Math.random()<.72?'heart':'charge',life:9,spin:Math.random()*6.28});}updateHud();}}
  function burst(x,y,color,n){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*5,vy:(Math.random()-.7)*5,life:.35+Math.random()*.3,color});}
  function attack(){if(state!=='play'||paused||player.attack>0)return;player.attack=.25;combo=comboTimer>0?(combo%3)+1:1;comboTimer=.72;let didHit=false;const damage=[0,34,43,58][combo];for(const e of [...enemies]){const dx=e.x-player.x;if(Math.abs(dx)<105&&Math.abs(e.y-player.y)<58&&Math.sign(dx||1)===player.face){hitEnemy(e,e.type==='croc'?Math.round(damage*.65):damage);e.x+=player.face*(combo===3?34:12);didHit=true;}}if(didHit){score+=10*combo;burst(player.x+player.face*48,player.y-55,combo===3?'#ff477e':'#c7ff45',combo===3?18:9);updateHud();$('toast').textContent=['','COMBO x1','COMBO x2','FINISHER !'][combo];$('toast').classList.remove('show');void $('toast').offsetWidth;$('toast').classList.add('show');}}
  function heavyAttack(){if(state!=='play'||paused||heavyCooldown>0)return;heavyCooldown=.55;player.attack=.38;let hit=false;for(const e of [...enemies]){const dx=e.x-player.x;if(Math.abs(dx)<125&&Math.abs(e.y-player.y)<65&&Math.sign(dx||1)===player.face){hitEnemy(e,e.type==='croc'?34:66);e.x+=player.face*55;hit=true;}}const wall=builds.find(b=>b.type==='wall'&&Math.abs(b.x-(player.x+player.face*48))<58&&Math.abs(b.y-player.y)<65);if(wall){wall.hp-=2;burst(wall.x,wall.y-25,'#ffb347',14);if(wall.hp<=0)builds.splice(builds.indexOf(wall),1);hit=true;}if(hit){score+=25;updateHud();}burst(player.x+player.face*55,player.y-48,'#ffb347',14);}
  function ultimateAttack(){if(state!=='play'||paused||ultimateCooldown>0)return;ultimateCooldown=8;screenFlash=.22;burst(player.x,player.y-48,'#50d9ff',34);let hit=false;for(const e of [...enemies]){if(Math.abs(e.x-player.x)<245&&Math.abs(e.y-player.y)<100){hitEnemy(e,e.type==='croc'?48:95);e.x+=Math.sign(e.x-player.x||1)*95;hit=true;}}if(hit){score+=75;updateHud();} $('toast').textContent='ULTIME : ON EXPLOSE TOUT !';$('toast').classList.remove('show');void $('toast').offsetWidth;$('toast').classList.add('show');}
  function canvasPoint(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};}
  function snap(v){return Math.round(v/48)*48;}
  function placeBuild(){if(state!=='play'||paused||!buildMode||!mouse.inside)return;const x=snap(mouse.x),y=snap(mouse.y+cameraY);if(x<24||x>936||y>floor+30||y<floor-2200)return;const type=buildType;const exists=builds.some(b=>b.type===type&&Math.abs(b.x-x)<18&&Math.abs(b.y-y)<18);if(exists)return;builds.push({type,x,y,hp:type==='wall'?5:4,dir:1});$('toast').textContent=type==='wall'?'MUR RENFORCÉ':type==='floor'?'PLATEFORME POSÉE':'RAMPE DÉPLOYÉE';$('toast').classList.remove('show');void $('toast').offsetWidth;$('toast').classList.add('show');}
  function removeBuild(){if(state!=='play'||paused||!mouse.inside)return;const x=snap(mouse.x),y=snap(mouse.y+cameraY);let best=-1,dist=1e9;builds.forEach((b,i)=>{const d=Math.hypot(b.x-x,b.y-y);if(d<dist){dist=d;best=i;}});if(best>=0&&dist<55){builds.splice(best,1);burst(x,y,'#50d9ff',10);}}
  // Physical collision: player body is a rectangle, platforms are one-way surfaces.
  const PLAYER_HALF=18, PLAYER_HEIGHT=92;
  function wallOverlap(x,feet,b){
    return Math.abs(x-b.x)<25+PLAYER_HALF && feet>b.y-54 && feet-PLAYER_HEIGHT<b.y+8;
  }
  function blocked(x,feet,r=PLAYER_HALF){
    return builds.some(b=>b.type==='wall'&&Math.abs(x-b.x)<25+r&&feet>b.y-54&&feet-PLAYER_HEIGHT<b.y+8);
  }
  function platformSurface(b,x){
    if(b.type==='floor') return b.y-17;
    if(b.type==='wall') return b.y-54;
    if(b.type==='ramp'){
      const t=Math.max(0,Math.min(1,(x-(b.x-42))/74));
      return (b.y+8)+(b.y-38-(b.y+8))*t;
    }
    return null;
  }
  function platformAt(x,feet,oldFeet){
    let landing=null,landingY=Infinity;
    for(const b of builds){
      if(b.type==='wall'){
        if(Math.abs(x-b.x)>25+PLAYER_HALF)continue;
      } else if(b.type==='floor'){
        if(Math.abs(x-b.x)>34+PLAYER_HALF)continue;
      } else if(b.type==='ramp'){
        if(x<b.x-42-PLAYER_HALF||x>b.x+32+PLAYER_HALF)continue;
      } else continue;
      const surface=platformSurface(b,Math.max(b.x-42,Math.min(b.x+32,x)));
      if(player.vy>=0&&oldFeet<=surface+7&&feet>=surface-2&&surface<landingY){
        landing=b;landingY=surface;
      }
    }
    return landing?{build:landing,y:landingY}:null;
  }
  canvas.addEventListener('mousemove',e=>{const p=canvasPoint(e);mouse={...p,inside:true};});
  canvas.addEventListener('mouseleave',()=>mouse.inside=false);
  canvas.addEventListener('mousedown',e=>{if(e.button===0)placeBuild();if(e.button===2)removeBuild();});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  function jump(){if(state!=='play'||paused||player.jumpHeight>0)return;if(!player.grounded)return;player.grounded=false;player.vy=-560;burst(player.x,player.y-5,'#50d9ff',7);}
  function dash(){if(state!=='play'||paused||player.dash>0)return;player.dash=.36;player.invuln=.4;player.x=Math.max(55,Math.min(905,player.x+player.face*105));burst(player.x,player.y-30,'#50d9ff',7);}
  function keydown(e){if(['ArrowLeft','ArrowRight',' ','Shift'].includes(e.key))e.preventDefault();keys[e.key.toLowerCase()]=true;if(e.repeat)return;if(e.code==='Space')attack();if(e.key.toLowerCase()==='x')jump();if(e.key.toLowerCase()==='f')heavyAttack();if(e.key.toLowerCase()==='g')ultimateAttack();if(e.key==='Shift')dash();if(e.key.toLowerCase()==='b'&&state==='play'){buildMode=!buildMode;$('statusText').textContent=buildMode?'CONSTRUCTION':'COMBAT EN COURS';}if(e.key==='1'){buildType='wall';syncBuildButtons();}if(e.key==='2'){buildType='floor';syncBuildButtons();}if(e.key==='3'){buildType='ramp';syncBuildButtons();}if(e.key.toLowerCase()==='p'&&state==='play'){paused=!paused;$('statusText').textContent=paused?'PAUSE':buildMode?'CONSTRUCTION':'COMBAT EN COURS';}}
  function keyup(e){keys[e.key.toLowerCase()]=false;}
  function syncBuildButtons(){document.querySelectorAll('[data-build-type]').forEach(b=>b.classList.toggle('selected',b.dataset.buildType===buildType));}
  $('buildToggle').onclick=()=>{buildMode=!buildMode;$('statusText').textContent=buildMode?'CONSTRUCTION':'COMBAT EN COURS';$('buildToggle').classList.toggle('selected',buildMode);};
  document.querySelectorAll('[data-build-type]').forEach(b=>b.onclick=()=>{buildType=b.dataset.buildType;syncBuildButtons();});
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);
  $('playBtn').onclick=()=>{document.getElementById('game').scrollIntoView({behavior:'smooth'});start();};$('overlayBtn').onclick=start;$('howBtn').onclick=()=>document.getElementById('controls').scrollIntoView({behavior:'smooth'});
  function drawBackground(){const g=ctx.createLinearGradient(0,0,0,500);g.addColorStop(0,'#111d32');g.addColorStop(.68,'#25364c');g.addColorStop(.69,'#172337');g.addColorStop(1,'#0d1523');ctx.fillStyle=g;ctx.fillRect(0,0,960,500);
    // skyline
    for(let i=0;i<14;i++){const x=i*78-10,h=95+(i*47%125);ctx.fillStyle=i%2?'#18283d':'#1c2d43';ctx.fillRect(x,280-h,58,h+110);ctx.fillStyle='#c7ff4520';for(let yy=300-h;yy<375;yy+=18)for(let xx=x+9;xx<x+53;xx+=15)if((xx+yy+i)%3)ctx.fillRect(xx,yy,5,7);}
    ctx.fillStyle='#35465b';ctx.fillRect(0,390-cameraY,960,110);ctx.strokeStyle='#52647a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,438-cameraY);ctx.lineTo(960,438-cameraY);ctx.stroke();ctx.strokeStyle='#c7ff4540';ctx.setLineDash([35,30]);ctx.beginPath();ctx.moveTo(0,476-cameraY);ctx.lineTo(960,476-cameraY);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#c7ff4512';ctx.fillRect(0,386-cameraY,960,5);
  }
  function drawFighter(obj,key,isPlayer=false){const im=images[key];const x=obj.x,y=obj.y;ctx.save();ctx.translate(x,y-(isPlayer?(obj.jumpHeight||0):0));if(obj.face<0)ctx.scale(-1,1);ctx.fillStyle='#0008';ctx.beginPath();ctx.ellipse(0,isPlayer?(obj.jumpHeight||0)+3:3,obj.w*.45,isPlayer&&obj.jumpHeight>0?5:8,0,0,Math.PI*2);ctx.fill();if(im&&im.complete&&im.naturalWidth){ctx.globalAlpha=obj.hit>0?.65:1;const w=isPlayer?64:obj.w,h=isPlayer?112:obj.h;ctx.drawImage(im,-w/2,-h,w,h);}else{ctx.fillStyle=isPlayer?'#c7ff45':'#ff477e';ctx.fillRect(-obj.w/2,-obj.h,obj.w,obj.h);}ctx.restore();if(!isPlayer&&obj.hp<obj.maxHp){ctx.fillStyle='#101827';ctx.fillRect(x-obj.w/2,y-obj.h-12,obj.w,5);ctx.fillStyle=obj.type==='croc'?'#ff477e':'#c7ff45';ctx.fillRect(x-obj.w/2,y-obj.h-12,obj.w*Math.max(0,obj.hp/obj.maxHp),5);}}
  function frame(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;ctx.clearRect(0,0,960,500);drawBackground();if(state==='play'&&!paused){let dx=0;if(keys.a||keys.arrowleft)dx--;if(keys.d||keys.arrowright)dx++;if(dx){const nx=player.x+dx*245*dt;if(!blocked(nx,player.y,PLAYER_HALF))player.x=nx;player.face=Math.sign(dx);player.walk+=dt*12;}player.x=Math.max(24,Math.min(936,player.x));const oldFeet=player.y;player.vy+=1450*dt;player.y+=player.vy*dt;player.grounded=false;if(player.y>=floor){player.y=floor;player.vy=0;player.grounded=true;}const landed=platformAt(player.x,player.y,oldFeet);if(landed){player.y=landed.y;player.vy=0;player.grounded=true;}if(player.y<floor-2200){player.y=floor-2200;player.vy=Math.max(0,player.vy);}cameraY=Math.min(0,Math.max(-2100,player.y-300));player.attack=Math.max(0,player.attack-dt);player.dash=Math.max(0,player.dash-dt);player.invuln=Math.max(0,player.invuln-dt);comboTimer=Math.max(0,comboTimer-dt);heavyCooldown=Math.max(0,heavyCooldown-dt);ultimateCooldown=Math.max(0,ultimateCooldown-dt);screenFlash=Math.max(0,screenFlash-dt);
      if(Math.abs(player.x-lastPlayerX)>3||Math.abs(player.y-lastPlayerY)>3){afkTimer=0;lastPlayerX=player.x;lastPlayerY=player.y;}else{afkTimer+=dt;if(afkTimer>=10&&enemies.length<5){spawn(['cup','monkey','shark'][Math.floor(Math.random()*3)],true);afkTimer=0;}}spawnTimer-=dt;if(spawnTimer<=0&&enemies.length<5&&!bossSpawned){spawnNext();spawnTimer=Math.max(.75,2.1-wave*.08);}if(kills>0&&kills%8===0)wave=Math.min(9,1+Math.floor(kills/8));
      for(const e of [...enemies]){const diff=player.x-e.x;const vertical=Math.abs(player.y-e.y);const spec=types[e.type];const inRange=Math.abs(diff)<=spec.aggro&&vertical<175;e.face=Math.sign(diff)||e.face;const rage=e.type==='croc'?1+(e.phase-1)*.38:1;if(e.type==='croc'&&e.charge>0){e.charge-=dt;}if(inRange){if(e.type==='croc'&&e.phase>=2&&e.charge<=0&&Math.abs(diff)>spec.reach){e.x+=Math.sign(diff)*e.speed*115*rage*dt;if(Math.abs(diff)<spec.reach+38&&e.attackCd<=0){e.charge=.55;e.attackCd=e.phase===3?.85:1.25;burst(e.x,e.y-65,'#ff477e',16);}}else if(Math.abs(diff)>spec.reach){const nx=e.x+Math.sign(diff)*e.speed*65*rage*dt;if(!blocked(nx,e.y,e.w*.22)){e.x=nx;}else{const wall=builds.find(b=>b.type==='wall'&&Math.abs(b.x-e.x)<65&&Math.abs(b.y-e.y)<65);if(wall&&e.attackCd<=0){wall.hp-=1;e.attackCd=.8;burst(wall.x,wall.y-25,'#ff477e',5);if(wall.hp<=0)builds.splice(builds.indexOf(wall),1);}}}else if(e.attackCd<=0&&player.invuln<=0&&vertical<95){player.hp-=Math.round(e.damage*rage);player.invuln=.55;e.attackCd=e.type==='croc'&&e.phase===3?.72:1.05;burst(player.x,player.y-50,'#ff477e',9);$('toast').textContent='OUCH ! -'+Math.round(e.damage*rage);$('toast').classList.remove('show');void $('toast').offsetWidth;$('toast').classList.add('show');updateHud();if(player.hp<=0){player.hp=0;updateHud();end(false);}}}e.attackCd-=dt;e.hit=Math.max(0,e.hit-dt);}
      for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.12;p.life-=dt;}particles=particles.filter(p=>p.life>0);for(const p of pickups){p.life-=dt;p.spin+=dt*4;if(Math.hypot(player.x-p.x,player.y-p.y)<38){if(p.type==='heart'){player.hp=Math.min(player.maxHp,player.hp+24);$('toast').textContent='+24 PV';}else{ultimateCooldown=Math.max(0,ultimateCooldown-3);heavyCooldown=0;$('toast').textContent='CHARGE REÇUE !';}burst(p.x,p.y,p.type==='heart'?'#ff477e':'#50d9ff',14);p.life=0;updateHud();$('toast').classList.remove('show');void $('toast').offsetWidth;$('toast').classList.add('show');}}pickups=pickups.filter(p=>p.life>0);bossBanner=Math.max(0,bossBanner-dt);
    }
    ctx.save();ctx.translate(0,-cameraY);
    // Pickups: dropped by defeated Brainrots.
    for(const p of pickups){ctx.save();ctx.translate(p.x,p.y+Math.sin(p.spin)*5);ctx.fillStyle=p.type==='heart'?'#ff477e':'#50d9ff';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=18;ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#07101d';ctx.font='900 13px Orbitron';ctx.textAlign='center';ctx.fillText(p.type==='heart'?'+':'⚡',0,5);ctx.restore();}
    // Player-built structures: floor tiles first, then walls.
    for(const b of builds.filter(b=>b.type==='floor')){ctx.save();ctx.translate(b.x,b.y);ctx.shadowColor='#50d9ff';ctx.shadowBlur=13;ctx.fillStyle='#183e59';ctx.strokeStyle='#50d9ff';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-35,-5);ctx.lineTo(-20,-17);ctx.lineTo(35,-17);ctx.lineTo(20,-5);ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#50d9ff';ctx.globalAlpha=.55;ctx.fillRect(-20,-14,40,3);ctx.globalAlpha=1;ctx.fillStyle='#102638';ctx.beginPath();ctx.moveTo(-35,-5);ctx.lineTo(20,-5);ctx.lineTo(20,5);ctx.lineTo(-35,5);ctx.closePath();ctx.fill();ctx.strokeStyle='#2b9bc2';ctx.stroke();ctx.restore();}
    for(const b of builds.filter(b=>b.type==='ramp')){ctx.save();ctx.translate(b.x,b.y);ctx.shadowColor='#ffb347';ctx.shadowBlur=16;ctx.fillStyle='#9a572b';ctx.strokeStyle='#ffc477';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-42,8);ctx.lineTo(32,-38);ctx.lineTo(42,-30);ctx.lineTo(-32,16);ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#ffe0aa';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-27,8);ctx.lineTo(35,-31);ctx.moveTo(-12,12);ctx.lineTo(42,-17);ctx.stroke();ctx.fillStyle='#633b28';ctx.fillRect(-43,8,86,9);ctx.restore();}
    for(const b of builds.filter(b=>b.type==='wall')){ctx.save();ctx.translate(b.x,b.y);ctx.shadowColor='#c7ff45';ctx.shadowBlur=12;ctx.fillStyle='#344a25';ctx.strokeStyle='#c7ff45';ctx.lineWidth=2.5;ctx.fillRect(-25,-54,50,62);ctx.strokeRect(-25,-54,50,62);ctx.shadowBlur=0;ctx.fillStyle='#a6d83a';ctx.fillRect(-25,-54,50,7);ctx.strokeStyle='#789c2b';ctx.lineWidth=1.5;for(let yy=-39;yy<5;yy+=18){ctx.beginPath();ctx.moveTo(-25,yy);ctx.lineTo(25,yy);ctx.stroke();ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(0,yy+18);ctx.stroke();}ctx.fillStyle='#e5ff9d';ctx.fillRect(-19,-48,8,3);ctx.fillRect(10,-48,8,3);ctx.restore();}
    if(buildMode&&mouse.inside&&state==='play'){const x=snap(mouse.x),y=snap(mouse.y+cameraY);ctx.save();ctx.globalAlpha=.48;ctx.strokeStyle=buildType==='wall'?'#c7ff45':buildType==='ramp'?'#ffc477':'#50d9ff';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=3;if(buildType==='wall'){ctx.fillRect(x-25,y-54,50,62);ctx.strokeRect(x-25,y-54,50,62);}else if(buildType==='floor'){ctx.beginPath();ctx.moveTo(x-35,y-5);ctx.lineTo(x-20,y-17);ctx.lineTo(x+35,y-17);ctx.lineTo(x+20,y-5);ctx.closePath();ctx.fill();ctx.stroke();}else{ctx.beginPath();ctx.moveTo(x-42,y+8);ctx.lineTo(x+32,y-38);ctx.lineTo(x+42,y-30);ctx.lineTo(x-32,y+16);ctx.closePath();ctx.fill();ctx.stroke();}ctx.restore();}
    // draw enemies and hero in depth order
    const actors=[...enemies.map(e=>({o:e,k:types[e.type].img,p:e.y})),{o:{...player,w:52,h:100},k:'fadi',p:player.y}].sort((a,b)=>a.p-b.p);for(const a of actors)drawFighter(a.o,a.k,a.k==='fadi');
    if(player.attack>0){ctx.strokeStyle='#c7ff45';ctx.lineWidth=5;ctx.globalAlpha=player.attack/.28;ctx.beginPath();ctx.arc(player.x+player.face*35,player.y-57,42,-.8,.8);ctx.stroke();ctx.globalAlpha=1;}
    for(const p of particles){ctx.globalAlpha=Math.max(0,p.life*2);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,4,4);}ctx.globalAlpha=1;ctx.restore();
    if(paused&&state==='play'){ctx.fillStyle='#070c1699';ctx.fillRect(0,0,960,500);ctx.fillStyle='#c7ff45';ctx.font='900 38px Orbitron';ctx.textAlign='center';ctx.fillText('PAUSE',480,250);}
    if(enemies.some(e=>e.type==='croc')){const boss=enemies.find(e=>e.type==='croc');ctx.fillStyle='#090f1d';ctx.fillRect(300,12,360,12);ctx.fillStyle='#ff477e';ctx.fillRect(300,12,360*Math.max(0,boss.hp/boss.maxHp),12);ctx.strokeStyle='#ffd2df';ctx.strokeRect(300,12,360,12);ctx.fillStyle='#fff';ctx.font='900 10px Orbitron';ctx.textAlign='center';ctx.fillText('CROCO JET // PHASE '+boss.phase,480,9);}if(bossBanner>0){ctx.fillStyle=`rgba(255,71,126,${Math.min(.9,bossBanner/2)})`;ctx.font='900 26px Orbitron';ctx.textAlign='center';ctx.fillText('BOSS ENRAGÉ',480,82);}if(buildMode&&state==='play'){ctx.fillStyle='#50d9ff';ctx.font='900 14px Orbitron';ctx.textAlign='left';ctx.fillText('BUILD MODE  //  '+(buildType==='wall'?'WALL':'FLOOR')+'  //  ∞',22,28);}if(screenFlash>0){ctx.fillStyle=`rgba(80,217,255,${screenFlash*1.5})`;ctx.fillRect(0,0,960,500);}if(state==='play'){ctx.fillStyle='#eaf2ff';ctx.font='700 11px Orbitron';ctx.textAlign='right';ctx.fillText('ULTI [G] '+(ultimateCooldown>0?ultimateCooldown.toFixed(1)+'s':'READY'),936,28);ctx.fillStyle=ultimateCooldown>0?'#53627b':'#50d9ff';ctx.fillRect(812,38,124,4);ctx.fillRect(812,38,124*(1-ultimateCooldown/8),4);}
    if(state==='menu'){ctx.fillStyle='#fff';ctx.font='700 13px Orbitron';ctx.textAlign='center';ctx.fillText('APPUIE SUR « LANCER LE COMBAT » POUR COMMENCER',480,470);}requestAnimationFrame(frame);
  }
  updateHud();requestAnimationFrame(frame);
})();
