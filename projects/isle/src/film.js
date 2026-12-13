import { createWorld } from './world.js'
import { createDirector } from './director.js'
const world = createWorld(document.createElement('canvas'))
const frame = document.createElement('canvas')
const director = createDirector(world, frame)
director.setup(1920)
window.setup = director.setup
window.take = (t) => {
  director.draw(t)
  return frame.toDataURL('image/jpeg', 0.964).split(',')[1]
}
