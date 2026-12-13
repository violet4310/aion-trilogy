import { effects } from './effects.js'
import * as T from 'three'
import { globe, nearest, unit, radius } from './surface.js'
import { background, cosmos } from './cosmos.js'
import { createCities } from './cities.js'
import { clamp } from './grid.js'
const V = (...a) => new T.Vector3(...a)
export function orbitTarget(p) {
  return { yaw: -Math.atan2(p.x, p.z), pitch: Math.asin(clamp(p.y, -1, 1)) }
}
function makeWorld(grid, faces) {
  const scene = new T.Scene(),
    planet = new T.Group()
  const camera = new T.PerspectiveCamera(43, 1, 0.04, 290)
  const sky = new T.HemisphereLight(0xaccfff, 0x8391c6, 0.82)
  const sun = new T.DirectionalLight(0xffead0, 2.43),
    rim = new T.DirectionalLight(0x7bd8ff, 0.63)
  sun.position.set(-0.68, 0.67, 0.557).normalize().multiplyScalar(28)
  rim.position.set(1, 0.32, -1.13)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 9, far: 52 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(2048)
  sun.shadow.bias = -0.00023
  sun.shadow.normalBias = 0.013
  scene.add(planet, sun, rim, sky)
  const fx = effects(planet, grid)
  const star = sun.position.clone().normalize(),
    space = cosmos(scene, planet, star)
  const earth = globe(planet, grid, faces),
    towns = createCities(planet, grid)
  let current
  const localSun = V(),
    ray = new T.Raycaster(),
    quat = new T.Quaternion()
  function sync(state, routes) {
    current = state
    earth.sync(state)
    towns.sync(state, routes)
  }
  function update(t, view, w, h) {
    const { yaw, pitch, d, fov = 43, tilt = 0, layer = 0 } = view
    camera.aspect = w / h
    camera.fov = fov
    const anchor = view.anchor ?? 10.4
    camera.position.set(0, -(d - anchor) * Math.sin(tilt), anchor + (d - anchor) * Math.cos(tilt))
    fx(view.event)
    camera.rotation.x = tilt
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    planet.rotation.set(pitch, yaw, 0, 'XYZ')
    planet.updateMatrixWorld()
    localSun.copy(star).applyQuaternion(quat.copy(planet.quaternion).invert())
    towns.update(t, localSun)
    space(t, d, layer ? 0.12 : 1)
    const u = earth.uniforms
    u.key.value.copy(localSun)
    u.clock.value = t
    u.layer.value = layer
    u.brush.value = view.brush || 0
    if (view.hover) u.hover.value.copy(view.hover)
    if (view.ink) u.ink.value.set(view.ink)
  }
  function pick(x, y) {
    ray.setFromCamera({ x, y }, camera)
    const hit = ray.intersectObject(earth.mesh, false)[0]
    if (!hit) return null
    const dir = planet.worldToLocal(hit.point.clone()).normalize()
    return { dir, id: nearest(grid, dir), point: hit.point }
  }
  function project(cell, extra = 0) {
    const v = unit(grid[cell])
      .multiplyScalar(radius(current.height[cell]) + extra)
      .applyQuaternion(planet.quaternion)
    const dot = v.clone().normalize().dot(camera.position.clone().sub(v).normalize())
    v.project(camera)
    return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, visible: dot > 0.21 && v.z < 1, weight: dot }
  }
  function dispose() {
    towns.dispose()
    scene.traverse((obj) => {
      obj.geometry?.dispose()
      obj.material?.map?.dispose()
      if (obj.material) obj.material.dispose()
      if (obj.isInstancedMesh) obj.dispose()
    })
    sun.shadow.dispose()
  }
  return { scene, camera, planet, earth, sync, update, pick, project, dispose }
}
function optics() {
  const root = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = { source: { value: null }, glow: { value: 0.66 } }
  const mat = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: 'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position,1.);}',
    fragmentShader: `
   uniform sampler2D source;uniform float glow;varying vec2 coord;
   void main(){
    vec2 v=coord;
    vec3 core=textureLod(source,v,0.).rgb;
    vec3 a=textureLod(source,v,2.3).rgb;
    vec3 b=textureLod(source,v,3.8).rgb;
    vec3 c=textureLod(source,v,5.3).rgb;
    core+=glow*(max(vec3(0.),a-.41)*.52+max(vec3(0.),b-.22)*.33+c*.114);
    core=pow(max(core,vec3(.0)),vec3(1.021,1.014,1.0));
    gl_FragColor=vec4(core,1.);
    #include <colorspace_fragment>
   }`,
  })
  root.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat))
  return (renderer, texture) => {
    uniforms.source.value = texture
    renderer.render(root, cam)
  }
}
export function createView(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const sky = background(renderer),
    post = optics()
  const rt = new T.WebGLRenderTarget(1, 1, {
    samples: 4,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  rt.texture.colorSpace = T.SRGBColorSpace
  let worlds = [],
    width,
    height,
    layout
  function resize(w, h) {
    width = Math.round(w)
    height = Math.round(h)
    renderer.setSize(width, height, false)
  }
  function reset(grid, faces) {
    // All presets share the sphere's directions. Only the state carries terrain
    // height and climate. Reuse this topology across films, seeds and branches.
    if (
      layout?.length === grid.length &&
      grid.every(({ x, y, z }, i) => x === layout[i].x && y === layout[i].y && z === layout[i].z)
    )
      return worlds
    layout = grid
    for (const w of worlds) w.dispose()
    worlds = [makeWorld(grid, faces)]
    return worlds
  }
  function render(t, frames) {
    const n = frames.length,
      viewport = Math.floor(width / n)
    rt.setSize(viewport, height)
    sky.resize(viewport, height)
    renderer.setViewport(0, 0, width, height)
    renderer.clear()
    for (let i = 0; i < n; i++) {
      const { view, state, routes, dirty } = frames[i]
      if (!worlds[i]) throw new Error('Missing globe')
      const w = worlds[i]
      if (dirty) w.sync(state, routes)
      w.scene.background = sky.texture
      w.update(t, view, viewport, height)
      renderer.setRenderTarget(rt)
      renderer.clear()
      renderer.render(w.scene, w.camera)
      renderer.setRenderTarget(null)
      renderer.setViewport(i * viewport, 0, viewport, height)
      post(renderer, rt.texture)
    }
  }
  function twin(grid, faces) {
    if (worlds.length < 2) worlds.push(makeWorld(grid, faces))
  }
  return {
    renderer,
    reset,
    twin,
    render,
    resize,
    get worlds() {
      return worlds
    },
  }
}
