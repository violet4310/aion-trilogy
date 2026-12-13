import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { V, C, sin, cos, max, random, batch, mesh } from './model.js'

const noise = `
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise2(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
uniform float night,rain,evening,time,magic;
uniform vec3 haze;
`
const oceanShader =
  noise +
  `
uniform sampler2D mirrorSampler;
uniform sampler2D bed;
uniform vec3 eye,shallow,blue,deep,sunDirection;
varying vec4 mirrorCoord;
varying vec4 worldPosition;
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main(){
 vec2 p=worldPosition.xz;
 vec3 view=normalize(eye-worldPosition.xyz);
 float dist=length(eye-worldPosition.xyz);
 float t=time*.55;
 float a=noise2(p*vec2(1.7,3.9)+vec2(t,t*.6));
 float b=noise2(p*vec2(2.4,5.7)+vec2(-t,t));
 float c=noise2(p*vec2(.76,1.5)-vec2(t*.35,t*.31));
 float d=noise2(p*vec2(3.7,11.5)-vec2(-t,1.7*t));
 vec2 slope=vec2(a*.66+b*.34-.5,(b*.41+c*.33+d*.26-.5)*1.6);
 float wav=slope.x+slope.y;
 vec2 coord=mirrorCoord.xy/mirrorCoord.w;
 vec2 uv=coord+slope*vec2(.035,.095)*clamp(28./dist,.3,1.5)*(1.+rain*.45);
 vec3 refl=texture2D(mirrorSampler,clamp(uv,0.001,.999)).rgb;
 float idx=texture2D(bed,(p+slope*.14)/40.+.5).r;
 float r=length(p*vec2(.88,1.));
 float domain=r+noise2(p*.33)*1.9+noise2(p*.16+t*.1)*1.3-.5;
 float nearby=1.-smoothstep(7.,13.,domain);
 vec3 water=mix(deep,blue,1.-smoothstep(10.,29.,domain));
 water=mix(water,shallow,min(1.,nearby*.83+(1.-smoothstep(.4,.84,idx))*.88));
 water*=.93+.13*c+.12*wav;
 float fr=.11+.48*pow(1.-max(0.,view.y),3.);
 float sh=getShadowMask();
 water=mix(water*(.56+.44*sh),refl,fr);
 float rim=.56+.044*sin(time*2.+c*5.+b)+.025*wav;
 float foam=(1.-smoothstep(.5,rim+.08,idx))*.69;
 foam+=.56*(1.-smoothstep(.006,.021,abs(idx-rim-.08)))*smoothstep(.12,.71,a);
 float wavelet=smoothstep(.84,.9,.33*b+.4*d+.27*c);
 foam=max(foam,wavelet*.52);
 if(rain>.01){
   vec2 grid=p*2.3;float seed=hash(floor(grid));
   float phase=fract(time*1.9+seed*13.);
   float ring=length(fract(grid)-vec2(.5)+.13*vec2(seed-.5,sin(seed*36.)));
   foam+=rain*(1.-smoothstep(.002,.038,abs(ring-phase*.44)))*(1.-phase)*.43;
 }
 vec3 foamColor=mix(vec3(.83,1.,.99),vec3(.09,.64,.83),night);
 water=mix(water,foamColor*(.86-.32*rain),clamp(foam*(.73+.27*sh),0.,1.));
 vec3 n=normalize(vec3(slope.x*.53,1.,slope.y*.6));
 vec3 h=normalize(view+sunDirection);
 float sun=max(0.,dot(n,h));
 float glitter=smoothstep(.87,.947,(a*.23+b*.49+d*.28));
 float glint=(pow(sun,145.)*.31+pow(sun,580.)*2.8+.79*glitter)*(1.-rain)*sh;
 water+=mix(mix(vec3(1.18,1.15,.99),vec3(1.55,.61,.15),evening),vec3(.24,.56,.96),night)*glint;
 float fog=smoothstep(28.,127.,dist)*.97;
 gl_FragColor=vec4(mix(water,haze,fog),1.);
 #include <colorspace_fragment>
}`
const skyShader =
  noise +
  `
uniform vec3 topColor,celestial;
varying vec3 dir;
void main(){
 vec3 v=normalize(dir);
 float y=max(v.y,0.);
 vec3 bg=mix(haze,topColor,pow(clamp(y*1.74,0.,1.),.65));
 float r=length(celestial-v);
 float disc=1.-smoothstep(.036,.038,r);
 vec3 sun=mix(vec3(1.,.74,.44),vec3(.5,.89,1.),night);
 bg+=(pow(1.-min(r,1.),10.)*.45+exp(-r*35.)*1.1)*sun*(1.-rain);
 bg=mix(bg,vec3(1.,.98,.82),disc*(1.-rain));
 vec2 plane=v.xz/max(.075,y+.075);
 float a=atan(v.z,v.x);
 vec2 p=plane*.55+vec2(time*.014,.0);
 float f=noise2(p)*.56+noise2(p*2.2)*.27+noise2(p*5.5)*.115+noise2(p*14.)*.055;
 float clouds=smoothstep(.53-.15*rain,.66,f)*smoothstep(.0,.05,y);
 vec3 cloudCol=mix(mix(vec3(1.,1.,.97),vec3(1.,.61,.51),evening),vec3(.16,.24,.35),rain);
 cloudCol=mix(cloudCol,vec3(.021,.054,.132),night);
 bg=mix(bg,cloudCol,clouds*.83);
 if(night>.005){
  vec2 st=vec2(a*107.,v.y*107.);
  float k=hash(floor(st));
  float star=1.-smoothstep(.0,.02+.122*k,length(fract(st)-.19-.62*vec2(hash(floor(st)+31.21),hash(floor(st)+79.))));
  bg+=night*star*step(.87,k)*(.68+.32*sin(k*352.+time*2.35))*smoothstep(.0,.13,y)*(1.-disc);
  float u=a*6.+time*.12;
  float h=.16+.073*sin(u)+.02*sin(u*2.8+time*.2)+.06*sin(u*.32);
  float band=exp(-abs(y-h)*6.5)*smoothstep(h-.034,h+.054,y);
  float glimmer=(.45+.32*noise2(vec2(a*45.,time*.4))+.23*noise2(vec2(a*276.+v.y*9.,time*.53)));
  bg+=mix(vec3(.024,.69,.55),vec3(.26,.075,.54),smoothstep(.0,.36,y-h))*band*glimmer*night*(.28+magic*.8);
 }
 gl_FragColor=vec4(bg,1.);
 #include <colorspace_fragment>
}`
function archipelago(scene) {
  const r = random(178),
    b = batch()
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      dist = r(73, 123),
      x = sin(a) * dist,
      z = cos(a) * dist
    const w = r(9, 21),
      h = r(2.7, 10.6),
      phase = r(0, 5)
    for (let j = 0; j < 20; j++) {
      const d = (j - 10) / 10,
        s = w * r(0.15, 0.28),
        v = h * (1 - d * d) * (0.83 + 0.19 * sin(d * 6 + phase) + 0.075 * cos(d * 12))
      const px = x + d * w * cos(a),
        pz = z - d * w * sin(a)
      b.put('round', 0x326e78, px, -0.84, pz, s, v + 1, s * 0.78, a, 0, -d * 0.33)
      for (let k = 0; k < 5; k++) {
        const u = r(-0.07, 0.07) * w
        b.put('point', 0x236c6c, px + u * cos(a), v, pz - u * sin(a), 0.38, r(0.65, 1.55), 0.3)
      }
    }
  }
  b.add(scene, false)
}
export function horizon(scene, bed) {
  const hemi = new T.HemisphereLight(),
    key = new T.DirectionalLight(),
    edge = new T.DirectionalLight(0xffffdf, 0.54)
  edge.position.set(3, 5, -9)
  scene.add(hemi, key, edge)
  key.castShadow = true
  key.shadow.mapSize.setScalar(2048)
  Object.assign(key.shadow.camera, { left: -15, right: 15, bottom: -15, top: 15, near: 1, far: 69 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.017
  key.shadow.bias = -0.00025
  key.shadow.radius = 2
  const uniforms = {}
  for (const k of ['night', 'rain', 'evening', 'time', 'magic']) uniforms[k] = { value: 0 }
  const temp = C()
  const palette = {
    haze: [0xc6f0f4, 0xffb376, 0x1c3d68, 0x9bb4c2],
    topColor: [0x4eaade, 0x6356a4, 0x030822, 0x576d85],
    shallow: [0x51edcd, 0xc89068, 0x097782, 0x4e908d],
    blue: [0x0ab5bf, 0x995678, 0x084361, 0x2c6b7d],
    deep: [0x137fb1, 0x634d80, 0x091b45, 0x29506a],
    sun: [0xffefd6, 0xffad51, 0x84b6ff, 0xe2e6f8],
    sky: [0xf3faff, 0xfdbdbf, 0x628bda, 0xc0d5eb],
    ground: [0xb8b4b5, 0xe38683, 0x5456a0, 0x99969a],
  }
  for (const [k, cols] of Object.entries(palette)) {
    palette[k] = cols.map(C)
    uniforms[k] = { value: C() }
  }
  uniforms.celestial = { value: V() }
  uniforms.bed = { value: bed }
  const sky = mesh(
    scene,
    new T.SphereGeometry(210, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: skyShader,
    }),
    0,
    0,
    0,
    false,
  )
  sky.frustumCulled = false
  sky.renderOrder = -5
  const ocean = new Water(new T.PlaneGeometry(480, 480), {
    textureWidth: 960,
    textureHeight: 600,
    clipBias: 0,
  })
  ocean.rotation.x = -Math.PI / 2
  ocean.receiveShadow = true
  scene.add(ocean)
  Object.assign(ocean.material.uniforms, uniforms)
  ocean.material.fragmentShader = oceanShader
  scene.fog = new T.Fog(0xc6f0f4, 14, 128)
  archipelago(scene)
  return (t, { night: n, sunset: e, rain: r, finale: f }) => {
    uniforms.night.value = n
    uniforms.evening.value = e
    uniforms.rain.value = r
    uniforms.time.value = t
    uniforms.magic.value = f
    for (const [k, [day, dusk, moon, wet]] of Object.entries(palette)) {
      const v = uniforms[k].value
      v.copy(day)
        .multiplyScalar(max(0, 1 - n - e - r))
        .add(temp.copy(dusk).multiplyScalar(e))
        .add(temp.copy(moon).multiplyScalar(n))
        .add(temp.copy(wet).multiplyScalar(r))
    }
    scene.fog.color.copy(uniforms.haze.value)
    scene.fog.far = 121 - r * 38
    scene.fog.near = 19 - r * 14
    const sun = uniforms.celestial.value.set(-0.685, 0.53 - 0.446 * e - 0.374 * n, -0.78).normalize()
    ocean.material.uniforms.sunDirection.value.copy(sun)
    key.position.set(-16, 24 - 16 * e - 8 * n, 11 - 20 * e - 13 * n)
    key.color.copy(uniforms.sun.value)
    key.intensity = 2.19 + 0.4 * e - 1.08 * n - 1.67 * r
    hemi.color.copy(uniforms.sky.value)
    hemi.groundColor.copy(uniforms.ground.value)
    hemi.intensity = 1.89 - 0.56 * e - 1.04 * n + 0.34 * r
    edge.color.set(0xfff4c7).lerp(C(0xff762c), e).lerp(C(0x678eff), n)
    edge.intensity = 0.47 + 0.62 * e + 0.31 * n - 0.34 * r
  }
}
