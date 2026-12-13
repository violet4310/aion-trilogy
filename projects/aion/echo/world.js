import { createBoats } from './boats.js'
import { skySwimmer } from './whale.js'
import { makeLens } from './lens.js'
import { createAir } from './air.js'
import * as T from 'three'
import { V, cos, sin } from './model.js'
import { createVillage } from './village.js'
import { createRail } from './rail.js'
import { createLand } from './land.js'
import { horizon } from './horizon.js'

export function createWorld(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.064, 270)
  const land = createLand(scene),
    sky = horizon(scene, land),
    village = createVillage(scene),
    rail = createRail(scene),
    boats = createBoats(scene),
    air = createAir(scene),
    lens = makeLens(renderer, camera),
    whale = skySwimmer(scene)
  function resize(w, h, ratio = 1) {
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  function render(t, dt, state, pose) {
    sky(t, state)
    air(t, state)
    whale(state.flight || 0)
    const lights = Math.min(1, state.night + 0.64 * state.sunset + 0.45 * state.rain)
    boats.update(state.boatTime ?? t, lights, dt)
    village.update(t, lights, dt, state.tilt)
    rail.update(t, lights, dt)
    const { pos, target, fov } = pose()
    camera.position.copy(pos)
    camera.lookAt(target)
    camera.fov = fov
    camera.updateProjectionMatrix()
    lens(scene, pos.distanceTo(target), state)
  }
  return { render, resize, rail, camera, scene, renderer }
}
export function orbit(a = 0.315, b = 0.335, d = 27, look = V(0, 3.65, 0), fov = 39) {
  return { pos: V(d * sin(a) * cos(b), d * sin(b), d * cos(a) * cos(b)).add(look), target: look, fov }
}
