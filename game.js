(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const $ = id => document.getElementById(id);
  const images = {};
  const files = {fadi:'fadi.png',cup:'brainrot_cup.png',monkey:'brainrot_monkey.png',shark:'brainrot_shark.png',croc:'brainrot_croc.png'};
  let loaded = 0;
  Object.entries(files).forEach(([key,file]) => { const im = new Image(); im.src = `assets/${file}`; im.onload = () => loaded++; images[key] = im; });

  const floor = 390;
  const player = {x:220,y:floor,hp:100,maxHp:100,face:1,attack:0,dash:0,invuln:0,walk:0};
  let enemies=[],particles=[],keys={},state='menu',score=0,wave=1,kills=0,spawnTimer=0,last=0,paused=false,bossSpawned=false;
  // Construction system: unlimited walls and floor tiles on a 48px grid.
  const builds=[]; let buildMode=false, buildType='wall', mouse={x:480,y:360,inside:false};
  let combo=0,comboTimer=0,heavyCooldown=0;
  let best=Number(localStorage.getItem('bs-fadi-best')||0);
  $('bestScore').textContent=String(best).padStart(6,'0');
  const types={cup:{img:'cup',w:43,h:67,hp:30,speed:1.0,damage:7,points:100},monkey:{img:'monkey',w:54,h:90,hp:55,speed:1.15,damage:10,points:180},shark:{img:'shark',w:60,h:90,hp:42,speed:2.0,damage:9,points:220},croc:{img:'croc',w:112,h:145,hp:420,speed:.72,damage:18,points:1500}};
  function updateHud(){ $('healthFill').style.width=Math.max(0,player.hp/player.maxHp*100)+'%'; $('scoreValue').textContent=String(score).padStart(6,'0'); $('waveValue').textContent=String(wave).padStart(2,'0'); }
  function start(){builds.length=0;buildMode=false;buildType='wall';$('buildToggle').classList.remove('selected');syncBuildButtons();combo=0;comboTimer=0;heavyCooldown=0;player.x=220;player.y=floor;player.hp=100;player.face=1;player.attack=0;player.dash=0;player.invuln=0;enemies=[];particles=[];score=0;wave=1;kills=0;spawnTimer=.7;bossSpawned=false;paused=false;state='play';$('gameOverlay').classList.add('hidden');$('statusText').textContent='COMBAT EN COURS';updateHud();}
  function end(win=false){state=win?'win':'over';$('statusText').textContent=win?'ZONE NETTOYÉE':'K.O.';if(score>best){best=score;localStorage.setItem('bs-fadi-best',best);$('bestScore').textContent=String(best).padStart(6,'0');}$('overlayTitle').textContent=win?'VILLE NETTOYÉE !':'FADI EST À TERRE';$('overlayText').textContent=`Score final : ${score.toLocaleString('fr-FR')} · Ennemis éliminés : ${kills}.`; $('overlayBtn').textContent='↻ REJOUER';$('gameOverlay').classList.remove('hidden');}
  function spawn(type){const t=types[type];const fromRight=Math.random()>.5;enemies.push({type,x:fromRight?920:-30,y:floor,w:t.w,h:t.h,hp:t.hp,maxHp:t.hp,speed:t.speed*(1+Math.min(wave-1,5)*.06),damage:t.damage,attackCd:.5+Math.random(),hit:0,face:fromRight?-1:1});}
  function spawnNext(){if(kills>=18&&!bossSpawned){spawn('croc');bossSpawned=true;return;}const r=Math.random();spawn(r<.43?'cup':r<.75?'monkey':'shark');}
  function hitEnemy(e,damage){e.hp-=damage;e.hit=.16;burst(e.x,e.y-e.h*.55,'#c7ff45',8);if(e.hp<=0){score+=types[e.type].points;kills++;if(score>best){best=score;$('bestScore').textContent=String(best).padStart(6,'0');}enemies=enemies.filter(x=>x!==e);if(e.type==='croc'){score+=500;end(true);}updateHud();}}
  function burst(x,y,color,n){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*5,vy:(Math.random()-.7)*5,life:.35+Math.random()*.3,color});}
  function attack(){if(state!=='play'||paused||player.attack>0)return;player.attack=.25;combo=comboTimer>0?(combo%3)+1:1;comboTimer=.72;let didHit=false;const damage=[0,34,43,58][combo];for(const e of [...enemies]){const dx=e.x-player.x;if(Math.abs(dx)<105&&Math.abs(e.y-player.y)<58&&Math.sign(dx||1)===player.face){hitEnemy(e,e.type==='croc'?Math.round(damage*.65):damage);e.x+=player.face*(combo===3?34:12);didHit=true;}}if(didHit){score+=10*combo;burst(player.x+player.face*48,player.y-55,combo===3?'#ff477e':'#c7ff45',combo===3?18:9);updateHud();$('toast').textContent=['','COMBO x1','COMBO x2','FINISHER !'][combo];$('toast').classList.remove('show');void $('toast').offsetWidth;$('toast').classList.add('show');}}
  function heavyAttack(){if(state!=='play'||paused||heavyCooldown>0)return;heavyCooldown=.55;player.attack=.38;let hit=false;for(const e of [...enemies]){const dx=e.x-player.x;if(Math.abs(dx)<125&&Math.abs(e.y-player.y)<65&&Math.sign(dx||1)===player.face){hitEnemy(e,e.type==='croc'?34:66);e.x+=player.face*55;hit=true;}}const wall=builds.find(b=>b.type==='wall'&&Math.abs(b.x-(player.x+player.face*48))<58&&Math.abs(b.y-player.y)<65);if(wall){wall.hp-=2;burst(wall.x,wall.y-25,'#ffb347',14);if(wall.hp<=0)builds.splice(builds.indexOf(wall),1);hit=true;}if(hit){score+=25;updateHud();}burst(player.x+player.face*55,player.y-48,'#ffb347',14);}
  function canvasPoint(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};}
  function snap(v){return Math.round(v/48)*48;}
  function placeBuild(){if(state!=='play'||paused||!buildMode||!mouse.inside)return;const x=snap(mouse.x),y=snap(mouse.y);if(x<48||x>912||y<300||y>420)return;const type=buildType;const exists=builds.some(b=>b.type===type&&Math.abs(b.x-x)<12&&Math.abs(b.y-y)<12);if(exists)return;builds.push({type,x,y,hp:3});$('toast').textContent=type==='wall'?'MUR CONSTRUIT':'SOL CONSTRUIT';$('toast').classList.remove('show');void $('toast').offsetWidth;$('toast').classList.add('show');}
  function removeBuild(){if(state!=='play'||paused||!mouse.inside)return;const x=snap(mouse.x),y=snap(mouse.y);let best=-1,dist=1e9;builds.forEach((b,i)=>{const d=Math.hypot(b.x-x,b.y-y);if(d<dist){dist=d;best=i;}});if(best>=0&&dist<55){builds.splice(best,1);burst(x,y,'#50d9ff',10);}}
  function blocked(x,y,r=18){return builds.some(b=>b.type==='wall'&&Math.abs(x-b.x)<25+r&&Math.abs(y-b.y)<39+r*.35);}
  canvas.addEventListener('mousemove',e=>{const p=canvasPoint(e);mouse={...p,inside:true};});
  canvas.addEventListener('mouseleave',()=>mouse.inside=false);
  canvas.addEventListener('mousedown',e=>{if(e.button===0)placeBuild();if(e.button===2)removeBuild();});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  function dash(){if(state!=='play'||paused||player.dash>0)return;player.dash=.36;player.invuln=.4;player.x=Math.max(55,Math.min(905,player.x+player.face*105));burst(player.x,player.y-30,'#50d9ff',7);}
  function keydown(e){if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Shift'].includes(e.key))e.preventDefault();keys[e.key.toLowerCase()]=true;if(e.repeat)return;if(e.code==='Space')attack();if(e.key.toLowerCase()==='f')heavyAttack();if(e.key==='Shift')dash();if(e.key.toLowerCase()==='b'&&state==='play'){buildMode=!buildMode;$('statusText').textContent=buildMode?'CONSTRUCTION':'COMBAT EN COURS';}if(e.key==='1'){buildType='wall';syncBuildButtons();}if(e.key==='2'){buildType='floor';syncBuildButtons();}if(e.key.toLowerCase()==='p'&&state==='play'){paused=!paused;$('statusText').textContent=paused?'PAUSE':buildMode?'CONSTRUCTION':'COMBAT EN COURS';}}
  function keyup(e){keys[e.key.toLowerCase()]=false;}
  function syncBuildButtons(){document.querySelectorAll('[data-build-type]').forEach(b=>b.classList.toggle('selected',b.dataset.buildType===buildType));}
  $('buildToggle').onclick=()=>{buildMode=!buildMode;$('statusText').textContent=buildMode?'CONSTRUCTION':'COMBAT EN COURS';$('buildToggle').classList.toggle('selected',buildMode);};
  document.querySelectorAll('[data-build-type]').forEach(b=>b.onclick=()=>{buildType=b.dataset.buildType;syncBuildButtons();});
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);
  $('playBtn').onclick=()=>{document.getElementById('game').scrollIntoView({behavior:'smooth'});start();};$('overlayBtn').onclick=start;$('howBtn').onclick=()=>document.getElementById('controls').scrollIntoView({behavior:'smooth'});
  function drawBackground(){const g=ctx.createLinearGradient(0,0,0,500);g.addColorStop(0,'#111d32');g.addColorStop(.68,'#25364c');g.addColorStop(.69,'#172337');g.addColorStop(1,'#0d1523');ctx.fillStyle=g;ctx.fillRect(0,0,960,500);
    // skyline
    for(let i=0;i<14;i++){const x=i*78-10,h=95+(i*47%125);ctx.fillStyle=i%2?'#18283d':'#1c2d43';ctx.fillRect(x,280-h,58,h+110);ctx.fillStyle='#c7ff4520';for(let yy=300-h;yy<375;yy+=18)for(let xx=x+9;xx<x+53;xx+=15)if((xx+yy+i)%3)ctx.fillRect(xx,yy,5,7);}
    ctx.fillStyle='#35465b';ctx.fillRect(0,390,960,110);ctx.strokeStyle='#52647a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,438);ctx.lineTo(960,438);ctx.stroke();ctx.strokeStyle='#c7ff4540';ctx.setLineDash([35,30]);ctx.beginPath();ctx.moveTo(0,476);ctx.lineTo(960,476);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#c7ff4512';ctx.fillRect(0,386,960,5);
  }
  function drawFighter(obj,key,isPlayer=false){const im=images[key];const x=obj.x,y=obj.y;ctx.save();ctx.translate(x,y);if(obj.face<0)ctx.scale(-1,1);ctx.fillStyle='#0008';ctx.beginPath();ctx.ellipse(0,3,obj.w*.45,8,0,0,Math.PI*2);ctx.fill();if(im&&im.complete&&im.naturalWidth){ctx.globalAlpha=obj.hit>0?.65:1;const w=isPlayer?64:obj.w,h=isPlayer?112:obj.h;ctx.drawImage(im,-w/2,-h,w,h);}else{ctx.fillStyle=isPlayer?'#c7ff45':'#ff477e';ctx.fillRect(-obj.w/2,-obj.h,obj.w,obj.h);}ctx.restore();if(!isPlayer&&obj.hp<obj.maxHp){ctx.fillStyle='#101827';ctx.fillRect(x-obj.w/2,y-obj.h-12,obj.w,5);ctx.fillStyle=obj.type==='croc'?'#ff477e':'#c7ff45';ctx.fillRect(x-obj.w/2,y-obj.h-12,obj.w*Math.max(0,obj.hp/obj.maxHp),5);}}
  function frame(t){const dt=Math.min(.033,(t-last)/1000||0);last=t;ctx.clearRect(0,0,960,500);drawBackground();if(state==='play'&&!paused){let dx=0,dy=0;if(keys.a||keys.arrowleft)dx--;if(keys.d||keys.arrowright)dx++;if(keys.w||keys.arrowup)dy--;if(keys.s||keys.arrowdown)dy++;if(dx||dy){const len=Math.hypot(dx,dy);dx/=len;dy/=len;const speed=builds.some(b=>b.type==='floor'&&Math.abs(player.x-b.x)<26&&Math.abs(player.y-b.y)<20)?250:220;
        const nx=player.x+dx*speed*dt,ny=player.y+dy*140*dt;
        if(!blocked(nx,player.y,18))player.x=nx;if(!blocked(player.x,ny,18))player.y=ny;
        player.face=dx?Math.sign(dx):player.face;player.walk+=dt*12;}player.x=Math.max(38,Math.min(922,player.x));player.y=Math.max(300,Math.min(420,player.y));player.attack=Math.max(0,player.attack-dt);player.dash=Math.max(0,player.dash-dt);player.invuln=Math.max(0,player.invuln-dt);comboTimer=Math.max(0,comboTimer-dt);heavyCooldown=Math.max(0,heavyCooldown-dt);
      spawnTimer-=dt;if(spawnTimer<=0&&enemies.length<5&&!bossSpawned){spawnNext();spawnTimer=Math.max(.75,2.1-wave*.08);}if(kills>0&&kills%8===0)wave=Math.min(9,1+Math.floor(kills/8));
      for(const e of [...enemies]){const diff=player.x-e.x;e.face=Math.sign(diff)||e.face;if(Math.abs(diff)>e.w*.55+28){const nx=e.x+Math.sign(diff)*e.speed*65*dt;if(!blocked(nx,e.y,e.w*.22)){e.x=nx;}else{const wall=builds.find(b=>b.type==='wall'&&Math.abs(b.x-e.x)<65&&Math.abs(b.y-e.y)<65);if(wall&&e.attackCd<=0){wall.hp-=1;e.attackCd=.8;burst(wall.x,wall.y-25,'#ff477e',5);if(wall.hp<=0)builds.splice(builds.indexOf(wall),1);}}}else if(e.attackCd<=0&&player.invuln<=0){player.hp-=e.damage;player.invuln=.55;e.attackCd=1.05;burst(player.x,player.y-50,'#ff477e',9);$('toast').textContent='OUCH ! -'+e.damage;$('toast').classList.remove('show');void $('toast').offsetWidth;$('toast').classList.add('show');updateHud();if(player.hp<=0){player.hp=0;updateHud();end(false);}}e.attackCd-=dt;e.hit=Math.max(0,e.hit-dt);}
      for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.12;p.life-=dt;}particles=particles.filter(p=>p.life>0);
    }
    // Player-built structures: floor tiles first, then walls.
    for(const b of builds.filter(b=>b.type==='floor')){ctx.save();ctx.translate(b.x,b.y);ctx.fillStyle='#50d9ff30';ctx.strokeStyle='#50d9ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-24,0);ctx.lineTo(0,-12);ctx.lineTo(24,0);ctx.lineTo(0,12);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
    for(const b of builds.filter(b=>b.type==='wall')){ctx.save();ctx.translate(b.x,b.y);ctx.fillStyle='#c7ff45';ctx.globalAlpha=.22;ctx.fillRect(-22,-48,44,58);ctx.globalAlpha=1;ctx.strokeStyle='#c7ff45';ctx.lineWidth=3;ctx.strokeRect(-22,-48,44,58);ctx.fillStyle='#dfffa0';ctx.fillRect(-17,-42,34,5);ctx.restore();}
    if(buildMode&&mouse.inside&&state==='play'){const x=snap(mouse.x),y=snap(mouse.y);ctx.save();ctx.globalAlpha=.65;ctx.strokeStyle=buildType==='wall'?'#c7ff45':'#50d9ff';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=2;if(buildType==='wall'){ctx.fillRect(x-22,y-48,44,58);ctx.strokeRect(x-22,y-48,44,58);}else{ctx.beginPath();ctx.moveTo(x-24,y);ctx.lineTo(x,y-12);ctx.lineTo(x+24,y);ctx.lineTo(x,y+12);ctx.closePath();ctx.fill();ctx.stroke();}ctx.restore();}
    // draw enemies and hero in depth order
    const actors=[...enemies.map(e=>({o:e,k:types[e.type].img,p:e.y})),{o:{...player,w:52,h:100},k:'fadi',p:player.y}].sort((a,b)=>a.p-b.p);for(const a of actors)drawFighter(a.o,a.k,a.k==='fadi');
    if(player.attack>0){ctx.strokeStyle='#c7ff45';ctx.lineWidth=5;ctx.globalAlpha=player.attack/.28;ctx.beginPath();ctx.arc(player.x+player.face*35,player.y-57,42,-.8,.8);ctx.stroke();ctx.globalAlpha=1;}
    for(const p of particles){ctx.globalAlpha=Math.max(0,p.life*2);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,4,4);}ctx.globalAlpha=1;
    if(paused&&state==='play'){ctx.fillStyle='#070c1699';ctx.fillRect(0,0,960,500);ctx.fillStyle='#c7ff45';ctx.font='900 38px Orbitron';ctx.textAlign='center';ctx.fillText('PAUSE',480,250);}
    if(buildMode&&state==='play'){ctx.fillStyle='#50d9ff';ctx.font='900 14px Orbitron';ctx.textAlign='left';ctx.fillText('BUILD MODE  //  '+(buildType==='wall'?'WALL':'FLOOR')+'  //  ∞',22,28);}
    if(state==='menu'){ctx.fillStyle='#fff';ctx.font='700 13px Orbitron';ctx.textAlign='center';ctx.fillText('APPUIE SUR « LANCER LE COMBAT » POUR COMMENCER',480,470);}requestAnimationFrame(frame);
  }
  updateHud();requestAnimationFrame(frame);
})();
