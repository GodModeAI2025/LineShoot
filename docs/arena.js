import {Box3, Ray, Vector3 as V, Sphere, MathUtils} from './three.module.min.js'

export const levels = [
  {
    name:'Ocean Drive', objective:'Räume die Straße.',
    walls:[[-6,-4,4,2,2.4],[6,-8,4,2,2.4]],
    enemies:[[0,2],[-4,5],[6,2],[-8,-10,'manta'],[3,-13],[-2,-16]],
    health:[[8,10]], cores:[]
  },
  {
    name:'Neon Docks', objective:'Sammle die drei Energiekerne.',
    walls:[[-4,9,7,2.7,3.8],[5.3,6,2.7,8,4.2],[-5,0,2.7,8,4],
      [2,-4,8,2.6,3.8],[-4,-10,7,2.7,4.3],[6.5,-13,2.7,6,4]],
    enemies:[[1,6,'manta'],[-8,4],[8,1,'manta'],[-2,-6],[2,-9,'manta'],[-7,-16],[7,-6],[0,-16]],
    health:[[-8,-6],[8,13]], cores:[[-8,5],[8,-6],[-4,-15]]
  },
  {
    name:'Solar Temple', objective:'Besiege Inferno.',
    walls:[[-6,7,2.6,2.6,5],[6,7,2.6,2.6,5],[-6,-7,2.6,2.6,5],[6,-7,2.6,2.6,5]],
    enemies:[[0,-5,'inferno'],[-8,0,'manta'],[8,0,'manta']],
    health:[[-8,-13],[8,12]], cores:[]
  }
]
export const gate = new V(0,1.65,-18)
export const dashTime = 1.35
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)

export function barriers(level,padding=0) {
  return level.walls.map(([x,z,w,d,h])=>new Box3(
    new V(x-w/2-padding,0,z-d/2-padding),new V(x+w/2+padding,h,z+d/2+padding)))
}

// Resolve axes separately so a diagonal dash can slide along a wall.
export function move(position,delta,boxes) {
  for (const axis of ['x','z']) {
    const limit=axis==='x' ? 10 : 19.5
    const old=position[axis]
    position[axis]=MathUtils.clamp(old+delta[axis],-limit,limit)
    for (const {min,max} of boxes) {
      const other=axis==='x' ? 'z' : 'x'
      if (position[other]<=min[other] || position[other]>=max[other]) continue
      if (old<=min[axis] && position[axis]>min[axis]) position[axis]=min[axis]
      if (old>=max[axis] && position[axis]<max[axis]) position[axis]=max[axis]
    }
  }
}

export function visible(from,to,boxes) {
  const ray=new Ray(from,to.clone().sub(from).normalize())
  const limit=from.distanceToSquared(to)
  const point=new V()
  return !boxes.some(box=>ray.intersectBox(box,point) && from.distanceToSquared(point)<limit)
}

// Find the next visible corner when cover blocks a direct approach.
export function waypoint(from,goal,boxes) {
  const corners=boxes.flatMap(({min,max})=>[
    new V(min.x-.1,1,min.z-.1),new V(min.x-.1,1,max.z+.1),
    new V(max.x+.1,1,min.z-.1),new V(max.x+.1,1,max.z+.1)
  ])
  const todo=new Set(corners)
  const queue=[{point:from}]
  for (const {point,first} of queue) {
    if (visible(point,goal,boxes)) return first || goal
    for (const c of todo) if (visible(point,c,boxes)) {
      queue.push({point:c,first:first || c})
      todo.delete(c)
    }
  }
  return goal
}

export function trace(origin,direction,foes,boxes) {
  const ray=new Ray(origin,direction)
  const point=new V()
  let target,range=48
  for (const box of boxes) {
    if (ray.intersectBox(box,point)) range=Math.min(range,origin.distanceTo(point))
  }
  if (direction.y<0) range=Math.min(range,-origin.y/direction.y)
  for(const foe of foes) {
    const p=foe.body.position
    // A small angular allowance keeps trackpad aiming forgiving at a distance.
    const radius=foe.size*.425+Math.min(.38,origin.distanceTo(p)*.021)
    if (!ray.intersectSphere(new Sphere(p,radius),point)) continue
    const d=origin.distanceTo(point)
    if (d>=range || !visible(origin,p,boxes)) continue
    target=foe
    range=d
  }
  return {target,point:ray.at(range,new V())}
}
