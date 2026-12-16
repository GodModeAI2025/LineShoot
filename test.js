import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from './docs/three.module.min.js'
import {target, move, spawnPoint} from './docs/arena.js'

test('A shot hits the nearest face ahead and misses transparent corners',()=>{
  const front=new Vector3(0,0,-1)
  const enemy=(x,z)=>({body:{position:new Vector3(x,0,z),scale:{x:2}}})
  const near=enemy(0,-6), far=enemy(0,-12), behind=enemy(0,4)
  assert.equal(target(new Vector3(),front,[far,near,behind]),near)
  assert.equal(target(new Vector3(),front,[behind,enemy(.98,-3)]),undefined)
})

test('A dash stops at the curb and new enemies keep their distance',()=>{
  const p=new Vector3(0,1.72,0)
  move(p,new Vector3(1,0,-1).normalize(),80)
  assert.deepEqual(p.toArray(),[10,1.72,-19.5])
  for(let x=-10;x<=10;x+=2) for(let z=-19;z<20;z+=2) {
    const [a,b]=spawnPoint({x,z},[])
    assert.ok(Math.hypot(a-x,b-z)>11)
  }
})
