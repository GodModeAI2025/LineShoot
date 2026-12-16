import test from 'node:test'
import {controls} from './docs/input.js'
import {makePulse,aimPulse} from './docs/pulse.js'
import assert from 'node:assert/strict'
import {Vector3 as V} from './docs/three.module.min.js'
import {levels,barriers,move,trace,waypoint,visible,gate} from './docs/arena.js'

test('Projected model axis passes through the reticle during free aim, movement and recoil',()=>{
  const pulse=makePulse()
  for(const aspect of [16/9,4/3,21/9,9/19]) {
    for(const x of [-1,-.5,0,.2,.6,1]) for(const y of [-1,-.66,0,.5,1]) {
      for(const dt of [0,1/60]) {
        const tip=aimPulse(pulse,{x,y},aspect,1.25,-.74,dt ? 1 : 0,dt)
        const rear=pulse.rig.position.clone().project(pulse.camera)
        const dx=tip.x-rear.x, dy=tip.y-rear.y
        assert.ok(Math.abs(dx*(y-tip.y)-dy*(x-tip.x))<1e-8)
        assert.ok(dx*(x-tip.x)+dy*(y-tip.y)>0)
        assert.ok(Math.abs(tip.x)<=1 && Math.abs(tip.y)<=1)
      }
    }
  }
})

test('Nearest face receives the shot, cover absorbs it, and shots never go backwards',()=>{
  const front=new V(0,0,-1)
  const enemy=(x,z)=>({body:{position:new V(x,1,z)},size:2})
  const near=enemy(0,-6), far=enemy(0,-12), behind=enemy(0,4)
  const eye=new V(0,1,0)
  assert.equal(trace(eye,front,[far,near,behind],[]).target,near)
  assert.equal(trace(eye,front,[behind,enemy(1.1,-3)],[]).target,undefined)
  const blocked=trace(eye,front,[near],barriers({walls:[[0,-3,3,2,4]]}))
  assert.equal(blocked.target,undefined)
  assert.equal(blocked.point.z,-2)
})

test('Dash slides along cover without crossing it',()=>{
  const p=new V(-6,1.72,10)
  const walls=barriers(levels[0],.5)
  move(p,new V(.5,0,-30),walls)
  assert.deepEqual(p.toArray(),[-5.5,1.72,-2.5])
  move(p,new V(30,0,30),walls)
  assert.deepEqual(p.toArray(),[10,1.72,19.5])
})

for(const level of levels) test(level.name+' has paths to every target, pickup and exit',()=>{
  const boxes=barriers(level,.56)
  for(const [x,z] of [...level.enemies,...level.cores,...level.health,[gate.x,gate.z]]) {
    let point=new V(0,1,15)
    const goal=new V(x,1,z)
    for(let i=0;i<15 && !point.equals(goal);i++) {
      const next=waypoint(point,goal,boxes)
      assert.ok(visible(point,next,boxes))
      point=next
    }
    assert.ok(point.equals(goal),JSON.stringify([x,z]))
    assert.ok(!boxes.some(box=>box.containsPoint(goal)))
  }
})

test('A short click during cooldown is buffered exactly once, and Space supports continuous fire',()=>{
  const canvas=new EventTarget()
  const window=new EventTarget(), document=new EventTarget()
  document.getElementById=()=>({value:'free'})
  const globals={window,document,matchMedia:()=>({matches:false}),innerWidth:1000,innerHeight:500}
  Object.assign(globalThis,globals)
  try {
    const input=controls(canvas,{},()=>{})
    input.start()
    function send(name,data) {
      window.dispatchEvent(Object.assign(new Event(name),data))
    }
    const pointer={button:0,clientX:750,clientY:125,pointerType:'mouse'}
    send('pointerdown',pointer)
    send('pointerup',pointer)
    assert.equal(input.fire(false),false)
    assert.deepEqual(input.cursor.toArray(),[.5,.5])
    assert.equal(input.fire(true),true)
    assert.equal(input.fire(true),false)
    send('keydown',{code:'Space'})
    assert.equal(input.fire(true),true)
    assert.equal(input.fire(true),true)
    input.stop()
    assert.equal(input.fire(true),false)
  } finally {
    for(const k of Object.keys(globals)) delete globalThis[k]
  }
})
