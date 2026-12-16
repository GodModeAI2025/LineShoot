import * as T from './three.module.min.js'
import {makePulse} from './pulse.js'

function paint(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function facade(name, light, tint) {
  return paint(1024, 768, c => {
    const wall = c.createLinearGradient(0,0,0,768)
    wall.addColorStop(0,tint)
    wall.addColorStop(1,'#130f29')
    c.fillStyle = wall
    c.fillRect(0,0,1024,768)
    const neon = (x,y,w,h) => {
      c.shadowBlur = 28
      c.shadowColor = light
      c.fillStyle = light
      c.fillRect(x,y,w,h)
      c.fillRect(x,y,w,h)
      c.shadowBlur = 0
    }
    for (let floor=0; floor<4; floor++) {
      const y = 52+floor*171
      for (let x=22; x<1000; x+=124) {
        const window = c.createLinearGradient(x,y,x+40,y+120)
        window.addColorStop(0, '#160f2b')
        window.addColorStop(.68, Math.random()<.48 ? '#e87462' : '#173355')
        window.addColorStop(1, Math.random()<.6 ? '#ffc579' : '#c44166')
        c.fillStyle='#100c22'
        c.fillRect(x,y,112,136)
        c.fillStyle=window
        for(let i=0;i<3;i++) c.fillRect(x+6+34*i,y+9,30,124)
        c.fillStyle='#130f28'
        c.fillRect(x,y+30,112,6)
        c.fillRect(x-20,y+103,148,5)
        for(let i=0;i<10;i++) c.fillRect(x+i*12,y+106,3,33)
      }
      neon(0,y-18,1024,5)
    }
    c.fillStyle='#191431'
    c.fillRect(160,450,704,160)
    neon(164,453,696,5)
    neon(164,600,696,5)
    c.font='italic 100px Impact, sans-serif'
    c.textAlign='center'
    c.shadowBlur=22
    c.shadowColor=light
    c.fillStyle=light
    c.fillText(name,510,565,618)
    c.fillStyle='#fff9de'
    c.fillText(name,510,565,618)
  })
}

// Fronds split into leaflets along each arch.
function palmTexture() {
  return paint(768, 1024, c => {
    c.translate(384,375)
    c.scale(.93,.93)
    c.fillStyle='#130e26'
    c.beginPath()
    c.moveTo(-12,0)
    c.quadraticCurveTo(45,340,-36,740)
    c.lineTo(27,740)
    c.quadraticCurveTo(68,360,13,0)
    c.fill()
    for (let k=0;k<23;k++) {
      c.save()
      c.rotate(k*2.4)
      c.scale(.59+Math.random()*.41,.55+Math.random()*.45)
      c.fillStyle=k%3 ? '#110d26' : '#221537'
      for (let i=0;i<64;i++) {
        const t=i/64, x=t*347, y=480*t*t-425*t
        const l=(47+Math.random()*65)*Math.sin(t*3.1)
        c.beginPath()
        c.moveTo(x,y)
        c.lineTo(x+22,y+34*t-19)
        c.lineTo(x+40+(i%2 ? l : -l*.13),y+(i%2 ? -l*.4 : l))
        c.fill()
      }
      c.restore()
    }
  })
}

function street(scene, glow) {
  const boxes = []
  function box(x,y,z,w,h,d,color) {
    boxes.push({x,y,z,w,h,d,color})
  }
  const palms = palmTexture()
  const signs = ['PALM CLUB','AZURE','MIRAGE','SUNSET','LAGUNA','PARADISE','VELVET','ROYALE']
  const navy = 0x16102c, pink = 0xff2073, cyan = 0x3cffe8
  for (const side of [-1,1]) {
    const x = side*16
    box(x,.08,0,11,.16,54,0x423052)
    box(side*10.54,.18,0,.1,.07,54,0xffac7d)
    for (let i=0;i<4;i++) {
      const z = i*15-21, h = [10,13,9,15][(i+(side+1)/2) % 4]
      const light = (side===1)===(i%2===1) ? cyan : pink
      const color = light===pink ? '#ff2570' : '#2cffe9'
      const map = facade(signs.shift(),color,light===pink ? '#975074' : '#56638c')
      const wall = new T.Mesh(new T.PlaneGeometry(14.86,h),new T.MeshBasicMaterial({map}))
      wall.position.set(x,h/2,z)
      wall.rotation.y = -side*Math.PI/2
      scene.add(wall)
      box(x+side*4.06,h/2,z,8,h,14.9,navy)
      for (const y of [h,h-.31,h*.54,h*.18]) {
        box(x,y,z,1.3,.24,15,0x211533)
        box(x-side*.66,y+.06,z,.05,.09,15,light)
      }
      for (const k of [-1,1]) {
        box(x-side*.24,h/2,z+k*7.18,.81,h+.4,.67,0x342740)
        box(x-side*.66,h/2,z+k*7.18,.05,h+.4,.11,light)
      }
      for(let j=0;j<3;j++) {
        box(x-side*1.35,h*.09,z+(j-1)*6,.45,h*.18,.45,0x342348)
      }
      box(x-side*.86,h*.18,z,2.4,.32,15,navy)
      box(x-side*2.07,h*.18+.03,z,.05,.1,15,light)
    }
    for (let i=0;i<8;i++) {
      const z = i*7.6-28
      const h=10+Math.sin(i*2.3+side)*1.8
      const tree = new T.Sprite(new T.SpriteMaterial({map:palms, alphaTest:.1}))
      tree.position.set(side*11.85,h/2,z)
      tree.scale.set(.73*h,h,1)
      scene.add(tree)
      box(side*11.9,.45,z,2.16,.65,2.16,navy)
      box(side*11.9,.72,z,2.22,.09,2.22,i%2 ? pink : cyan)
      if (i%2) {
        const pole=10.88*side, bulb=pole-1.42*side
        box(pole,2.7,z+3,.13,5.4,.13,navy)
        box(pole-side*.87,5.4,z+3,1.9,.11,.14,navy)
        box(bulb,5.28,z+3,.92,.16,.29,0xffe6a1)
        const halo = new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,color:0xff974d,depthWrite:false}))
        halo.position.set(bulb,5.2,z+3)
        halo.scale.set(3.2,2.4,1)
        scene.add(halo)
      }
    }
    const end=20.5*side
    box(0,.35,end,21,.7,.62,navy)
    box(0,.72,end,21,.065,.63,0xffb05c)
    for(let j=-9;j<=9;j+=3) box(j,.46,end,.65,.16,.65,pink)
    for(const z of [-12,0,12]) {
      box(side*10.65,.53,z, .22,.83,8,navy)
      box(side*10.65,.93,z,.26,.06,8,side>0 ? cyan : pink)
    }
  }
  const hotel = new T.Mesh(new T.PlaneGeometry(34,21),new T.MeshBasicMaterial({
    map:facade('OCEAN DRIVE','#ff367e','#813c75')
  }))
  hotel.position.set(0,10.5,29)
  hotel.rotation.y=Math.PI
  scene.add(hotel)
  for (let tier=0;tier<4;tier++) {
    box(0,21+tier*1.6,30,34-tier*7,1.6,3,navy)
    box(0,21+tier*1.6,28.4,34-tier*7,.16,.2,cyan)
  }
  const batch = new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),boxes.length)
  boxes.forEach(({x,y,z,w,h,d,color},i)=>{
    batch.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
    batch.setColorAt(i,new T.Color(color))
  })
  scene.add(batch)
}

function scenery(level, index) {
  const group=new T.Group()
  const boxes=[]
  const navy=0x17122b, blue=0x2cfff9, gold=0xff9632, red=0xff2b64
  function box(x,y,z,w,h,d,color,angle=0) {
    const m=new T.Matrix4().makeRotationZ(angle)
    boxes.push({m:m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z),color})
  }
  for(const [i,[x,z,w,d,h]] of level.walls.entries()) {
    const trim=index===2 ? gold : x<0 ? red : blue
    box(x,h*.5,z,w,h,d,navy)
    if(index===1) {
      // Corrugated sides, bright frame and corner posts.
      const color=x<0 ? 0x69284e : 0x143d67
      for(let i=.18;i<w;i+=.3) box(x-w/2+i,h/2,z,.17,h-.34,d+.035,color)
      for(let i=.18;i<d;i+=.3) box(x,h/2,z-d/2+i,w+.035,h-.34,.17,color)
      for(const a of [-1,1]) for(const b of [-1,1])
        box(x+a*w/2,h/2,z+b*d/2,.12,h,.12,color)
      const map=paint(768,320,c=>{
        c.fillStyle='#11142e'
        c.fillRect(0,0,768,320)
        const paint=c.createLinearGradient(0,0,0,320)
        paint.addColorStop(0,x<0 ? '#933c77' : '#126293')
        paint.addColorStop(1,x<0 ? '#412044' : '#171737')
        c.fillStyle=paint
        for(let j=0;j<768;j+=32) c.fillRect(j,0,27,320)
        c.fillStyle='#f8eed3d9'
        c.font='110px Impact, sans-serif'
        c.fillText('BAY 0'+(i+1),52,185,472)
        c.font='bold 20px monospace'
        c.fillText('S U N S E T   •   C A R G O',58,219)
        c.fillStyle='#171228'
        c.fillRect(566,30,174,75)
        c.fillStyle='#ffc45c'
        for(let j=0;j<6;j++) {
          const a=578+j*24
          c.beginPath()
          c.moveTo(a,91); c.lineTo(a+12,43); c.lineTo(a+24,43); c.lineTo(a+12,91); c.fill()
        }
      })
      const panel=new T.MeshBasicMaterial({map})
      for (const sign of [-1,1]) {
        const face=new T.Mesh(new T.PlaneGeometry(Math.max(w,d)-.12,h-.45),panel)
        face.rotation.y=(d>w ? Math.PI/2 : 0)+(sign<0 ? Math.PI : 0)
        face.position.set(x+(d>w ? sign*(w/2+.04) : 0),h*.5,z+(w>d ? sign*(d/2+.04) : 0))
        group.add(face)
      }
    } else {
      for (let i=0;i<5;i++) box(x,h*.14+i*h*.17,z,w+.14,.12,d+.14,0x443253)
      if(index===2) {
        for(const a of [-1,1]) for(const b of [-1,1]) box(x+a*w/2,h/2,z+b*d/2,.095,h,.095,gold)
        box(x,h+.22,z,3.4,.42,3.4,0x512243)
        box(x,h+.46,z,3.4,.07,3.4,gold)
      }
    }
    for(const y of [.15,h-.11]) box(x,y,z,w+.16,.085,d+.16,trim)
  }
  if(index===1) {
    for(const side of [-1,1]) {
      box(side*12,.1,0,4,.2,45,0x30224c)
      for(let j=0;j<20;j++) {
        const z=2.2*j-21
        box(side*10.8,.64,z,.18,1.28,.18,navy)
        box(side*10.8,1.24,z,.19,.15,.19,blue)
      }
      box(side*10.8,.76,0,.13,.1,44,blue)
      for(let z of [-17,3,21]) {
        const x=side*16
        for(let i=0;i<10;i++) {
          box(x,i*1.35,z,3,.18,.7,navy)
          box(x,i*1.35+.65,z,3.2,.18,.65,0x653456,i%2 ? .46 : -.46)
        }
        for(const k of [-1,1]) box(x+k*1.5,7,z,.33,14,.9,navy)
        box(x-side*4,13.4,z,17,.75,1,navy)
        box(x-side*4,13.16,z,17,.09,1.05,red)
        box(x,12.25,z,2.4,1.7,1.6,0x241938)
        box(x,12.4,z,2.44,.68,1.67,0xffb560)
        box(x-side*10.5,10.6,z,.055,5,.06,navy)
        box(x-side*10.5,8,z,.45,.5,.5,gold)
      }
    }
  }
  if(index===2) {
    for(const side of [-1,1]) {
      for(let i=-5;i<=5;i++) {
        const h=7+3*Math.sin(i*2.7)**2
        box(side*13,h/2,i*4,3.5,h,3.6,0x300e31)
        box(side*13,h,i*4,3.8,.16,3.8,gold)
        box(side*11.2,h/2,i*4,.14,h,.11,0xfe3930)
        box(i*2,.55,side*20.8,1.8,1.15,1,0x321331)
        box(i*2,1.15,side*20.8,1.8,.09,1,gold)
      }
      for(const z of [-16,16]) {
        box(side*8.7,6,z,1.2,12,1.2,navy)
        box(side*8.7,6,z,.16,12,1.25,gold)
        box(0,12,z,19,.8,1.6,navy)
        box(0,11.6,z,19,.08,1.65,gold)
      }
    }
    const eclipse=new T.Mesh(new T.CircleGeometry(8,80),new T.MeshBasicMaterial({color:0x240c27,fog:false}))
    eclipse.position.set(0,8.75,-40)
    group.add(eclipse)
  }
  if(index!==0) for(const side of [-1,1]) {
    box(side*10.44,.24,0,.4,.48,40,navy)
    box(side*10.44,.46,0,.43,.075,40,index===2 ? gold : blue)
    box(0,.32,side*20,21,.64,.5,navy)
    box(0,.64,side*20,21,.065,.51,index===2 ? gold : blue)
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),boxes.length)
  boxes.forEach(({m,color},i)=>{
    mesh.setMatrixAt(i,m)
    mesh.setColorAt(i,new T.Color(color))
  })
  group.add(mesh)
  return group
}

// The mirrored camera supplies a low-resolution reflection. Asphalt breaks it into streaks.
function road(scene, reflection) {
  const grain = paint(512,512,c=>{
    const pixels=c.createImageData(512,512)
    for (let i=0; i<pixels.data.length; i+=4) {
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=Math.random()*255
      pixels.data[i+3]=255
    }
    c.putImageData(pixels,0,0)
  })
  grain.colorSpace=T.NoColorSpace
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.anisotropy=1
  const mesh = new T.Mesh(new T.PlaneGeometry(25,60),new T.ShaderMaterial({
    uniforms:{stage:{value:0},mirror:{value:reflection.texture},noiseMap:{value:grain}},
    vertexShader:`
      varying vec4 clip;
      varying vec2 p;
      void main(){
        p = position.xy;
        clip = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_Position = clip;
      }`,
    fragmentShader:`
      uniform sampler2D mirror,noiseMap;
      uniform float stage;
      varying vec4 clip;
      varying vec2 p;
      float noise(vec2 v){return texture2D(noiseMap,v).r;}
      void main(){
        vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
        float grit=noise(p*.18);
        float ripples=noise(p*vec2(.015,.25))-.5;
        float wet=smoothstep(.22,.7,noise(p*vec2(.0009,.006))*.63+noise(p*.00027)*.37);
        uv.y+=ripples*.105+(grit-.5)*.045;
        uv.x+=ripples*.008;
        vec3 light=linearToOutputTexel(texture2D(mirror,uv)).rgb;
        float x=abs(p.x);
        float center=1.-smoothstep(.078,.093,abs(x-.18));
        float lines=1.-smoothstep(.06,.085,abs(x-9.85));
        if(fract(p.y/5.)<.56) lines+=1.-smoothstep(.08,.11,abs(x-5.));
        if(abs(abs(p.y)-12.)<1.6 && x<9.5 && fract(p.x/1.05)<.6) lines+=.67;
        vec3 color=vec3(.055,.04,.116)+vec3(.099,.05,.12)*grit;
        color+=light*light*(.21+wet*.59+grit*.16);
        color+=vec3(.95,.49,.12)*center*(grit+.18);
        color+=vec3(.8,.61,.66)*lines*grit;
        if(stage>.5) {
          vec2 tile=abs(fract(p*.5)-.5);
          float seam=smoothstep(.481,.499,max(tile.x,tile.y));
          color=vec3(.047,.05,.106)+light*light*(.28+wet*.59)+grit*.08;
          if(stage<1.5) {
            color+=vec3(.04,.31,.4)*seam;
            if(abs(x-8.85)<.33 && fract(p.y+p.x*.72)<.5) color+=vec3(.79,.48,.1);
          } else {
            float ring=abs(fract(length(p)/4.)-.5);
            color+=vec3(.83,.115,.014)*(seam*.31+smoothstep(.475,.499,ring));
          }
        }
        gl_FragColor=vec4(color,1.);
      }`
  }))
  mesh.rotation.x=-Math.PI/2
  scene.add(mesh)
  return mesh
}

export async function makeCoast(canvas) {
  const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false})
  const pulse=makePulse()
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(65,1,.05,200)
  camera.rotation.order='YXZ'
  const mirror = camera.clone()
  const reflection = new T.WebGLRenderTarget(1,1)
  const loader = new T.TextureLoader()
  const [skyMap,skull,manta,inferno] = await Promise.all(['bay.png','skull.png','manta.png','inferno.png'].map(file=>loader.loadAsync(file)))
  manta.colorSpace = inferno.colorSpace = skyMap.colorSpace = skull.colorSpace = T.SRGBColorSpace
  skyMap.wrapS = T.MirroredRepeatWrapping
  skyMap.repeat.set(2,Math.PI)
  skyMap.offset.y=.06-Math.PI/2
  const sky = new T.Mesh(new T.SphereGeometry(160,80,40),new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,fog:false}))
  scene.add(sky)
  scene.fog=new T.FogExp2(0xe14578,.013)
  const glow = paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'white')
    g.addColorStop(.24,'rgba(255,255,255,.55)')
    g.addColorStop(1,'rgba(255,255,255,0)')
    c.fillStyle=g
    c.fillRect(0,0,128,128)
  })
  const city=new T.Group()
  street(city,glow)
  scene.add(city)
  const maps=[]
  const asphalt = road(scene,reflection)
  function setLevel(index,level) {
    city.visible=index===0
    if (!maps[index]) {
      maps[index]=scenery(level,index)
      scene.add(maps[index])
    }
    maps.forEach((g,i)=>{g.visible=i===index})
    sky.material.color.set([0xffffff,0x6595ff,0xff9342][index])
    scene.fog.color.set([0xe14578,0x6043be,0xff4218][index])
    asphalt.material.uniforms.stage.value=index
  }
  function resize() {
    renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
    renderer.setSize(innerWidth,innerHeight,false)
    reflection.setSize(Math.ceil(innerWidth*.48),Math.ceil(innerHeight*.48))
    camera.aspect=innerWidth/innerHeight
    camera.fov=65+Math.max(0,1-camera.aspect)*48
    camera.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize',resize)
  function render() {
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    sky.position.copy(camera.position)
    mirror.position.copy(camera.position)
    mirror.position.y*=-1
    mirror.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ')
    asphalt.visible=false
    renderer.setRenderTarget(reflection)
    renderer.render(scene,mirror)
    asphalt.visible=true
    renderer.setRenderTarget(null)
    renderer.render(scene,camera)
    renderer.autoClear=false
    renderer.clearDepth()
    renderer.render(pulse.scene,pulse.camera)
    renderer.autoClear=true
  }
  return {scene,camera,render,setLevel,textures:{skull,manta,inferno},glow,pulse}
}
