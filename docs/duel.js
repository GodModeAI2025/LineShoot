import {Vector3} from './three.module.min.js'
import {levels,barriers,trace} from './arena.js?v=2'

export const rivalSize=2.45
const cover=barriers(levels[0])
const vec=()=>new Vector3()
const validDirection=a=>Array.isArray(a) && a.length===3 && a.every(Number.isFinite) && Math.abs(Math.hypot(...a)-1)<.001

// The inviting browser resolves all hits. Ordered messages and a round ID
// prevent late movement or shots from carrying into the next round.
export class Duel {
  constructor(peer,notify) {
    this.peer=peer
    this.notify=notify
    this.me=peer.host ? 0 : 1
    this.other=1-this.me
    this.id=0
    this.score=[0,0]
    this.ready=[false,false]
    this.pos=[vec(),vec()]
    this.starts=Infinity
    this.reset()
    peer.ondata=msg=>this.receive(msg)
  }
  reset() {
    this.pos[0].set(0,1.72,13)
    this.pos[1].set(0,1.72,-13)
    this.hp=[100,100]
    this.lastShot=[-Infinity,-Infinity]
    this.nextSend=0
  }
  send(event,...args) {
    this.peer.send([event,this.id,...args])
  }
  join() {
    this.send('ready')
    this.markReady(this.me)
  }
  markReady(side) {
    if(this.ready[side]) return
    if(this.score.includes(3)) {
      this.score=[0,0]
      this.reset()
    }
    this.ready[side]=true
    if(this.ready.every(Boolean)) this.starts=performance.now()+3000
    this.notify('ready',side)
  }
  pause() {
    if(!this.ready.some(Boolean)) return
    this.send('pause')
    // Let the host order the pause after any hit already in transit.
    if(this.peer.host) this.wait()
  }
  wait() {
    this.id++
    this.ready=[false,false]
    this.starts=Infinity
    this.notify('pause')
  }
  receive([event,id,x,z,dir]) {
    if(event==='pause' && this.peer.host) {
      if(id===this.id || (id===this.id-1 && this.ready.every(Boolean))) this.pause()
      return
    }
    if(id!==this.id) return
    if(event==='ready') return this.markReady(this.other)
    if(event==='pause') return this.wait()
    if(!this.ready.every(Boolean)) return
    if(event==='hit' && this.me===1 && (x===0 || x===1)) return this.hit(x)
    if(event!=='pose' || !Number.isFinite(x) || !Number.isFinite(z) ||
      Math.abs(x)>10 || Math.abs(z)>19.5 || (dir!=null && !validDirection(dir))) return
    const pos=this.pos[this.other]
    const next=new Vector3(x,1.72,z)
    if(cover.some(box=>box.containsPoint(next))) return
    pos.copy(next)
    if(dir) this.fire(this.other,dir)
  }
  move(position,direction) {
    const now=performance.now()
    const pos=this.pos[this.me]
    pos.set(position.x,1.72,position.z)
    if(now<this.nextSend && !direction) return
    this.nextSend=now+33
    const dir=direction?.toArray()
    this.send('pose',pos.x,pos.z,dir)
    if(dir) this.fire(this.me,dir)
  }
  fire(side,dir) {
    const now=performance.now()
    if(now<this.starts || now-this.lastShot[side]<155) return
    this.lastShot[side]=now
    const enemy=1-side
    const target={body:{position:this.pos[enemy]},size:rivalSize}
    const result=trace(this.pos[side],vec().fromArray(dir),[target],cover)
    if(side===this.other) this.notify('shot',result.point)
    if(this.me===0 && result.target) {
      this.send('hit',enemy)
      this.hit(enemy)
    }
  }
  hit(side) {
    this.hp[side]-=20
    this.notify('hit',side)
    if(this.hp[side]>0) return
    this.id++
    const winner=1-side
    this.score[winner]++
    if(this.score[winner]===3) {
      this.ready=[false,false]
      this.starts=Infinity
      this.notify('end',winner)
    } else {
      this.reset()
      this.starts=performance.now()+3000
      this.notify('round',winner)
    }
  }
}
