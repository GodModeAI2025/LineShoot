import {Vector2,Vector3,MathUtils} from './three.module.min.js'

export function controls(canvas,camera,pause) {
  const keys=new Set()
  const touch=matchMedia('(pointer:coarse)').matches
  const mode=document.getElementById('mode')
  const sense=document.getElementById('sense')
  const cursor=new Vector2(), axis=new Vector3(0,1,0)
  const direction=new Vector3()
  let on=false,held=false,queued=false,dash=false,stick,look,locked=false
  const free=()=>!touch && !document.pointerLockElement
  function rotate(dx,dy) {
    camera.rotation.y-=dx
    camera.rotation.x=MathUtils.clamp(camera.rotation.x-dy,-1.05,1.12)
  }
  function point(e) {
    cursor.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  }
  function press(e) {
    if (!on || e.button!==0 || e.pointerType==='touch' || e.target.closest?.('button')) return
    if (free()) point(e)
    if (!held) queued=true
    held=true
    e.preventDefault()
  }
  // Some browsers only deliver mouse events while the pointer is captured.
  for(const name of ['pointerdown','mousedown']) window.addEventListener(name,press,true)
  for(const name of ['pointerup','mouseup','pointercancel']) window.addEventListener(name,e=>{
    if (e.pointerType!=='touch' && e.button<=0) held=false
  },true)
  window.addEventListener('mousemove',e=>{
    if (!on || touch) return
    if(free()) point(e)
    else rotate(e.movementX*sense.value*.000022,e.movementY*sense.value*.000022)
  })
  document.addEventListener('pointerlockchange',()=>{
    if (document.pointerLockElement===canvas) {
      cursor.set(0,0)
      locked=true
    } else if (locked && on) pause()
  })
  window.addEventListener('blur',pause)
  document.addEventListener('visibilitychange',()=>{if (document.hidden) pause()})
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('keydown',e=>{
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || !on) return
    keys.add(e.code)
    if (e.code==='Escape' || e.code==='KeyP') pause()
    if (e.code==='ShiftLeft' || e.code==='ShiftRight') dash=true
    if (e.code==='Space' || e.code==='KeyE') {
      e.preventDefault()
      queued=true
    }
  })
  document.getElementById('boost').onclick=()=>{dash=true}
  document.getElementById('pause').onclick=pause
  canvas.addEventListener('touchstart',e=>{
    if(!on) return
    e.preventDefault()
    for(const t of e.changedTouches) {
      if(t.clientX<innerWidth/2) stick={start:t,direction:new Vector3()}
      else {look=t; queued=true}
    }
  },{passive:false})
  canvas.addEventListener('touchmove',e=>{
    for(const t of e.changedTouches) {
      if(t.identifier===stick?.start.identifier)
        stick.direction.set(t.clientX-stick.start.clientX,0,t.clientY-stick.start.clientY).divideScalar(42).clampLength(0,1)
      if(t.identifier===look?.identifier) {
        rotate((t.clientX-look.clientX)*.006,(t.clientY-look.clientY)*.005)
        look=t
      }
    }
  })
  function release(e) {
    for(const t of e.changedTouches) {
      if(t.identifier===stick?.start.identifier) stick=null
      if(t.identifier===look?.identifier) look=null
    }
  }
  canvas.addEventListener('touchend',release)
  canvas.addEventListener('touchcancel',release)

  return {
    cursor, touch, free,
    start() {
      on=true
      cursor.set(0,0)
      if (!touch && mode.value==='mouse') canvas.requestPointerLock?.()?.catch(()=>{})
    },
    stop() {
      on=held=queued=dash=locked=false
      keys.clear()
      stick=look=null
      if (document.pointerLockElement) document.exitPointerLock()
    },
    update(dt) {
      const turn=keys.has('KeyQ') ? .6 : 1.94
      rotate((keys.has('ArrowRight')-keys.has('ArrowLeft'))*dt*turn,
             (keys.has('ArrowDown')-keys.has('ArrowUp'))*dt*turn*.62)
      if(free()) {
        const edge=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.8)*dt*sense.value*.12
        rotate(edge(cursor.x),-edge(cursor.y)*.45)
      }
      if(stick) direction.copy(stick.direction)
      else direction.set(keys.has('KeyD')-keys.has('KeyA'),0,keys.has('KeyS')-keys.has('KeyW')).normalize()
      return direction.applyAxisAngle(axis,camera.rotation.y)
    },
    boost() {const key=dash; dash=false; return key},
    fire(ready) {
      if(!ready) return false
      const active=queued || held || look || keys.has('KeyE') || keys.has('Space')
      queued=false
      return active
    }
  }
}
