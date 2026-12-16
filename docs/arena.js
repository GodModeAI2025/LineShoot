import {Ray,Vector3,Sphere,MathUtils} from './three.module.min.js'

export const waves = [5,8,11]
export const dashTime = 1.5

export function move(position, direction, distance) {
  position.addScaledVector(direction,distance)
  position.x=MathUtils.clamp(position.x,-10,10)
  position.z=MathUtils.clamp(position.z,-19.5,19.5)
}

// Use the face rather than the transparent corners of the sprite.
export function target(origin, direction, foes) {
  const ray = new Ray(origin,direction)
  const point = new Vector3()
  let closest, distance=Infinity
  for (const foe of foes) {
    const {position,scale}=foe.body
    if (ray.intersectSphere(new Sphere(position,scale.x*.39),point)) {
      const d = origin.distanceTo(point)
      if (d<distance) {
        closest=foe
        distance=d
      }
    }
  }
  return closest
}

export function spawnPoint(player,foes) {
  const positions=[[-8,-16],[0,-17],[8,-16],[8,0],[8,16],[0,17],[-8,16],[-8,0]]
  const available=positions.filter(([x,z])=>Math.hypot(x-player.x,z-player.z)>11)
  const free=available.filter(([x,z])=>foes.every(({body})=>Math.hypot(x-body.position.x,z-body.position.z)>4))
  const choices=free.length ? free : available
  return choices[Math.floor(Math.random()*choices.length)]
}
