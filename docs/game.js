import {makeCoast} from './coast.js?v=3'
import {aimPulse} from './pulse.js'
import * as T from './three.module.min.js'
import {levels,gate,barriers,move,visible,waypoint,distance,trace,dashTime} from './arena.js?v=2'
import {controls} from './input.js?v=2'
import {setupLobby} from './peer.js'
import {Duel,rivalSize} from './duel.js'
const $ = id=>document.getElementById(id)
const menu = document.querySelector('main')
const button = $('start')
const canvas = $('world')
const coast = await makeCoast(canvas).catch(error=>{
  $('subtitle').textContent='Die 3D-Ansicht konnte nicht starten. Bitte prüfe WebGL und lade die Seite neu.'
  button.hidden=true
  throw error
})
const {scene,camera,render,textures,glow} = coast
const V = T.Vector3
function sprite(map, color, size, light=false) {
  const material = new T.SpriteMaterial({map,color,depthWrite:!light,alphaTest:light ? 0 : .18,
    blending:light ? T.AdditiveBlending : T.NormalBlending})
  const obj = new T.Sprite(material)
  obj.scale.setScalar(size)
  scene.add(obj)
  return obj
}
let audio, muted=false
function tone(from,to,length,volume=.05,type='sine') {
  if (!audio || muted) return
  const osc=audio.createOscillator(), gain=audio.createGain()
  const t=audio.currentTime
  osc.type=type
  osc.frequency.setValueAtTime(from,t)
  osc.frequency.exponentialRampToValueAtTime(to,t+length)
  gain.gain.setValueAtTime(volume,t)
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  osc.stop(t+length)
}
$('sound').onclick=()=>{
  muted=!muted
  $('sound').classList.toggle('muted',muted)
  $('sound').ariaLabel=muted ? 'Ton einschalten' : 'Ton ausschalten'
  tone(480,970,.2)
}
if (!document.fullscreenEnabled) $('full').hidden=true
$('full').onclick=()=>{
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen().catch(()=>{$('full').hidden=true})
}

const foes=[], shots=[], sparks=[], items=[]
const hpByType={skull:3,manta:2,inferno:56}
const clamp=T.MathUtils.clamp
const up=new V(0,1,0), velocity=new V(), dashDir=new V()
let duel
const input=controls(canvas,camera,()=>{
  if(state!=='play') return
  if(duel) duel.pause()
  else stop('paused')
})
const aimRay=new T.Raycaster()
const chapter=$('chapter')
let index, level, boxes, bounds, score, startScore, hp, unlocked=0, state='menu'
let time, walk, cooldown, dash, hurt, hit, kick, beat, messageTime, rewardTime
let animation, lastFrame, hasFired, exitOpen, cleared, clearDelay, goal
const ringGeometry=new T.TorusGeometry(1,.044,8,64)
const coreGeometry=new T.OctahedronGeometry(.52)
const crossGeometry=new T.BoxGeometry(.78,.22,.21)
const crossMaterial=new T.MeshBasicMaterial({color:0xffffff})
const shield=new T.Mesh(new T.IcosahedronGeometry(3.66,1),new T.MeshBasicMaterial({
  color:0x42fff1,wireframe:true,transparent:true,opacity:.76
}))
scene.add(shield)
const danger=new T.Mesh(new T.RingGeometry(3.28,3.54,64),new T.MeshBasicMaterial({
  color:0xff5d14,side:T.DoubleSide
}))
danger.rotation.x=-Math.PI/2
scene.add(danger)
let nextStrike
const ring=new T.Mesh(ringGeometry,new T.MeshBasicMaterial({color:0x42ffef}))
ring.position.copy(gate)
ring.scale.setScalar(1.63)
const door=sprite(glow,0x24ffee,5.5,true)
door.position.copy(gate)
scene.add(ring)
const radar=$('radar').getContext('2d')

function remove(list,item) {
  list.splice(list.indexOf(item),1)
  for(const node of [item.body,item.aura]) {
    if(!node) continue
    scene.remove(node)
    node.material.dispose()
  }
}
function message(text,seconds=1.35) {
  $('notice').textContent=text
  messageTime=seconds
}
function reward(text) {
  $('reward').textContent=text
  rewardTime=.76
}
function spawn(x,z,type='skull') {
  const boss=type==='inferno'
  const size=boss ? 6.7 : type==='manta' ? 2.85 : 2.45
  const body=sprite(textures[type],0xffffff,size)
  const color=boss ? 0xff8200 : type==='manta' ? 0x37efff : 0xff0055
  const aura=sprite(glow,color,size*1.6,true)
  const y=boss ? 4.1 : type==='manta' ? 1.67 : 1.94
  body.position.set(x,y,z)
  aura.position.copy(body.position)
  const phase=foes.length*2.39
  foes.push({type,body,aura,color,size,y,phase,hp:hpByType[type],blink:0,age:0,
    attack:2+foes.length*.41,charge:0,rush:0,step:0,nav:0,impulse:new V(),move:new V()})
}
function pickup(x,z,health) {
  const color=health ? 0xff2562 : 0x52fff2
  const body=new T.Mesh(coreGeometry,new T.MeshBasicMaterial({color,wireframe:!health}))
  body.position.set(x,1.15,z)
  if (health) {
    const cross=new T.Mesh(crossGeometry,crossMaterial)
    const vertical=cross.clone()
    vertical.rotation.z=Math.PI/2
    body.add(cross,vertical)
    body.material.visible=false
  }
  scene.add(body)
  const aura=sprite(glow,color,2.4,true)
  items.push({body,aura,health})
}
function loadLevel(n,points) {
  trail.visible=false
  for(const list of [foes,shots,sparks,items]) while(list.length) remove(list,list.at(-1))
  index=n
  level=levels[n]
  coast.setLevel(n,level)
  boxes=barriers(level)
  bounds=barriers(level,.54)
  camera.position.set(0,1.72,15)
  camera.rotation.set(0,0,0,'YXZ')
  velocity.setScalar(0)
  hp=100
  score=startScore=points
  time=walk=cooldown=dash=hurt=hit=kick=beat=messageTime=rewardTime=clearDelay=0
  hasFired=exitOpen=cleared=ring.visible=door.visible=shield.visible=danger.visible=false
  nextStrike=3.25
  camera.zoom=1
  $('level').textContent='Level 0'+(n+1)+' / 03'
  $('location').textContent=level.name
  canvas.setAttribute('aria-label',level.name)
  $('boss').hidden=!duel
  if(duel) {
    camera.position.copy(duel.pos[duel.me])
    camera.rotation.y=duel.me ? Math.PI : 0
    spawn(0,0)
    const rival=foes[0]
    rival.body.position.copy(duel.pos[duel.other])
    rival.aura.position.copy(rival.body.position)
    rival.size=rivalSize
    rival.aura.material.color.set(duel.me ? 0x09ffee : 0xff2269)
    $('level').textContent='1 gegen 1 · WLAN'
    $('location').textContent='Ocean Drive'
    $('scorebox').firstElementChild.textContent='Du / Rivale'
    $('boss').firstElementChild.textContent='Rivale'
    return
  }
  for(const f of level.enemies) spawn(...f)
  for(const [x,z] of level.cores) pickup(x,z,false)
  for(const [x,z] of level.health) pickup(x,z,true)
  tone(110,440,.58,.08,'triangle')
}
function stop(outcome) {
  if (state!=='play') return
  state=outcome
  cancelAnimationFrame(animation)
  input.stop()
  if (state==='next') {
    unlocked=Math.max(unlocked,index+1)
    try {localStorage.setItem('hellwave.level',String(unlocked))} catch {}
  }
  menu.classList.add('overlay')
  menu.hidden=false
  $('hud').hidden=true
  $('heading').hidden=false
  $('chapters').hidden=true
  $('home').hidden=false
  $('settings').hidden=state!=='paused' || input.touch
  if(duel) {
    $('heading').textContent={paused:'Duell pausiert',won:'Duell gewonnen!',lost:'Duell verloren'}[state]
    $('subtitle').textContent='Du '+duel.score[duel.me]+' – '+duel.score[duel.other]+' Rivale'
    button.querySelector('span').textContent=state==='paused' ? 'Weiter' : 'Revanche'
    tone(180,state==='won' ? 940 : 65,.55,.08)
    return
  }
  $('heading').textContent={paused:'Pause',next:'Level geschafft',won:'Küste gerettet!',lost:'Überrannt!'}[state]
  $('subtitle').textContent=level.name+'  ·  '+score+' Punkte'
  button.querySelector('span').textContent={paused:'Weiter',lost:'Level wiederholen',won:'Neues Spiel',next:'Weiter zu '+levels[index+1]?.name}[state]
  if (state==='won' || state==='next') tone(262,1048,1,.1,'triangle')
  if (state==='lost') tone(155,30,1,.1,'sawtooth')
}
function showMenu() {
  duel?.peer.close()
  duel=null
  $('duelButton').hidden=false
  $('duelButton').disabled=false
  $('home').textContent='Zum Hauptmenü'
  $('scorebox').firstElementChild.textContent='Punkte'
  $('boss').firstElementChild.textContent='Inferno'
  state='menu'
  menu.classList.remove('overlay')
  $('home').hidden=$('heading').hidden=$('settings').hidden=true
  $('chapters').hidden=unlocked===0
  chapter.replaceChildren()
  levels.forEach(({name},i)=>{
    const option=new Option('0'+(i+1)+'  '+name,i)
    option.disabled=i>unlocked
    chapter.add(option)
  })
  chapter.value=unlocked
  $('subtitle').textContent='Drei Level. Ein Weg durch die Hölle.'
  button.querySelector('span').textContent='Spiel starten'
  button.disabled=false
}
try {
  const saved=Number(localStorage.getItem('hellwave.level'))
  if(Number.isInteger(saved) && levels[saved]) unlocked=saved
} catch {}
showMenu()
$('home').onclick=showMenu
window.addEventListener('pagehide',()=>{
  if(!duel) return
  stop('paused')
  showMenu()
})
setupLobby(peer=>{
  duel=new Duel(peer,duelEvent)
  state='paired'
  $('duelButton').hidden=$('chapters').hidden=true
  $('home').hidden=false
  $('home').textContent='Duell verlassen'
  $('subtitle').textContent='Verbunden · Wer zuerst drei Runden gewinnt, siegt.'
  button.querySelector('span').textContent='Bereit'
},reason=>{
  if(state==='play') stop('paused')
  showMenu()
  $('subtitle').textContent=reason
})
button.onclick=()=>{
  if (state==='play') return
  if (window.AudioContext) {
    audio ??= new AudioContext()
    audio.resume()
  }
  if(duel) {
    duel.join()
    if(state!=='paused') loadLevel(0,0)
  } else {
    if (state==='menu') loadLevel(Number(chapter.value),0)
    if (state==='next') loadLevel(index+1,score)
    if (state==='lost') loadLevel(index,startScore)
    if (state==='won') loadLevel(0,0)
  }
  state='play'
  menu.hidden=true
  $('hud').hidden=false
  input.start()
  lastFrame=performance.now()
  frame(lastFrame)
}
window.addEventListener('keydown',e=>{
  if($('lobby').open) return
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.matches?.('input,select')) return
  if (e.code==='KeyM') $('sound').click()
  if (e.code==='KeyF') $('full').click()
  if (e.code==='Enter' && state!=='play' && e.target.tagName!=='BUTTON') button.click()
})

function burst(point,color,count) {
  for(let i=0;i<count;i++) {
    const body=sprite(glow,color,.19+Math.random()*.56,true)
    body.position.copy(point)
    const velocity=new V().randomDirection().multiplyScalar(2+Math.random()*7)
    sparks.push({body,velocity,life:.2+Math.random()*.45})
  }
}
function shoot({target:foe,point}) {
  hasFired=true
  kick=1
  cooldown=duel ? .22 : .123
  tone(760,58,.17,.12,'triangle')
  tone(151,34,.21,.14)
  burst(point,0x4effff,foe ? 6 : 3)
  if(!foe || duel) return
  if(foe.guarded) {
    reward('Schild aktiv')
    tone(680,850,.18,.04,'triangle')
    return
  }
  hit=.16
  foe.blink=.09
  foe.hp--
  foe.impulse.copy(aimRay.ray.direction).setY(0).multiplyScalar(foe.type==='inferno' ? 1 : 3.8)
  tone(1050,450,.08,.063,'triangle')
  if(foe.hp>0) return
  const points=foe.type==='inferno' ? 1000 : foe.type==='manta' ? 150 : 100
  score+=points
  reward('+'+points)
  burst(foe.body.position,foe.color,foe.type==='inferno' ? 50 : 25)
  tone(128,26,.42,.085,'sawtooth')
  remove(foes,foe)
}

const trail=new T.Mesh(new T.CylinderGeometry(.025,.025,1,6).rotateX(Math.PI/2),
  new T.MeshBasicMaterial({color:0xff497a,transparent:true,depthWrite:false}))
trail.visible=false
scene.add(trail)
function duelEvent(event,value) {
  if(event==='ready' && value===duel.other && state==='paired') {
    $('subtitle').textContent='Dein Rivale ist bereit.'
  }
  if(event==='pause') {
    if(state==='paired') $('subtitle').textContent='Verbunden · Dein Rivale pausiert.'
    stop('paused')
  }
  if(event==='end') stop(value===duel.me ? 'won' : 'lost')
  if(event==='round') {
    loadLevel(0,0)
    reward(value===duel.me ? 'Runde gewonnen' : 'Runde verloren')
    rewardTime=2.3
  }
  if(event==='shot') {
    const from=duel.pos[duel.other]
    trail.position.lerpVectors(from,value,.5)
    trail.scale.z=from.distanceTo(value)
    trail.lookAt(value)
    trail.material.opacity=1
    trail.visible=true
    burst(value,0xff3d6c,4)
    tone(370,93,.19,.05,'triangle')
  }
  if(event==='hit') {
    if(value===duel.me) {
      hurt=.36
      tone(152,41,.26,.085,'square')
    } else {
      hit=.15
      foes[0].blink=.09
      tone(1050,450,.08,.063,'triangle')
    }
  }
}
function updateDuel(dt,now) {
  const {me,other,score:wins,starts}=duel
  const rival=foes[0]
  rival.body.position.lerp(duel.pos[other],1-Math.exp(-dt*38))
  rival.body.material.rotation=Math.sin(time*2.6)*.05
  rival.blink-=dt
  rival.body.material.color.setScalar(rival.blink>0 ? 2.8 : 1)
  rival.aura.position.copy(rival.body.position)
  rival.aura.material.opacity=.3+.1*Math.sin(time*6)
  if(trail.visible) {
    trail.material.opacity-=dt*7
    trail.visible=trail.material.opacity>0
  }
  goal=rival.body.position
  hp=duel.hp[me]
  $('bossHp').style.width=duel.hp[other]+'%'
  $('score').textContent=wins[me]+' / '+wins[other]
  $('goal').textContent='Runde '+(1+wins[0]+wins[1])+' · 3 Siege zum Gewinn'
  if(starts===Infinity) message('Warte auf Rivalen')
  else if(now<starts) message(String(Math.min(3,Math.ceil((starts-now)/1000))))
  else if(now-starts<480) message('Los!',.28)
}

function damage(amount) {
  if(hurt>0 || dash>dashTime-.21 || cleared) return
  hurt=.58
  hp=Math.max(0,hp-amount)
  tone(192,45,.38,.085,'square')
}
function fireball(foe,offset) {
  const body=sprite(glow,0xff340d,1.55,true)
  const aura=sprite(glow,0xffecad,.84,true)
  body.position.copy(foe.body.position)
  aura.position.copy(body.position)
  const speed=foe.type==='inferno' ? 9 : 6.8
  const velocity=foe.aim.clone().sub(body.position).normalize().applyAxisAngle(up,offset).multiplyScalar(speed)
  shots.push({body,aura,velocity,life:5})
}
function attack(foe) {
  foe.step++
  if (foe.type==='manta') {
    foe.rush=.53
    foe.move.copy(foe.aim).sub(foe.body.position).setY(0).normalize().multiplyScalar(23)
    tone(950,70,.46,.075,'triangle')
    foe.attack=2.3
  } else {
    const boss=foe.type==='inferno'
    const enraged=boss && foe.hp<=hpByType.inferno/2
    const width=boss ? (enraged ? 3 : 2) : 0
    for(let i=-width;i<=width;i++) fireball(foe,i*.17)
    if(enraged && foe.step%3===0 && foes.length<4) spawn(foe.step%2 ? 8 : -8,-12,'manta')
    tone(320,82,.35,.056,'triangle')
    foe.attack=boss ? (enraged ? .57 : 1.16) : 2.25+Math.random()
  }
}
function enemies(dt) {
  for(const foe of foes) {
    const {body,aura,type,phase}=foe
    const pos=body.position
    const boss=type==='inferno', manta=type==='manta'
    const dist=distance(camera.position,pos)
    const sight=visible(pos,camera.position,boxes)
    const drift=Math.sin(time*1.35+phase)
    foe.age+=dt
    foe.attack-=dt
    foe.blink-=dt
    if(foe.guarded) {
      foe.move.setScalar(0)
      foe.charge=0
      foe.attack=.48
    } else if(foe.rush>0) {
      foe.rush-=dt
      if(dist<1.6) damage(16)
      if(Math.random()<.54) burst(pos,foe.color,1)
    } else if(foe.charge>0) {
      foe.charge=Math.max(0,foe.charge-dt)
      foe.move.multiplyScalar(Math.exp(-dt*11))
      if(foe.charge===0) attack(foe)
    } else {
      const near=dist<(boss ? 34 : manta ? 12 : 20)
      const active=near || foe.blink>0 || foe.engaged || index===2
      if (sight && active) {
        foe.engaged=true
        const direct=camera.position.clone().sub(pos).setY(0).normalize()
        const preferred=boss ? 10 : manta ? 7 : 6
        const speed=clamp(dist-preferred,-2,manta ? 4.2 : 2.15)
        foe.move.copy(direct).multiplyScalar(speed)
        const strafe=foe.age<1.6 && !index ? 0 : drift*(boss ? 3.2 : 1.85)
        foe.move.addScaledVector(new V(direct.z,0,-direct.x),strafe)
        if(foe.attack<=0 && near) {
          foe.charge=manta ? .82 : .61
          foe.aim=camera.position.clone()
          tone(manta ? 380 : 140,manta ? 1100 : 490,.54,.04,'triangle')
        }
      } else if((foe.engaged || index!==1) && !boss) {
        foe.nav-=dt
        if(foe.nav<=0) {
          foe.nav=.36
          foe.next=waypoint(pos.clone().setY(1),camera.position,bounds)
        }
        foe.move.copy(foe.next).sub(pos).setY(0).normalize().multiplyScalar(2.6)
      } else foe.move.setScalar(0)
      for(const other of foes) {
        if (other===foe) continue
        const diff=pos.clone().sub(other.body.position).setY(0)
        const gap=(foe.size+other.size)*.46-diff.length()
        if (gap>0) foe.move.addScaledVector(diff.normalize(),gap*2)
      }
    }
    move(pos,foe.move.clone().add(foe.impulse).multiplyScalar(dt),bounds)
    foe.impulse.multiplyScalar(Math.exp(-dt*8))
    const bob=Math.sin(phase+time*(manta ? 4.8 : 2.1))
    pos.y=foe.y+bob*(boss ? .53 : .22)+Math.max(0,foe.charge)*.33
    const scale=1+Math.min(1,foe.charge*3)*.1
    body.scale.setScalar(foe.size*scale*(1+.024*bob))
    body.material.rotation=-drift*(manta ? .26 : .065)+Math.max(0,foe.blink)*1.3
    body.material.color.setScalar(foe.blink>0 ? 2.9 : 1)
    aura.position.copy(pos)
    aura.material.opacity=foe.charge>0 ? .52+Math.sin(time*27)*.26 : .12
    if (foe.guardian) aura.material.opacity+=.31
    if(dist<(boss ? 2.5 : 1.15)) damage(14)
  }
  for(const shot of [...shots]) {
    const old=shot.body.position.clone()
    shot.body.position.addScaledVector(shot.velocity,dt)
    shot.aura.position.copy(shot.body.position)
    const touched=shot.body.position.distanceTo(camera.position)<.72
    const blocked=!visible(old,shot.body.position,boxes)
    if(touched && !blocked) damage(12)
    if(blocked) burst(old,0xff9632,5)
    if(touched || blocked || (shot.life-=dt)<0) remove(shots,shot)
  }
  if(index===2 && foes.some(f=>f.type==='inferno')) {
    if(!danger.visible && time>=nextStrike-1.42) {
      danger.position.copy(camera.position).setY(.035)
      danger.visible=true
      tone(162,825,1.42,.09,'triangle')
    }
    if(danger.visible) {
      danger.material.color.set(Math.sin(15*time)>0 ? 0xff442b : 0xffb123)
      if(time>=nextStrike) {
        if(distance(camera.position,danger.position)<3.54) damage(30)
        burst(danger.position,0xff6820,32)
        tone(155,24,.42,.12,'triangle')
        nextStrike=time+3.45
        danger.visible=false
      }
    }
  } else danger.visible=false
}

function objectives(dt) {
  if(cleared) {
    clearDelay-=dt
    if(clearDelay<=0) stop(index===2 ? 'won' : 'next')
    return
  }
  for(const item of [...items]) {
    const pos=item.body.position
    pos.y=1.22+.18*Math.sin(time*3+pos.x)
    item.body.rotation.y=time*2
    if(item.health) item.body.lookAt(camera.position)
    item.aura.position.copy(pos)
    item.aura.material.opacity=.55+Math.sin(time*5)*.11
    if(distance(pos,camera.position)>1.65 || (item.health && hp===100)) continue
    if(item.health) {
      reward('+'+Math.min(32,100-hp)+' Leben')
      hp=Math.min(100,hp+32)
    } else {
      reward('Kern +250')
      score+=250
    }
    tone(640,1260,.38,.09,'triangle')
    burst(pos,item.health ? 0xff3281 : 0x37ffff,15)
    remove(items,item)
  }
  const cores=items.filter(item=>!item.health)
  const boss=foes.find(f=>f.type==='inferno')
  const complete=index===0 ? !foes.length : index===1 ? !cores.length : !boss
  if(complete && !exitOpen) {
    exitOpen=true
    if(index!==2) {
      door.visible=ring.visible=true
      message('Portal geöffnet')
      tone(330,1320,.66,.1,'triangle')
    }
  }
  const nearest=objects=>objects.reduce((best,item)=>{
    const p=item.body.position
    return !best || distance(p,camera.position)<distance(best,camera.position) ? p : best
  },null)
  goal=exitOpen ? gate : index===1 ? nearest(cores) : boss?.body.position || nearest(foes)
  if(exitOpen) {
    $('goal').textContent=index===2 ? 'Inferno besiegt' : 'Zum Portal · '+Math.ceil(distance(gate,camera.position))+' m'
    door.material.opacity=.64+.18*Math.sin(time*6)
    ring.scale.setScalar(1.62+Math.sin(time*4)*.06)
    if(index===2 || distance(camera.position,gate)<1.9) {
      cleared=true
      clearDelay=.76
      burst(index===2 ? camera.position.clone().addScaledVector(camera.getWorldDirection(new V()),4) : gate,0x33ffee,42)
    }
  } else {
    $('goal').textContent=index===0 ? 'Gegner übrig · '+foes.length :
      index===1 ? 'Energiekerne · '+(3-cores.length)+' / 3' : level.objective
  }
  $('boss').hidden=!boss
  if(boss) {
    $('bossHp').style.width=boss.hp/hpByType.inferno*100+'%'
    if (boss.hp<=hpByType.inferno/2 && !boss.rage) {
      boss.rage=boss.guarded=shield.visible=true
      message('Schild aktiviert')
      for(const x of [-4,4]) {
        spawn(x,-1,'manta')
        const guardian=foes.at(-1)
        guardian.guardian=true
        guardian.hp=5
        guardian.attack=x<0 ? 1 : 2
      }
    }
    if(boss.guarded) {
      shield.position.copy(boss.body.position)
      shield.rotation.y=time*.94
      const guards=foes.filter(f=>f.guardian)
      $('goal').textContent='Besiege die Wächter · '+guards.length
      goal=nearest(guards)
      if(!guards.length) {
        boss.guarded=shield.visible=false
        burst(boss.body.position,0x42ffef,36)
        message('Inferno entfesselt')
      }
    }
  }
}

function drawRadar() {
  const c=radar
  c.clearRect(0,0,216,216)
  c.save()
  c.translate(108,108)
  c.beginPath()
  c.arc(0,0,103,0,Math.PI*2)
  c.fillStyle='#100c22bd'
  c.fill()
  c.strokeStyle='#fffded99'
  c.lineWidth=2
  c.stroke()
  c.clip()
  c.rotate(camera.rotation.y)
  c.beginPath()
  c.moveTo(0,-95)
  c.lineTo(0,95)
  c.moveTo(-95,0)
  c.lineTo(95,0)
  c.strokeStyle='#ffffff25'
  c.stroke()
  c.scale(5,5)
  c.translate(-camera.position.x,-camera.position.z)
  c.strokeStyle='#ffffff65'
  c.lineWidth=.25
  c.strokeRect(-10,-19.5,20,39)
  c.fillStyle='#9fa5b7a8'
  for(const [x,z,w,d] of level.walls) c.fillRect(x-w/2,z-d/2,w,d)
  function dot(pos,r,color) {
    c.beginPath()
    c.arc(pos.x,pos.z,r,0,Math.PI*2)
    c.fillStyle=color
    c.fill()
  }
  for(const {body,type,guardian} of foes) dot(body.position,type==='inferno' ? 1.65 : .94,guardian ? '#ffe857':'#ff4972')
  for(const {body,health} of items) dot(body.position,1.15,health ? '#fff' : '#49fff0')
  if(danger.visible) dot(danger.position,3.54,'#ff592488')
  if(exitOpen) dot(gate,1.6,'#49fff0')
  c.restore()
  c.fillStyle='#fff'
  c.beginPath()
  c.moveTo(108,94)
  c.lineTo(117,119)
  c.lineTo(108,115)
  c.lineTo(99,119)
  c.fill()
}

function hud(aim,dt) {
  $('hp').textContent=hp
  $('health').style.width=hp+'%'
  $('dash').style.width=(1-dash/dashTime)*100+'%'
  if(!duel) $('score').textContent=String(score).padStart(6,'0')
  const x=(input.cursor.x+1)*innerWidth/2, y=(1-input.cursor.y)*innerHeight/2
  const reticle=$('reticle')
  reticle.style.left=x+'px'
  reticle.style.top=y+'px'
  reticle.classList.toggle('ready',!!aim.target)
  $('mark').style.opacity=hit>0 ? 1 : 0
  $('hit').style.opacity=hurt*1.35
  $('flash').style.opacity=kick
  const stride=clamp(velocity.length()/7,0,1)
  const bob=Math.cos(2*walk)*.74*stride+Math.sin(2*time)*.23
  const lean=Math.sin(walk)*1.25*stride
  const muzzle=aimPulse(coast.pulse,input.cursor,camera.aspect,lean,bob,kick,dt)
  const beam=$('beam')
  beam.style.opacity=kick
  if(kick>0) {
    const ax=(muzzle.x+1)*innerWidth/2, ay=(1-muzzle.y)*innerHeight/2
    $('flash').style.left=beam.style.left=ax+'px'
    $('flash').style.top=beam.style.top=ay+'px'
    beam.style.width=Math.hypot(x-ax,y-ay)+'px'
    beam.style.transform='rotate('+Math.atan2(y-ay,x-ax)+'rad) scaleY('+(.3+kick)+')'
  }
  $('hint').textContent=hasFired || time>7 || input.touch || duel ? '' :
    input.free() ? 'Direkt klicken oder Leertaste drücken' : 'Linksklick oder Leertaste zum Feuern'
  if(danger.visible && distance(camera.position,danger.position)<3.54) {
    $('hint').textContent=input.touch ? 'Feuerkreis verlassen!' : 'Feuerkreis verlassen!   ⇧ Dash'
  }
  $('notice').style.opacity=clamp(messageTime*3,0,1)
  $('reward').style.opacity=clamp(rewardTime*3,0,1)
  $('reward').style.marginTop=Math.min(0,(rewardTime-.76)*50)+'px'
  const arrow=$('direction')
  arrow.hidden=true
  if(goal && !cleared) {
    const p=goal.clone().sub(camera.position).applyAxisAngle(up,-camera.rotation.y)
    const angle=Math.atan2(p.x,-p.z)
    const halfView=Math.atan(camera.aspect*Math.tan(camera.fov*Math.PI/360))
    arrow.hidden=Math.abs(angle)<halfView*.87 && !exitOpen && index!==1
    arrow.style.borderBottomColor=exitOpen || index===1 ? '#45fff0' : '#ff3673'
    arrow.style.transform='rotate('+angle+'rad) translateY(-17vh)'
  }
  drawRadar()
}

function frame(now) {
  if (state!=='play') return
  const elapsed=Math.max(0,(now-lastFrame)/1000)
  const dt=Math.min(elapsed,.05)
  lastFrame=now
  time+=dt
  cooldown-=duel ? elapsed : dt
  dash=Math.max(0,dash-dt)
  hurt=Math.max(0,hurt-dt)
  hit-=dt
  messageTime-=dt
  rewardTime-=dt
  kick=Math.max(0,kick-dt*8.15)
  const dir=input.update(dt)
  const active=!cleared && (!duel || now>=duel.starts)
  if(!active) dir.setScalar(0)
  if (input.boost() && dash<=0 && active) {
    dash=dashTime
    dashDir.copy(dir).normalize()
    if (!dashDir.lengthSq()) dashDir.set(0,0,-1).applyAxisAngle(up,camera.rotation.y)
    tone(670,80,.34,.06,'triangle')
  }
  const rushing=dash>dashTime-.17
  camera.zoom=T.MathUtils.damp(camera.zoom,rushing ? .87 : 1,16,dt)
  camera.updateProjectionMatrix()
  velocity.lerp(dir.multiplyScalar(7.7),1-Math.exp(-dt*21))
  if (active) move(camera.position,(rushing ? dashDir : velocity).clone().multiplyScalar(dt*(rushing ? 29 : 1)),bounds)
  walk+=dt*velocity.length()*1.38
  camera.position.y=1.72+Math.sin(2*walk)*.005*velocity.length()
  const lateral=velocity.dot(new V(1,0,0).applyAxisAngle(up,camera.rotation.y))
  camera.rotation.z=-lateral*.0036+Math.sin(time*76)*hurt*.022
  camera.updateMatrixWorld()
  if(duel) updateDuel(dt,now)
  aimRay.setFromCamera(input.cursor,camera)
  const aim=trace(camera.position,aimRay.ray.direction,foes,boxes)
  const firing=active && input.fire(cooldown<=0)
  if(firing) shoot(aim)
  if(duel) {
    if(active) duel.move(camera.position,firing ? aimRay.ray.direction : null)
  } else {
    if(!cleared) enemies(dt)
    if(hp<=0) return stop('lost')
    objectives(dt)
  }
  if(state!=='play') return
  for(const p of [...sparks]) {
    p.body.position.addScaledVector(p.velocity,dt)
    p.velocity.y-=dt*12
    p.body.material.opacity=p.life*2.7
    if((p.life-=dt)<=0) remove(sparks,p)
  }
  if(time>=beat*.25) {
    const root=[55,65.41,49,41.2][Math.floor(beat/8)%4]
    tone(root*([1,1,2,1.5][beat%4]),root,.23,.043,'triangle')
    if(beat%2===0) tone(120,35,.18,.06)
    beat++
  }
  hud(aim,dt)
  render()
  animation=requestAnimationFrame(frame)
}
