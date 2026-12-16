import * as T from './three.module.min.js'

// The foreground has its own lens so dashing and nearby walls don't clip it.
export function makePulse() {
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(53.13,1,.05,12)
  const rig=new T.Group()
  scene.add(rig)

  const ink=0x100b23, steel=0x33244b, teal=0x039899, gold=0xffa51b
  const materials=new Map()
  function part(geometry,color,x,y,z,lit=true) {
    const id=lit ? color : -color
    if(!materials.has(id)) materials.set(id,lit ?
      new T.MeshPhongMaterial({color,specular:0x544557,shininess:27,flatShading:true}) :
      new T.MeshBasicMaterial({color}))
    const mesh=new T.Mesh(geometry,materials.get(id))
    mesh.position.set(x,y,z)
    rig.add(mesh)
    return mesh
  }
  const box=new T.BoxGeometry()
  function panel(x,y,z,w,h,d,color,lit) {
    const mesh=part(box,color,x,y,z,lit)
    mesh.scale.set(w,h,d)
    return mesh
  }
  const cylinder=new T.CylinderGeometry(1,1,1,16).rotateX(Math.PI/2)
  function coil(z,r,d,color,lit,x=0,y=0) {
    part(cylinder,color,x,y,z,lit).scale.set(r,r,d)
  }
  // Bevelled, enamelled casing with inset light strips.
  function shell(z,w,h,d,color) {
    const face=new T.Shape()
    const cut=.043
    face.moveTo(-w+cut,h)
    for(const [x,y] of [[w-cut,h],[w,h-cut],[w,-h+cut],[w-cut,-h],[-w+cut,-h],[-w,-h+cut],[-w,h-cut]]) face.lineTo(x,y)
    const geo=new T.ExtrudeGeometry(face,{depth:d,bevelSegments:1,bevelThickness:.008,bevelSize:.008})
    part(geo,color,0,0,z-d/2)
  }
  const cyan=0x49ffff, white=0xe0ffff, pink=0xff2d82
  coil(-.77,.093,1.05,ink)
  for(const z of [-1.23,-.88,-.54]) {
    coil(z,.117,.127,ink)
    coil(z,.12,.073,teal)
    coil(z+.045,.121,.012,gold)
    coil(z-.05,.119,.01,pink,false)
  }
  for(const z of [-1.057,-.713]) {
    coil(z,.098,.208,0x04bfdc,false)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      panel(.097*Math.sin(a),.097*Math.cos(a),z,.024,.012,.22,i%2 ? white : ink,false).rotation.z=-a
    }
  }
  shell(-.28,.136,.11,.41,ink)
  shell(-.318,.141,.113,.28,teal)
  shell(-.235,.143,.115,.051,gold)
  shell(-.03,.156,.13,.275,ink)
  shell(-.03,.159,.133,.216,teal)
  panel(0,.141,-.09,.135,.021,.36,ink)
  for(let i=0;i<6;i++) panel(0,.154,-.231+i*.05,.112,.009,.025,steel)
  for(const sign of [-1,1]) {
    panel(sign*.161,0,-.026,.018,.105,.17,ink)
    for(let i=0;i<4;i++) panel(sign*.172,0,-.087+i*.039,.009,.066,.016,cyan,false).rotation.x=.32
    panel(sign*.094,.14,-.029,.018,.005,.215,gold)
    panel(sign*.122,.069,.118,.043,.03,.008,cyan,false)
  }
  coil(.117,.106,.022,steel)
  coil(.131,.091,.012,ink)
  coil(.137,.076,.01,gold)
  coil(.145,.071,.016,ink)
  coil(.154,.059,.006,0x0ae4f9,false)
  coil(.159,.042,.007,0x176289,false)
  coil(.164,.032,.006,cyan,false)
  coil(.168,.017,.005,white,false)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    panel(.083*Math.sin(a),.083*Math.cos(a),.14,.011,.014,.006,cyan,false).rotation.z=-a
  }
  // Supporting glove and cuff.
  panel(0,-.115,-.644,.18,.1,.33,ink)
  const joint=new T.SphereGeometry(1,10,8)
  for(let i=0;i<4;i++) {
    part(joint,ink,-.094,-.119,-.772+i*.075).scale.set(.07,.08,.048)
    part(joint,steel,-.128,-.094,-.771+i*.075).scale.set(.042,.046,.039)
  }
  part(joint,ink,-.048,-.184,-.66).scale.set(.128,.115,.17)
  const sleeve=new T.Group()
  rig.add(sleeve)
  sleeve.position.set(-.088,-.195,-.636)
  sleeve.rotation.set(-.64,0,-.34)
  for(const [y,r,d,color] of [[-.32,.139,.64,ink],[-.114,.144,.143,steel],[-.057,.145,.017,pink],[-.195,.145,.03,gold]]) {
    const band=part(new T.CylinderGeometry(r,r,d,12),color,0,y,0)
    sleeve.add(band)
  }
  panel(0,-.24,-.02,.198,.32,.178,ink)
  scene.add(new T.HemisphereLight(0xfff0ec,0x653795,1.52))
  for(const [color,x,y,z] of [[0x83fffb,-3,4,1],[0xff216e,4,1,-2],[0xff8352,0,2,-4]]) {
    const light=new T.DirectionalLight(color,2.4)
    light.position.set(x,y,z)
    scene.add(light)
  }
  return {scene,camera,rig,gripX:0}
}

const focus=new T.Vector3(), muzzle=new T.Vector3(), orientation=new T.Matrix4()
export function aimPulse(pulse,cursor,aspect,lean,bob,kick,dt) {
  const {camera,rig}=pulse
  if(camera.aspect!==aspect) {
    camera.aspect=aspect
    camera.updateProjectionMatrix()
  }
  // Use the same normalized screen point as the gameplay ray. Recoil travels
  // along the model's axis so the emitter stays aligned while the player moves.
  const scale=Math.min(1,aspect/.9)
  const height=Math.tan(T.MathUtils.degToRad(camera.fov*.5))
  const depth=5
  focus.set(cursor.x*aspect*height*depth,cursor.y*height*depth,-depth)
  // At low angles ease the grip to the side opposite the reticle.
  const down=T.MathUtils.smoothstep(-cursor.y,.04,.62)
  const normal=.257*scale+cursor.x*Math.min(.22,aspect*.12)
  const offset=focus.x/depth>.08*scale ? -.18 : .35
  const desiredX=T.MathUtils.lerp(normal,offset*scale,down)+lean*.01*scale
  const x=dt ? T.MathUtils.damp(pulse.gripX,desiredX,23,dt) : desiredX
  pulse.gripX=x
  const y=-.338-bob*.01+cursor.y*.074
  const gap=Math.abs(focus.x/depth-x)/scale
  const lower=1-T.MathUtils.smoothstep(gap,.095,.33)
  const size=scale*(1-.23*down)
  rig.position.set(x,Math.max(-.51,y+lower*Math.min(0,focus.y/depth-y-.32*size)),-1)
  rig.scale.setScalar(size)
  rig.quaternion.setFromRotationMatrix(orientation.lookAt(rig.position,focus,camera.up))
  rig.rotateZ(-.07+lean*.018)
  rig.translateZ(.046*kick*size)
  return rig.localToWorld(muzzle.set(0,0,-1.294)).project(camera)
}
