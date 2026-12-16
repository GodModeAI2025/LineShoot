import {makeCoast} from './coast.js'
import * as T from './three.module.min.js'
import {waves, dashTime, move, target, spawnPoint} from './arena.js'
const $ = id=>document.getElementById(id)
const menu = document.querySelector('main')
const button = $('start')
const canvas = $('world')
const coast = await makeCoast(canvas).catch(error=>{
  $('subtitle').textContent='Die 3D-Ansicht konnte nicht starten. Bitte prüfe WebGL und lade die Seite neu.'
  button.hidden=true
  throw error
})
const {scene,camera,render,skull,glow} = coast
const V = T.Vector3
function sprite(map, color, size, light=false) {
  const material = new T.SpriteMaterial({map,color,depthWrite:!light,alphaTest:light ? 0 : .18,
    blending:light ? T.AdditiveBlending : T.NormalBlending})
  const obj = new T.Sprite(material)
  obj.scale.setScalar(size)
  scene.add(obj)
  return obj
}
const foes=[], shots=[], sparks=[]
const bossHp=24
function spawn(x,z,large=false) {
  const size=large ? 5.2 : 2.45
  const body=sprite(skull,0xffffff,size)
  const aura=sprite(glow,large ? 0xff6700 : 0xff0055,size*1.58,true)
  const y=large ? 3.35 : 1.94+Math.random()*.78
  body.position.set(x,y,z)
  aura.material.opacity=.26
  aura.position.copy(body.position)
  foes.push({body,aura,y,large,blink:0,hp:large ? bossHp : (wave===3 ? 4 : 3),fire:1.75+Math.random()*1.8,phase:Math.random()*6})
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

let state='menu', hp, score, wave, pending, spawnIn, intermission
let time, walk, cooldown, dash, hurt, hit, kick, lastFrame, messageTime, beat
let firing=false
const keys=new Set()
const touchMode=matchMedia('(pointer:coarse)').matches
let stick,look
const dashDir=new V()
const up=new V(0,1,0)
const clamp=T.MathUtils.clamp
function remove(list,item) {
  list.splice(list.indexOf(item),1)
  for(const node of [item.body,item.aura]) {
    if (!node) continue
    scene.remove(node)
    node.material.dispose()
  }
}
function clear(list) {
  while(list.length) remove(list,list.at(-1))
}
function message(text,seconds) {
  $('notice').textContent=text
  messageTime=seconds
}
function startWave() {
  wave++
  pending=waves[wave-1]
  $('wave').textContent='0'+wave
  if (wave===1) {
    spawn(-3.3,4)
    spawn(0,-1)
    spawn(6,1)
    pending-=3
  } else {
    message('Welle 0'+wave,1.1)
    for (let i=0;i<4;i++) {
      spawn(...spawnPoint(camera.position,foes),wave===3 && i===0)
      pending--
    }
  }
  spawnIn=2.1
  tone(110,440,.58,.08,'triangle')
}
function reset() {
  for (const list of [foes,shots,sparks]) clear(list)
  camera.position.set(0,1.72,12)
  camera.rotation.set(0,0,0,'YXZ')
  time=wave=score=walk=cooldown=dash=hurt=hit=kick=messageTime=intermission=beat=0
  hp=100
  startWave()
}
function stop(outcome) {
  if (state!=='play') return
  state=outcome
  cancelAnimationFrame(animation)
  keys.clear()
  stick=look=null
  firing=false
  if (document.pointerLockElement) document.exitPointerLock()
  menu.classList.add('overlay')
  menu.hidden=false
  $('hud').hidden=true
  $('heading').hidden=false
  $('heading').textContent={paused:'Pause',won:'Küste gerettet!',lost:'Überrannt!'}[state]
  $('subtitle').textContent='Welle '+wave+' von 3  ·  '+score+' Punkte'
  button.querySelector('span').textContent=state==='paused' ? 'Weiter' : 'Nochmal spielen'
  if (state==='won') tone(262,1048,1,.1,'triangle')
  if (state==='lost') tone(155,30,1,.1,'sawtooth')
}
button.disabled=false
button.querySelector('span').textContent='Spiel starten'
button.onclick=()=>{
  if (state==='play') return
  if (window.AudioContext) {
    audio ??= new AudioContext()
    audio.resume()
  }
  if (state!=='paused') reset()
  state='play'
  menu.hidden=true
  $('hud').hidden=false
  // Arrow keys also work in browsers that decline pointer lock.
  if (!touchMode) canvas.requestPointerLock?.()?.catch(()=>{})
  lastFrame=performance.now()
  frame(lastFrame)
}
document.addEventListener('pointerlockchange',()=>{
  if (!document.pointerLockElement) stop('paused')
})
window.addEventListener('blur',()=>stop('paused'))
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) stop('paused')
})

function inputDirection() {
  if (stick) return stick.direction.clone().applyAxisAngle(up,camera.rotation.y)
  const x=+keys.has('KeyD')-keys.has('KeyA')
  const z=+keys.has('KeyS')-keys.has('KeyW')
  return new V(x,0,z).normalize().applyAxisAngle(up,camera.rotation.y)
}
function aim(dx,dy) {
  camera.rotation.y-=dx
  camera.rotation.x=clamp(camera.rotation.x-dy,-1.05,1.12)
}
window.addEventListener('mousemove',e=>{
  if (state==='play' && (document.pointerLockElement || e.buttons)) aim(e.movementX*.0022,e.movementY*.0022)
})
canvas.addEventListener('mousedown',e=>{
  if (state==='play' && e.button===0) {
    firing=true
    if (!document.pointerLockElement) canvas.requestPointerLock?.()?.catch(()=>{})
    if (cooldown<=0) shoot()
  }
})
window.addEventListener('mouseup',()=>{firing=false})
window.addEventListener('keyup',e=>keys.delete(e.code))
function boost() {
  if (dash>0 || state!=='play') return
  dash=dashTime
  dashDir.copy(inputDirection())
  if (dashDir.lengthSq()===0) dashDir.set(0,0,-1).applyAxisAngle(up,camera.rotation.y)
  tone(670,80,.34,.06,'triangle')
}
$('boost').onclick=boost
$('pause').onclick=()=>stop('paused')
canvas.addEventListener('touchstart',e=>{
  e.preventDefault()
  for(const t of e.changedTouches) {
    if (t.clientX<innerWidth/2) stick={start:t,direction:new V()}
    else {
      look=t
      firing=true
      if (cooldown<=0) shoot()
    }
  }
},{passive:false})
canvas.addEventListener('touchmove',e=>{
  for(const t of e.changedTouches) {
    if(t.identifier===stick?.start.identifier) {
      stick.direction.set(t.clientX-stick.start.clientX,0,t.clientY-stick.start.clientY).divideScalar(42).clampLength(0,1)
    }
    if(t.identifier===look?.identifier) {
      aim((t.clientX-look.clientX)*.006,(t.clientY-look.clientY)*.005)
      look=t
    }
  }
})
function release(e) {
  for(const t of e.changedTouches) {
    if(t.identifier===stick?.start.identifier) stick=null
    if(t.identifier===look?.identifier) {look=null; firing=false}
  }
}
canvas.addEventListener('touchend',release)
canvas.addEventListener('touchcancel',release)
window.addEventListener('keydown',e=>{
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
  if (e.code==='KeyM') $('sound').click()
  if (e.code==='KeyF') $('full').click()
  if (state!=='play') {
    if (e.code==='Enter' && e.target.tagName!=='BUTTON') button.click()
    return
  }
  keys.add(e.code)
  if (e.code==='Escape' || e.code==='KeyP') stop('paused')
  if (e.code==='Space') boost()
  if (e.code==='KeyE' && cooldown<=0) shoot()
})

function burst(point, color, count) {
  for(let i=0;i<count;i++) {
    const body=sprite(glow,color,.15+Math.random()*.38,true)
    body.position.copy(point)
    const velocity=new V().randomDirection().multiplyScalar(2+Math.random()*6)
    sparks.push({body,velocity,life:.2+Math.random()*.35})
  }
}
function shoot() {
  kick=1
  cooldown=.14
  tone(730,65,.16,.09,'triangle')
  tone(155,36,.19,.1)
  const foe=target(camera.position,camera.getWorldDirection(new V()),foes)
  if (!foe) return
  hit=.11
  foe.blink=.095
  foe.hp--
  burst(foe.body.position,0x4effff,4)
  if (foe.hp<=0) {
    score+=foe.large ? 500 : 100
    burst(foe.body.position,0xff4630,foe.large ? 34 : 18)
    tone(128,26,.42,.09,'sawtooth')
    remove(foes,foe)
  }
}
function damage(amount) {
  if(hurt>0 || dash>dashTime-.2) return
  hurt=.55
  hp=Math.max(0,hp-amount)
  tone(192,45,.38,.12,'square')
}
function fireball(foe,offset) {
  const body=sprite(glow,0xff360d,1.52,true)
  const aura=sprite(glow,0xffedaf,.7,true)
  body.position.copy(foe.body.position)
  aura.position.copy(body.position)
  const velocity=camera.position.clone().sub(body.position).normalize()
    .applyAxisAngle(up,offset).multiplyScalar(5.5+wave)
  shots.push({body,aura,velocity,life:5})
}
function enemies(dt) {
  if (pending && (spawnIn-=dt)<=0) {
    spawn(...spawnPoint(camera.position,foes))
    pending--
    spawnIn=1.85-.15*wave
  }
  for(const foe of foes) {
    const {body,aura,large,phase}=foe
    const toPlayer=camera.position.clone().sub(body.position).setY(0)
    const distance=toPlayer.length()
    toPlayer.normalize()
    const drift=Math.sin(time*1.35+phase)
    const speed=clamp(distance-(large ? 8 : 4.7),-2,1.45+wave*.4)
    const velocity=toPlayer.clone().multiplyScalar(speed)
    velocity.addScaledVector(new V(toPlayer.z,0,-toPlayer.x),drift*1.65)
    for(const other of foes) {
      if (other===foe) continue
      const diff=body.position.clone().sub(other.body.position).setY(0)
      const gap=(body.scale.x+other.body.scale.x)*.5-diff.length()
      if (gap>0) velocity.addScaledVector(diff.normalize(),gap*2)
    }
    move(body.position,velocity,dt)
    body.position.y=foe.y+Math.sin(phase+time*2)*.38
    body.material.rotation=-drift*.09
    foe.blink-=dt
    body.material.color.set(large ? 0xffc247 : 0xffffff)
    if (foe.blink>0) body.material.color.multiplyScalar(2.4)
    foe.fire-=dt
    aura.position.copy(body.position)
    aura.material.opacity=foe.fire<.44 ? .72 : .17
    if (foe.fire<=0 && distance>1.3) {
      fireball(foe,0)
      if (large) for(const offset of [-.22,.22]) fireball(foe,offset)
      tone(260,84,.27,.03,'triangle')
      foe.fire=large ? 1.65 : 3.55-wave*.35+Math.random()
    }
    if (distance<1.38) damage(14)
  }
  for (const shot of [...shots]) {
    shot.body.position.addScaledVector(shot.velocity,dt)
    shot.aura.position.copy(shot.body.position)
    const touched=shot.body.position.distanceTo(camera.position)<.68
    if (touched) damage(12)
    if (touched || (shot.life-=dt)<0) remove(shots,shot)
  }
  if (foes.length || pending) return
  if (wave===waves.length) return stop('won')
  if (!intermission) {
    clear(shots)
    hp=Math.min(100,hp+25)
    intermission=2.15
    message('Welle geschafft',1.8)
    tone(440,880,.4)
  }
  intermission=Math.max(0,intermission-dt)
  if (!intermission) startWave()
}

function hud() {
  const boss=foes.find(foe=>foe.large)
  $('boss').hidden=!boss
  if (boss) $('bossHp').style.width=boss.hp/bossHp*100+'%'
  $('hp').textContent=hp
  $('health').style.width=hp+'%'
  $('dash').style.width=(1-dash/dashTime)*100+'%'
  $('score').textContent=String(score).padStart(6,'0')
  $('left').textContent=foes.length+pending
  $('mark').style.opacity=hit>0 ? 1 : 0
  $('hit').style.opacity=hurt*1.6
  $('flash').style.opacity=kick
  $('hand').style.transform='translate('+Math.sin(walk)*1.1+'vh,'+
    (Math.cos(2*walk)*.7+kick*3+Math.sin(2*time)*.34)+'vh)'
  $('notice').style.opacity=clamp(messageTime*3,0,1)
  let nearest=Infinity
  const arrow=$('direction')
  arrow.hidden=true
  for(const {body} of foes) {
    const p=body.position.clone().sub(camera.position).applyAxisAngle(up,-camera.rotation.y)
    const angle=Math.atan2(p.x,-p.z)
    const halfView=Math.atan(camera.aspect*Math.tan(camera.fov*Math.PI/360))
    if (Math.abs(angle)>halfView && p.lengthSq()<nearest) {
      nearest=p.lengthSq()
      arrow.hidden=false
      arrow.style.transform='rotate('+angle+'rad) translateY(-17vh)'
    }
  }
}

let animation
function frame(now) {
  if (state!=='play') return
  const dt=clamp((now-lastFrame)/1000,0,.05)
  lastFrame=now
  time+=dt
  cooldown-=dt
  dash=Math.max(0,dash-dt)
  hurt=Math.max(0,hurt-dt)
  hit-=dt
  messageTime-=dt
  kick=Math.max(0,kick-dt*10)
  const turn=keys.has('ShiftLeft') ? .65 : 2
  aim((keys.has('ArrowRight')-keys.has('ArrowLeft'))*dt*turn,
      (keys.has('ArrowDown')-keys.has('ArrowUp'))*dt*turn*.62)
  const running=dash>dashTime-.16
  const dir=running ? dashDir : inputDirection()
  move(camera.position,dir,dt*(running ? 31 : 7.3))
  walk+=dt*dir.length()*10
  camera.position.y=1.72+Math.sin(2*walk)*.042
  camera.rotation.z=Math.sin(walk)*.005+Math.sin(time*76)*hurt*.032
  if ((firing || keys.has('KeyE')) && cooldown<=0) shoot()
  enemies(dt)
  if (hp<=0) stop('lost')
  if (state!=='play') return
  for(const p of [...sparks]) {
    p.body.position.addScaledVector(p.velocity,dt)
    p.velocity.y-=dt*12
    p.body.material.opacity=p.life*2.7
    if ((p.life-=dt)<=0) remove(sparks,p)
  }
  if (time>=beat*.25) {
    const root=[55,65.41,49,41.2][Math.floor(beat/8)%4]
    tone(root*([1,1,2,1.5][beat%4]),root,.23,.043,'triangle')
    if (beat%2===0) tone(120,35,.18,.06)
    beat++
  }
  hud()
  render()
  animation=requestAnimationFrame(frame)
}
