import * as T from 'three'
import { V, cos, sin, tau, PI, random, glow, smooth, max, min } from './model.js'

// Longitudinal profile, with separate dorsal, ventral and lateral radii.
const profile = [
  [-5.68, -0.01, 0.03, 0.03, 0.05],
  [-5.35, 0.0, 0.126, 0.09, 0.29],
  [-4.75, 0.08, 0.245, 0.189, 0.22],
  [-4.15, 0.12, 0.31, 0.25, 0.265],
  [-3.45, 0.15, 0.46, 0.33, 0.34],
  [-2.72, 0.2, 0.591, 0.468, 0.44],
  [-1.9, 0.2, 0.757, 0.685, 0.604],
  [-1.25, 0.14, 0.98, 0.871, 0.86],
  [-0.49, 0.095, 1.176, 1.18, 1.054],
  [0.21, 0.03, 1.322, 1.33, 1.205],
  [0.9, 0, 1.321, 1.39, 1.23],
  [1.69, 0.04, 1.265, 1.358, 1.17],
  [2.29, 0.085, 1.103, 1.23, 1.058],
  [2.82, 0.11, 0.875, 1.09, 0.953],
  [3.53, 0.2, 0.589, 0.931, 0.819],
  [4.1, 0.279, 0.374, 0.721, 0.657],
  [4.48, 0.353, 0.246, 0.47, 0.437],
  [4.74, 0.392, 0.096, 0.214, 0.201],
  [4.81, 0.384, 0.002, 0.01, 0.01],
]
function interp(list, u) {
  const idx = min(list.length - 2, Math.floor(u)),
    f = u - idx
  const a = list[max(idx - 1, 0)],
    b = list[idx],
    c = list[idx + 1],
    d = list[min(idx + 2, list.length - 1)]
  return b.map(
    (v, k) =>
      v +
      0.5 *
        f *
        (c[k] - a[k] + f * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + f * (3 * (v - c[k]) + d[k] - a[k]))),
  )
}
function point(p, theta, offset = 0) {
  const [x, y, hi, lo, w] = p,
    v = cos(theta)
  return V(x, y + v * ((v > 0 ? hi : lo) + offset), sin(theta) * (w + offset))
}
const skinVertex = `
varying vec3 localPos,norm,eyeDir;
varying vec2 coords;
uniform float clock;
attribute float part;
varying float type;
void main(){
 vec3 p=position;
 localPos=p;coords=uv;type=part;
 float tail=1.-smoothstep(-5.6,.0,p.x);
 float offset=clock*1.77+p.x*.37;
 p.y+=tail*1.11*sin(offset)+.11*cos(clock*1.77+.4);
 p.z+=.46*tail*sin(offset*.61);
 if(part>1.5&&part<2.5){
  float bend=sin(clock*1.57+p.z*.14)*.42*coords.x;
  p.y+=bend;
 }
 vec4 wp=modelMatrix*vec4(p,1.);
 eyeDir=cameraPosition-wp.xyz;
 norm=mat3(modelMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*wp;
}`
const skinFragment = `
varying vec3 localPos,norm,eyeDir;
varying vec2 coords;
varying float type;
uniform float clock;
float rnd(vec2 xy){vec3 a=fract(vec3(xy.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
void main(){
 vec3 n=normalize(norm),eye=normalize(eyeDir);
 vec3 p=localPos;
 float rim=1.-abs(dot(n,eye));
 float lit=dot(n,normalize(vec3(.1,1.,-.1)))*.5+.5;
 float streak=sin(p.x*3.1+p.y*6.+sin(p.z*4.))*cos(p.z*3.+p.y);
 vec3 deep=vec3(.012,.019,.136);
 vec3 cobalt=vec3(.02,.39,.66);
 vec3 body=mix(deep,cobalt,.065+.735*lit*lit+.068*streak);
 vec2 uv=coords;
 if(type<.5){
  float ang=abs(uv.y-.5)*2.;
  float lower=1.-smoothstep(.30,.328,ang+(1.-smoothstep(-3.,1.6,p.x))*.201-.165*smoothstep(2.,4.94,p.x));
  float ribs=pow(abs(cos(ang*72.+.2)),28.);
  vec3 belly=mix(vec3(.285,.683,.875),vec3(.83,1.,1.),lit*.77);
  belly*=1.-.39*ribs*smoothstep(-.76,1.2,p.x);
  body=mix(body,belly,lower);
  float seam=abs(ang-.34-.161*smoothstep(2.,4.94,p.x));
  body=mix(body,deep,smoothstep(1.64,2.19,p.x)*(1.-smoothstep(.003,.013,seam)));
 }else if(type<2.5){
  body=mix(body,vec3(.24,.82,1.),.48*(1.-lit)+.44*smoothstep(.84,1.,uv.x));
 }else if(type>3.5){
  body=type>4.5?vec3(1.,.72,.25):vec3(.01,.018,.04);
 }
 float sparkle=0.;
 vec2 q=uv*vec2(98.,67.);
 float k=rnd(floor(q));
 vec2 pt=fract(q)-.5;
 sparkle=(1.-smoothstep(.028,.208,length(pt)))*step(.888,k)*(.77+.23*sin(3.*clock+91.*k));
 vec3 col=body+sparkle*vec3(.94,.88,.48)+pow(rim,2.1)*vec3(.15,.79,1.)+.29*pow(rim,9.);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`
function creature() {
  const pos = [],
    uv = [],
    idx = [],
    part = []
  function grid(m, n, id, fn, invert = false) {
    const base = part.length
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= m; i++) {
        pos.push(...fn(i / m, j / n).toArray())
        uv.push(i / m, j / n)
        part.push(id)
        const k = base + j * (m + 1) + i
        if (i && j)
          idx.push(
            ...(invert
              ? [k - m - 2, k - 1, k, k, k - m - 1, k - m - 2]
              : [k - m - 2, k - m - 1, k, k, k - 1, k - m - 2]),
          )
      }
  }
  grid(116, 76, 0, (u, v) => point(interp(profile, u * (profile.length - 1)), v * tau), true)
  // Two swept, notched flukes
  const fluke = [
    [-5.2, 0.055, 0, 0.5, 0.12],
    [-5.385, 0.061, 0.45, 0.735, 0.143],
    [-5.47, 0.129, 1.05, 0.667, 0.132],
    [-5.64, 0.312, 1.64, 0.49, 0.114],
    [-5.89, 0.5, 2.14, 0.307, 0.075],
    [-6.21, 0.62, 2.5, 0.108, 0.031],
    [-6.43, 0.634, 2.62, 0.008, 0.01],
  ]
  const fin = [
    [1.53, -0.37, 0.87, 0.37, 0.143],
    [1.41, -0.52, 1.23, 0.445, 0.13],
    [1.14, -0.825, 1.59, 0.476, 0.13],
    [0.68, -1.15, 2.13, 0.453, 0.116],
    [0.29, -1.34, 2.61, 0.38, 0.086],
    [-0.185, -1.45, 3.02, 0.27, 0.063],
    [-0.74, -1.47, 3.38, 0.16, 0.041],
    [-1.18, -1.403, 3.518, 0.014, 0.012],
  ]
  for (const sign of [-1, 1]) {
    for (const [list, type] of [
      [fluke, 1],
      [fin, 2],
    ])
      grid(
        45,
        24,
        type,
        (u, v) => {
          const [x, y, z, w, h] = interp(list, u * (list.length - 1))
          return V(x + w * cos(tau * v), y + h * sin(tau * v), z * sign)
        },
        sign === 1,
      )
    function sphere(p, w, h, d, type) {
      grid(14, 12, type, (u, v) =>
        V(
          p.x + w * cos(u * tau) * sin(v * PI),
          p.y + h * cos(v * PI),
          p.z + d * sin(u * tau) * sin(v * PI),
        ),
      )
    }
    sphere(V(1.984, -0.252, 1.099 * sign), 0.158, 0.109, 0.048, 4)
    sphere(V(2.013, -0.246, 1.137 * sign), 0.062, 0.059, 0.028, 5)
    for (let i = 0; i < 10; i++) {
      const p = interp(profile, 12 + i * 0.54)
      sphere(point(p, sign * (0.84 + 0.2 * sin(i * 3.89))), 0.054, 0.055, 0.053, 3)
    }
  }
  grid(18, 12, 3, (u, v) => {
    const [x, y, w, b] = interp(
      [
        [-1.76, 0.81, 0.76, 0.128],
        [-1.85, 1.02, 0.45, 0.15],
        [-1.96, 1.24, 0.24, 0.08],
        [-2.22, 1.41, 0.09, 0.022],
        [-2.36, 1.46, 0.005, 0.005],
      ],
      u * 4,
    )
    return V(x + w * cos(tau * v), y, b * sin(tau * v))
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('part', new T.Float32BufferAttribute(part, 1))
  g.setIndex(idx)
  g.computeVertexNormals()
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: skinVertex,
    fragmentShader: skinFragment,
  })
  return new T.Mesh(g, mat)
}
export function skySwimmer(scene) {
  const whale = creature()
  scene.add(whale)
  whale.frustumCulled = false
  const dust = 1900,
    geo = new T.BufferGeometry(),
    stars = new Float32Array(dust * 3),
    cols = new Float32Array(dust * 3),
    r = random(907)
  const seeds = Array.from({ length: dust }, () => [r(), r(0, tau), r(0.1, 1.15), r()])
  geo.setAttribute('position', new T.BufferAttribute(stars, 3))
  geo.setAttribute('color', new T.BufferAttribute(cols, 3))
  const trail = new T.Points(
    geo,
    new T.PointsMaterial({
      size: 0.24,
      map: glow(),
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(trail)
  trail.frustumCulled = false
  const position = (t, v) => {
    const a = (t - 7.6) * 0.145
    return v.set(sin(a) * 21, 15.2 + 2.1 * sin(a * 2) - 18 * (1 - smooth(0, 6.25, t)), -cos(a) * 17)
  }
  const p = V(),
    q = V()
  return (time) => {
    whale.visible = trail.visible = time > 0
    if (time <= 0) return
    const t = time
    const size = 2.04
    whale.material.uniforms.clock.value = t
    whale.scale.setScalar(size)
    position(t, whale.position)
    const tangent = position(t + 0.021, q)
      .sub(position(t - 0.021, p))
      .normalize()
    whale.rotation.set(
      0.28 * sin(0.52 * t) + 0.23,
      -Math.atan2(tangent.z, tangent.x),
      Math.asin(tangent.y),
      'YZX',
    )
    for (let i = 0; i < dust; i++) {
      const [age, a, d, tint] = seeds[i],
        u = (age + t * 0.176) % 1
      position(t - 2 - u * 6.4, p)
      const w = (1.4 + u * 3.73) * d
      stars[i * 3] = p.x + cos(a + t * 0.4) * w
      stars[i * 3 + 1] = p.y + w * sin(a + t * 0.48) - u * u * 2.3
      stars[i * 3 + 2] = p.z + w * sin(a * 0.71)
      const value = (0.58 + 0.42 * cos(6 * t + a * 6)) * (1 - u) * 1.27
      cols[i * 3] = value * (tint < 0.3 ? 1 : 0.19)
      cols[i * 3 + 1] = value * 0.85
      cols[i * 3 + 2] = value * (tint < 0.3 ? 0.38 : 1)
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true
  }
}
