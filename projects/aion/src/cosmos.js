import * as T from 'three'
import { random } from './grid.js'

const noise = `
float h(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
}
float fb(vec2 p){
 float s=0.,a=.54;
 for(int i=0;i<6;i++){
   s+=a*n(p);
   p=mat2(1.61,1.18,-1.18,1.61)*p+vec2(1.76,-2.413);
   a*=.479;
 }
 return s;
}
`
const bg =
  noise +
  `
varying vec2 uv0;
uniform float aspect;
float stars(vec2 p){
 vec2 f=fract(p)-.25,i=floor(p);
 float k=h(i);f-=vec2(h(i+.17),h(i-.13))*.5;
 float a=max(0.,1.-length(f)*5.);
 return step(.66,k)*pow(a,6.)*pow(k,18.);
}
void main(){
 vec2 p=(uv0-.5)*vec2(aspect,1.);
 vec2 u=mat2(.82,-.57,.57,.82)*p;
 vec2 shift=vec2(fb(u*2.7+3.9),fb(u*3.13-8.3));
 float d=u.y+.13+.17*(shift.x-.5)+.027*sin(u.x*7.);
 vec2 v=(u+shift*.25)*vec2(2.3,4.6);
 float cloud=fb(v)*.61+fb(v*4.)*.29+fb(v*21.)*.1;
 float glow=exp(-abs(d)*8.)+exp(-abs(d)*1.6)*.28;
 float core=exp(-abs(d+.021)*16.);
 float shine=pow(cloud,3.)*glow;
 vec3 dark=vec3(.014,.027,.06)+vec3(.008,.018,.024)*fb(u*3.);
 vec3 neb=mix(vec3(.20,.49,.84),vec3(.9,.42,.23),smoothstep(.46,.72,shift.x));
 vec3 col=dark+shine*neb*1.59+vec3(.075,.227,.32)*glow*.27;
 col+=vec3(.88,.75,.53)*pow(cloud,5.)*core*1.47;
 col*=1.-.54*pow(fb(7.*v),1.25);
 col+=stars(p*119.)*(.9+1.9*glow)*vec3(.74,.85,1.)+stars(p*234.)*(.78+1.63*glow);
 col+=stars(u*71.+2.)*vec3(1.4,1.,.69);
 float dust=h(floor(uv0*vec2(aspect,1.)*1280.));
 col+=vec3(.91,.94,1.)*step(.993,dust)*pow(dust,18.)*(.075+.34*glow);
 col+=vec3(.95,.53,.24)*.064*exp(-length(p-vec2(-.54,.33))*4.3);
 col*=1.-.28*length(p)*.76;
 gl_FragColor=vec4(pow(col,vec3(2.1)),1.);
 #include <colorspace_fragment>
}`
export function background(renderer) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const target = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  target.texture.colorSpace = T.SRGBColorSpace
  const mat = new T.ShaderMaterial({
    vertexShader: 'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position,1.);}',
    uniforms: { aspect: { value: 1 } },
    fragmentShader: bg,
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  return {
    texture: target.texture,
    resize(w, h) {
      if (target.width === w && target.height === h) return
      target.setSize(w, h)
      mat.uniforms.aspect.value = w / h
      renderer.setRenderTarget(target)
      renderer.render(scene, cam)
      renderer.setRenderTarget(null)
    },
  }
}
const vertex = `varying vec3 v,world;
void main(){v=position;vec4 wp=modelMatrix*vec4(position,1.);world=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`
const air = `
varying vec3 v,world;
uniform vec3 sun;
uniform float fade;
void main(){
 vec3 ray=normalize(world-cameraPosition);
 float d=length(cross(ray,cameraPosition));
 vec3 hor=normalize(cameraPosition-ray*dot(cameraPosition,ray));
 float l=dot(hor,sun);
 float day=smoothstep(-.54,.74,l);
 float altitude=max(0.,d-9.95);
 float atmo=exp(-altitude*2.96)*.37+exp(-altitude*8.01)*.84+.044*exp(-altitude*1.);
 float haze=mix(.13,1.,day);
 vec3 color=mix(vec3(.075,.19,.72),vec3(.09,.51,1.),day);
 color=mix(color,vec3(.83,.98,1.),smoothstep(.6,.87,l)*.72);
 gl_FragColor=vec4(color*atmo*haze*fade*(1.-smoothstep(1.82,2.73,altitude)),1.);
 #include <colorspace_fragment>
}`
const clouds =
  noise +
  `
varying vec3 v,world;
uniform vec3 sun;
uniform float clock,fade;
void main(){
 vec3 q=normalize(v);
 vec2 uv=vec2(atan(q.x,q.z),asin(q.y));
 float day=dot(sun,normalize(world));
 float edge=dot(normalize(world),normalize(cameraPosition-world));
 vec2 p=uv*vec2(2.34,5.)+vec2(.007*clock,0.);
 float f=fb(p*1.6);
 vec2 drift=vec2(f,fb(p-4.7));
 vec2 w=p+drift*.93;
 float cloud=.5*f+.36*fb(w*4.)+.14*fb(w*25.);
 float alpha=smoothstep(.555,.705,cloud)*smoothstep(.01,.36,edge)*smoothstep(0.,.1,3.142-abs(uv.x));
 vec3 tint=mix(vec3(.074,.138,.269),vec3(1.,1.,.975),smoothstep(-.19,.56,day));
 gl_FragColor=vec4(tint,alpha*.655*fade);
 #include <colorspace_fragment>
}`
function sphere(scene, r, uniforms, fragmentShader, opt) {
  const mesh = new T.Mesh(
    new T.SphereGeometry(r, 96, 64),
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
      ...opt,
    }),
  )
  scene.add(mesh)
  return mesh
}
function ringSystem(scene) {
  const group = new T.Group()
  scene.add(group)
  group.rotation.set(0.372, 0.11, 0.303, 'ZXY')
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: vertex,
    uniforms: { fade: { value: 1 } },
    fragmentShader:
      noise +
      `
   varying vec3 v,world;
   uniform float fade;
   void main(){
    float r=length(v);
    float x=(r-13.63)/3.56;
    float cloud=.043*smoothstep(.0,.24,x)*(1.-smoothstep(.63,1.,x));
    float lanes=.145*(1.-smoothstep(.0,.193,abs(x-.595)))+.087*(1.-smoothstep(.0,.153,abs(x-.247)));
    float gap=smoothstep(.026,.031,abs(x-.39))*smoothstep(.007,.01,abs(x-.65));
    float bands=cloud+lanes;
    bands*=.59+.43*n(vec2(r*119.,.33))+.21*n(vec2(r*7.7,.3));
    bands+=.18*(1.-smoothstep(.0,.004,abs(x-.89)))+.12*(1.-smoothstep(.0,.005,abs(x-.12)));
    float mask=smoothstep(-.21,.02,dot(normalize(world),vec3(-.6,.48,.55)));
    float transit=smoothstep(9.5,13.,length(cross(normalize(world-cameraPosition),cameraPosition)));
    vec3 color=mix(vec3(.335,.539,.67),vec3(1.,.765,.38),smoothstep(.27,.67,x));
    gl_FragColor=vec4(color,fade*bands*gap*mix(.3,1.,mask)*mix(.19,1.,transit));
    #include <colorspace_fragment>
   }`,
  })
  const disk = new T.Mesh(new T.RingGeometry(13.63, 17.19, 240), mat)
  disk.rotation.x = -Math.PI / 2
  disk.renderOrder = 4
  group.add(disk)
  const R = random(811),
    pos = [],
    col = []
  for (let j = 0; j < 8500; j++) {
    const a = R() * Math.PI * 2,
      d = 13.96 + R() * 2.8
    const k = R() * R()
    pos.push(Math.sin(a) * d, (R() - 0.5) * (0.075 + k * 0.46), Math.cos(a) * d)
    col.push(k, k * 0.87 + 0.06, k * 0.6 + 0.12)
  }
  const dustGeo = new T.BufferGeometry()
  dustGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  dustGeo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  const dust = new T.Points(
    dustGeo,
    new T.PointsMaterial({
      vertexColors: true,
      size: 0.035,
      transparent: true,
      opacity: 0.47,
      depthWrite: false,
    }),
  )
  group.add(dust)
  const orbits = []
  for (const [r, a] of [
    [13.16, 0.28],
    [17.79, 0.208],
    [18, 0.08],
  ]) {
    const g = new T.BufferGeometry().setFromPoints(
      Array.from(
        { length: 321 },
        (_, i) => new T.Vector3(Math.sin((Math.PI * i) / 160) * r, 0, Math.cos((Math.PI * i) / 160) * r),
      ),
    )
    const line = new T.Line(
      g,
      new T.LineBasicMaterial({ color: 0xfbe6c2, opacity: a, depthWrite: false, transparent: true }),
    )
    orbits.push([line, a])
    group.add(line)
  }
  return (t, fade) => {
    group.visible = fade > 0.005
    mat.uniforms.fade.value = fade
    dust.material.opacity = 0.49 * fade
    dust.rotation.y = t * 0.014
    for (const [o, a] of orbits) o.material.opacity = fade * a
  }
}
function moon(scene) {
  const group = new T.Group()
  scene.add(group)
  const geo = new T.IcosahedronGeometry(1.39, 33),
    vert = geo.attributes.position
  const cols = []
  for (let i = 0; i < vert.count; i++) {
    const x = vert.getX(i),
      y = vert.getY(i),
      z = vert.getZ(i)
    const n =
      Math.sin(x * 6 + Math.sin(y * 4.11) + z * 3) * Math.sin(y * 4 + x - z * 5) +
      Math.sin(x * 14 - z * 14 + y * 11) * 0.44 +
      0.6 * Math.sin(x * 39 - y * 21 + z * 9) * Math.sin(20 * z)
    const s = 1 + n * 0.018
    vert.setXYZ(i, x * s, y * s, z * s)
    const c = (0.196 + n * 0.084) * Math.max(0.04, 0.3 - 0.69 * x + 0.48 * y)
    cols.push(c * 1.21, c * 0.91, c * 0.75)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  geo.computeVertexNormals()
  const body = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }))
  group.add(body)
  return (t, d) => {
    group.position.set(13.4 + Math.sin(t * 0.021) * 2.7, 9.2 + 0.72 * Math.cos(t * 0.021), -9.6)
    group.rotation.y = 0.14 * Math.sin(t * 0.04)
    group.visible = d > 21
  }
}
export function cosmos(scene, planet, sun) {
  const refs = { clock: { value: 0 }, sun: { value: sun }, fade: { value: 1 } }
  const halo = sphere(scene, 12.94, refs, air, { side: T.BackSide, blending: T.AdditiveBlending })
  halo.renderOrder = -3
  const uniforms = { ...refs, fade: { value: 1 } }
  const veil = sphere(planet, 10.82, uniforms, clouds)
  veil.renderOrder = 3
  const rings = ringSystem(scene),
    companion = moon(scene)
  return (t, d, blend = 1) => {
    refs.clock.value = t
    const fade = T.MathUtils.smoothstep(d, 13, 24)
    refs.fade.value = 0.36 + 0.64 * fade
    uniforms.fade.value = fade * blend
    rings(t, T.MathUtils.smoothstep(d, 18.5, 31))
    companion(t, d)
    veil.rotation.y = t * 0.008
  }
}
