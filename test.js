import test from 'node:test'
import {controls} from './docs/input.js'
import {makePulse,aimPulse} from './docs/pulse.js'
import assert from 'node:assert/strict'
import {Vector3 as V} from './docs/three.module.min.js'
import {levels,barriers,move,trace,waypoint,visible,gate} from './docs/arena.js'
import {readCode} from './docs/peer.js'
import {Duel} from './docs/duel.js'

test('Pairing codes accept line wraps and reject mismatched sessions, media and relay candidates',()=>{
  const id='1234567890abcdef'
  const sdp='v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=candidate:1 1 udp 100 example.local 12345 typ host\r\n'
  const invite='HW1.A.'+id+'.'+btoa(sdp)
  const reply=invite.replace('.A.','.B.')
  assert.equal(readCode(invite.replace('.A.','.A.\n'),'A').description.sdp,sdp)
  assert.equal(readCode(reply,'B',id).description.type,'answer')
  assert.throws(()=>readCode(reply,'B','0000000000000000'))
  assert.throws(()=>readCode(invite,'B',id))
  for(const extra of ['m=audio 9 RTP/AVP 0','a=candidate:2 1 udp 100 example.local 12345 typ relay']) {
    assert.throws(()=>readCode('HW1.A.'+id+'.'+btoa(sdp+extra),'A'))
  }
  assert.throws(()=>readCode(invite+' '.repeat(24000),'A'))
})

test('The host orders hits, pauses, rounds and rematches for both players',()=>{
  const queue=[]
  const players=[0,1].map(i=>new Duel({
    host:i===0, send:msg=>queue.push(()=>players[1-i].receive(msg))
  },()=>{}))
  const [host,guest]=players
  function flush() {while(queue.length) queue.shift()()}
  function start() {
    host.join()
    guest.join()
    flush()
    for(const p of players) {
      assert.ok(Number.isFinite(p.starts) && p.starts>performance.now())
      p.starts=0
    }
  }
  start()
  const fire=()=>{
    host.lastShot[0]=-Infinity
    host.move(new V(0,1.72,13),new V(0,0,-1))
  }
  host.receive(['hit',0,0])
  host.receive(['pose',0,25,-10,[0,0,1]])
  host.receive(['pose',0,0,-11,[0,0,2]])
  assert.equal(host.pos[1].z,-13)
  assert.equal(host.hp[0],100)
  guest.move(new V(0,1.72,-12),new V(0,0,1))
  flush()
  assert.equal(host.pos[1].z,-12)
  assert.deepEqual(host.hp,[80,100])
  fire()
  guest.pause()
  flush()
  for(const p of players) {
    assert.deepEqual(p.hp,[80,80])
    assert.equal(p.starts,Infinity)
  }
  start()
  for(let round=1;round<=3;round++) {
    for(let i=0;i<(round===1 ? 4 : 5);i++) fire()
    if(round===1) guest.pause()
    flush()
    for(const p of players) {
      assert.deepEqual(p.score,[round,0])
      assert.equal(p.id,host.id)
    }
    if(round===1) start()
    if(round===2) for(const p of players) p.starts=0
  }
  guest.receive(['hit',0,1])
  assert.equal(guest.hp[1],0)
  assert.equal(guest.starts,Infinity)
  guest.join()
  assert.equal(guest.pos[1].z,-13)
  host.join()
  flush()
  for(const p of players) {
    assert.deepEqual(p.hp,[100,100])
    assert.deepEqual(p.score,[0,0])
  }
})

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
