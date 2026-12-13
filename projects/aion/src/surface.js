import * as T from 'three'
import { hash, smooth, lerp, random } from './grid.js'
const { max, abs, hypot } = Math
const V = (...a) => new T.Vector3(...a)
export const radius = (h) => 10 + 1.45 * max(0, h)
export const unit = (p) => V(p.x, p.y, p.z)
export function nearest(grid, dir) {
  let best = -Infinity,
    idx = 0
  for (let i = 0; i < grid.length; i++) {
    const v = grid[i],
      score = v.x * dir.x + v.y * dir.y + v.z * dir.z
    if (score > best) {
      best = score
      idx = i
    }
  }
  return idx
}
function surfaceData(grid, faces, n = 5) {
  const N = (faces.length * (n + 1) * (n + 2)) / 2
  const dirs = new Float32Array(3 * N),
    noise = new Float32Array(N),
    weights = new Float32Array(3 * N),
    tri = new Uint16Array(3 * N),
    indices = []
  let j = 0
  for (const [a, b, c] of faces) {
    const A = grid[a],
      B = grid[b],
      C = grid[c]
    for (let y = 0; y <= n; y++)
      for (let x = 0; x <= n - y; x++) {
        const i = j * 3
        let u = x / n,
          v = y / n,
          w = 1 - u - v
        if (x && y && x + y < n) {
          u += ((hash(j, 83) - 0.5) * 0.48) / n
          v += ((hash(j, 58) - 0.5) * 0.48) / n
          w = 1 - u - v
        }
        const X = A.x * w + B.x * u + C.x * v,
          Y = A.y * w + B.y * u + C.y * v,
          Z = A.z * w + B.z * u + C.z * v
        const len = hypot(X, Y, Z)
        dirs[i] = X / len
        dirs[i + 1] = Y / len
        dirs[i + 2] = Z / len
        weights[i] = w
        weights[i + 1] = u
        weights[i + 2] = v
        tri[i] = a
        tri[i + 1] = b
        tri[i + 2] = c
        const key = (Math.round(X * 5000) * 317 + Math.round(Y * 5000) * 317 * 317 + Math.round(Z * 5000)) | 0
        noise[j] = hash(key, 641) * 2 - 1
        if (y) {
          const p = j - (n - y + 2)
          indices.push(p, p + 1, j)
          if (x > 0) indices.push(p, j, j - 1)
        }
        j++
      }
  }
  return { N, dirs, noise, weights, tri, indices }
}
const materialSource = `
varying vec3 info,local,world;
uniform float clock;
uniform vec3 key;
uniform vec3 hover;
uniform float brush;
uniform vec3 ink;
uniform float layer;
float hash3(vec3 p){
 p=fract(p*.1031);
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float valueNoise(vec3 p){
 vec3 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
 vec2 e=vec2(1.,0.);
 return mix(
  mix(mix(hash3(p),hash3(p+e.xyy),f.x),mix(hash3(p+e.yxy),hash3(p+e.xxy),f.x),f.y),
  mix(mix(hash3(p+e.yyx),hash3(p+e.xyx),f.x),mix(hash3(p+e.yxx),hash3(p+e.xxx),f.x),f.y),f.z);
}
`
const paint = `
 vec3 q=normalize(local);
 vec3 eye=normalize(cameraPosition-world);
 float h=info.x, forest=info.y, wet=info.z;
 float pole=abs(q.y);
 float day=dot(q,key);
 vec3 normalWorld=normalize(mat3(modelMatrix)*q);
 float fres=1.-max(0.,dot(normalWorld,eye));
 float light=smoothstep(-.16,.38,day);
 float vapor=valueNoise(local*2.8);
 float fine=valueNoise(local*12.);
 vec3 lit=outgoingLight;
 // Sculpted peaks, snow and a narrow ribbon of pale sand.
 float ice=smoothstep(.578,.728,h+.21*pow(pole,3.)+.12*(fine-.5));
 float bare=smoothstep(.33,.69,h+.11*(vapor-.5));
 float green=smoothstep(.11,.74,wet*.53+forest*.58+.13*(vapor-.5));
 vec3 jungle=mix(vec3(.16,.43,.105),vec3(.018,.225,.105),forest);
 vec3 grass=mix(vec3(.65,.37,.135),jungle,green);
 vec3 land=mix(grass,mix(vec3(.093,.145,.173),vec3(.36,.295,.25),vapor),bare);
 land=mix(vec3(.85,.586,.326),land,smoothstep(.0,.087,h));
 land=mix(land,vec3(.91,.977,1.),ice);
 land=mix(land,vec3(.72,.915,.994),smoothstep(.856,.973,pole+.067*(vapor-.5)));
 land*=.81+.19*fine+.24*vapor;
 vec3 ground=land*lit*vec3(1.13,1.14,1.12);
 if(h<.01){
  float d=-h;
  float wave=valueNoise(local*vec3(4.,12.,8.)+vec3(clock*.44,clock*.79,-clock*.36));
  float ripple=valueNoise(local*vec3(14.,27.,22.)+clock*vec3(.76,-.46,.21))-.5;
  vec3 shallow=mix(vec3(.036,.512,.56),vec3(.009,.213,.321),smoothstep(.0,.192,d));
  vec3 water=mix(shallow,vec3(.008,.041,.118),smoothstep(.072,.67,d+.125*(vapor-.5)));
  float coral=1.-smoothstep(.025,.127,d);
  float surf=smoothstep(.22,.53,wave)*coral*(1.-smoothstep(.008,.02,abs(d-.018-.024*sin(clock*1.35+vapor*6.))));
  water+=surf*vec3(.64,.9,.93)*.33;
  water*=.89+.08*fine+.081*vapor+.14*wave;
  vec3 dir=normalize(mat3(modelMatrix)*key);
  float spec=max(.0,dot(normalize(dir+eye),normalize(normalWorld+vec3(.063*ripple,.074*(wave-.5),.041*ripple))));
  vec3 tint=vec3(1.,.855,.66)*(.23*pow(spec,23.)+1.26*pow(spec,243.)+.64*pow(spec,670.));
  water=mix(water,vec3(.46,.71,.89),smoothstep(.903,.978,pole+.073*(vapor-.5)));
  water*=mix(vec3(.065,.112,.218),(.61+.53*day)*vec3(.98,1.,1.07),light);
  water+=light*tint;
  ground=mix(water,ground,smoothstep(-.006,.009,h));
 }
 if(layer>.5){
   float field=layer<1.5?forest:wet;
   vec3 thematic=layer<1.5?mix(vec3(.52,.18,.05),vec3(.012,.94,.32),field):mix(vec3(.62,.09,.03),vec3(.04,.52,1.),field);
   if(h>.0)ground=mix(ground,thematic*(lit*.63+.49),.85);
   else ground*=.26;
   ground+=.05*vec3(.7,1.,.91)*(1.-smoothstep(.008,.03,abs(fract(h*12.)-.5)));
 }
 ground+=vec3(.025,.32,.68)*pow(fres,3.)*(.37+.91*light);
 ground+=vec3(.057,.41,.88)*pow(fres,7.)*(.57+.67*light);
 if(brush>0.){
  float s=length(q-hover)/brush;
  float ring=1.-smoothstep(.008,.058,abs(s-.99));
  float fill=1.-smoothstep(.85,1.,s);
  ground=mix(ground,ink,.13*fill);
  ground+=ink*(ring*1.22+.22*fill*pow(s,3.));
 }
 outgoingLight=ground;
`
function createSurface(uniforms) {
  const mat = new T.MeshLambertMaterial({ flatShading: true })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'attribute vec3 climate;varying vec3 info,local,world;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n info=climate;local=position;world=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'uniform mat4 modelMatrix;\n' +
      materialSource +
      shader.fragmentShader.replace('#include <opaque_fragment>', paint + '\n#include <opaque_fragment>')
  }
  return mat
}
export function globe(group, grid, faces) {
  const { N, dirs, noise, weights, tri, indices } = surfaceData(grid, faces)
  const geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(3 * N), 3)
  const props = new T.BufferAttribute(new Float32Array(3 * N), 3)
  geo.setAttribute('position', positions)
  geo.setAttribute('normal', new T.BufferAttribute(dirs, 3))
  geo.setAttribute('climate', props)
  geo.setIndex(indices)
  geo.boundingSphere = new T.Sphere(V(), 12)
  const uniforms = {
    clock: { value: 0 },
    key: { value: V() },
    brush: { value: 0 },
    hover: { value: V() },
    ink: { value: new T.Color('#ffd477') },
    layer: { value: 0 },
  }
  const mesh = new T.Mesh(geo, createSurface(uniforms))
  mesh.receiveShadow = mesh.castShadow = true
  group.add(mesh)
  const forest = groves(group, grid, faces)
  const towns = new Uint8Array(grid.length),
    heights = new Float32Array(grid.length),
    heightsInit = new Float32Array(grid.length)
  let first = true
  function sync(state) {
    const { height, forest: green, water } = state
    towns.fill(0)
    for (const t of state.towns) towns[t.cell] = 1
    let changed = first
    first = false
    for (let i = 0; i < grid.length; i++) {
      if (heights[i] !== height[i] || heightsInit[i] !== towns[i]) changed = true
      heights[i] = height[i]
      heightsInit[i] = towns[i]
    }
    const p = positions.array,
      info = props.array
    for (let j = 0; j < N; j++) {
      const i = 3 * j,
        a = tri[i],
        b = tri[i + 1],
        c = tri[i + 2],
        u = weights[i],
        v = weights[i + 1],
        w = weights[i + 2]
      if (changed) {
        let h = height[a] * u + height[b] * v + height[c] * w
        const sharp = (0.018 + 0.124 * smooth(0.19, 0.77, h)) * noise[j]
        h += sharp
        if (towns[a]) h = lerp(h, height[a], smooth(0.33, 0.8, u) * 0.9)
        if (towns[b]) h = lerp(h, height[b], smooth(0.33, 0.8, v) * 0.9)
        if (towns[c]) h = lerp(h, height[c], smooth(0.33, 0.8, w) * 0.9)
        const r = radius(h)
        p[i] = dirs[i] * r
        p[i + 1] = dirs[i + 1] * r
        p[i + 2] = dirs[i + 2] * r
        info[i] = h
      }
      info[i + 1] = green[a] * u + green[b] * v + green[c] * w
      info[i + 2] = water[a] * u + water[b] * v + water[c] * w
    }
    if (changed) positions.needsUpdate = true
    props.needsUpdate = true
    forest(state, towns)
  }
  return { mesh, sync, uniforms }
}
function groves(group, grid, faces) {
  const R = random(9236),
    candidates = []
  const color = new T.Color()
  const base = new T.CylinderGeometry(0.025, 0.42, 1, 6, 1, false)
  base.translate(0, 0.36, 0)
  const colors = []
  for (let i = 0; i < base.attributes.position.count; i++) {
    const v = base.attributes.position.getY(i)
    const f = 0.77 + v * 0.43
    colors.push(f, f, f * 1.15)
  }
  base.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  for (const [a, b, c] of faces) {
    for (let j = 0; j < 10; j++) {
      let u = R(),
        v = R()
      if (u + v > 1) {
        u = 1 - u
        v = 1 - v
      }
      const w = 1 - u - v
      const p = unit(grid[a])
        .multiplyScalar(u)
        .addScaledVector(grid[b], v)
        .addScaledVector(grid[c], w)
        .normalize()
      const colorIndex = R(),
        tint =
          colorIndex < 0.38 ? 0x09563d : colorIndex < 0.71 ? 0x197744 : colorIndex < 0.9 ? 0x4f963d : 0x9eb83a
      const matrix = new T.Matrix4().makeRotationFromQuaternion(
        new T.Quaternion().setFromUnitVectors(V(0, 1, 0), p),
      )
      const scale = (0.121 + R() * 0.218) * (1 - 0.39 * abs(p.y))
      matrix.scale(V(0.81 * scale, 1.36 * scale, 0.78 * scale))
      candidates.push({
        a,
        b,
        c,
        u,
        v,
        w,
        p,
        matrix: matrix.elements,
        color: color
          .set(tint)
          .multiplyScalar(0.83 + R() * 0.5)
          .toArray(),
        cut: R(),
      })
    }
  }
  const tree = new T.InstancedMesh(
    base,
    new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    candidates.length,
  )
  tree.frustumCulled = false
  tree.receiveShadow = tree.castShadow = true
  group.add(tree)
  tree.setColorAt(0, color)
  tree.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return ({ height, forest }, towns) => {
    let n = 0
    const transforms = tree.instanceMatrix.array,
      colors = tree.instanceColor.array
    for (const { a, b, c, u, v, w, p, matrix, color, cut } of candidates) {
      if ((towns[a] && u > 0.25) || (towns[b] && v > 0.25) || (towns[c] && w > 0.25)) continue
      const h = height[a] * u + height[b] * v + height[c] * w
      if (
        h < 0.063 ||
        h > 0.54 ||
        abs(p.y) > 0.91 ||
        forest[a] * u + forest[b] * v + forest[c] * w < cut * 0.89 + 0.044
      )
        continue
      const r = radius(h) - 0.012
      const k = n * 16
      transforms.set(matrix, k)
      transforms[k + 12] = p.x * r
      transforms[k + 13] = p.y * r
      transforms[k + 14] = p.z * r
      colors.set(color, n * 3)
      n++
    }
    tree.count = n
    tree.instanceMatrix.needsUpdate = tree.instanceColor.needsUpdate = true
  }
}
