import { createView, orbitTarget } from './view.js'
import { unit, radius } from './surface.js'
import { clamp, lerp, smooth } from './grid.js'
import { $, file } from './ui.js'

export const shades = {
  raise: '#ffd18b',
  sink: '#8ab9ff',
  rain: '#86e1ff',
  forest: '#87e0a2',
  settle: '#ffe2aa',
  comet: '#ff8d73',
}
const reach = { raise: 2.7, sink: 2.7, rain: 3.15, forest: 2.85, settle: 1.9, comet: 3.35 }
const home = { yaw: 0, pitch: 0.17, d: 37, tilt: 0, anchor: 10.4 }
const shortest = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export function orbit(canvas, select, blur) {
  const view = createView(canvas)
  let line,
    width,
    height,
    dirty = true,
    hover = null,
    pending = null,
    auto = true,
    layer = 0,
    brush = null
  let focus = null,
    motion = null,
    elapsed = 0
  const pins = [],
    camera = { ...home },
    target = { ...home }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    const s = Math.min(devicePixelRatio || 1, 1.8, Math.sqrt(2250000 / (width * height)))
    view.resize(2 * Math.round((width * s) / 2), Math.round(height * s))
    dirty = true
  }
  const far = () => (line?.a ? 46 : home.d)
  function set(world) {
    line = world
    view.reset(line.grid, line.faces)
    if (line.a) view.twin(line.grid, line.faces)
    resize()
    auto = !line.a
    focus = motion = pending = hover = null
    Object.assign(target, home, { d: far() })
    Object.assign(camera, target)
  }
  function wide(recenter = false) {
    focus = motion = null
    auto = recenter && !line.a
    if (line.a) view.twin(line.grid, line.faces)
    if (recenter) Object.assign(target, home, { yaw: camera.yaw + shortest(-camera.yaw) })
    target.tilt = 0
    target.d = far()
    target.anchor = 10.4
    dirty = true
  }
  function aim(id, close = false) {
    auto = false
    const g = line.grid[id],
      point = orbitTarget(g)
    const arc = shortest(point.yaw - camera.yaw)
    Object.assign(target, point, { yaw: camera.yaw + arc, d: far(), tilt: 0, anchor: 10.4 })
    focus = close ? id : null
    if (close) {
      const anchor = radius(line.now.state.height[id]) + 0.31
      Object.assign(target, { d: anchor + 4, tilt: 1.04, anchor })
    }
    motion = {
      start: { ...camera },
      duration: close ? 1.72 : 0.88,
      t: 0,
      lift: close && camera.d < 26 ? Math.min(19, Math.hypot(arc, target.pitch - camera.pitch) * 36) : 0,
    }
  }
  function navigate(dt) {
    if (auto && elapsed > 3 && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      target.yaw += dt * 0.016
    if (motion) {
      motion.t += dt
      const { start, duration, lift, t } = motion
      const progress = clamp(t / duration)
      const mix = smooth(0, 1, progress)
      for (const k in camera) {
        const v = k === 'tilt' && focus !== null ? smooth(0.52, 1, progress) : mix
        camera[k] = lerp(start[k], target[k], v)
      }
      const mid = Math.sin(progress * Math.PI)
      camera.d += lift * mid
      camera.tilt *= 1 - mid * clamp(lift / 15)
      if (progress === 1) motion = null
    } else {
      for (const k in camera) camera[k] = lerp(camera[k], target[k], 1 - Math.exp(-dt * 10.5))
    }
    $('#reset').hidden = focus !== null || Math.abs(target.d - far()) < 1.5
  }
  function pick(x, y) {
    const side = +((line.a && x >= width / 2) || 0)
    const local = (x / width) * (line.a ? 2 : 1) - side
    const hit = view.worlds[side]?.pick(2 * local - 1, 1 - (y / height) * 2)
    return hit ? { cell: hit.id, ref: !!line.a && !side } : null
  }
  function updatePins() {
    const visible = []
    if (!line.a && !brush && focus === null && !motion) {
      const small = width < 740
      const points = line.now.state.towns
        .map((t) => ({ ...view.worlds[0].project(t.cell, 0.22), t }))
        .filter((p) => p.visible)
      points.sort((a, b) => b.t.pop - a.t.pop || b.weight - a.weight)
      for (const p of points) {
        const x = width * p.x,
          y = height * p.y
        if (
          p.weight < 0.36 ||
          x < (small ? 33 : width * 0.2) ||
          x > width - (small ? 33 : width * 0.133) ||
          y < (small ? 218 : 152) ||
          y > height - (small ? 132 : 52)
        )
          continue
        if (visible.some((q) => Math.abs(q.x - x) < 92 && Math.abs(q.y - y) < 73)) continue
        visible.push({ x, y, t: p.t })
        if (visible.length >= (small ? 1 : 2)) break
      }
    }
    while (pins.length > visible.length) pins.pop().remove()
    visible.forEach(({ x, y, t }, i) => {
      if (!pins[i]) {
        const el = document.createElement('button')
        el.className = 'pin'
        el.append(document.createElement('span'))
        $('#labels').append(el)
        pins.push(el)
        el.onclick = () => select(+el.dataset.cell, false)
      }
      const el = pins[i]
      if (el.dataset.cell != t.cell || el.firstChild.textContent !== t.name) {
        el.dataset.cell = t.cell
        el.firstChild.textContent = t.name
        el.setAttribute('aria-label', '走近' + t.name)
      }
      el.style.left = x + 'px'
      el.style.top = y + 'px'
    })
  }
  function render(event = null, clean = false) {
    // Enlarge the vertical field of view in a narrow viewport. For closeups keep the horizon in shot.
    const aspect = width / height / (line.a ? 2 : 1)
    const minRatio = line.a ? 1.01 : 1.09
    const factor = Math.max(1, minRatio / aspect)
    const cam = {
      ...camera,
      layer,
      fov:
        (360 / Math.PI) *
        Math.atan(
          Math.tan((43 * Math.PI) / 360) * lerp(Math.min(1.22, factor), factor, smooth(15, 32, camera.d)),
        ),
    }
    const b = { ...cam, event }
    if (hover !== null && brush && !clean) {
      b.brush = reach[brush] * Math.sqrt(14.51 / line.grid.length)
      b.hover = unit(line.grid[hover])
      b.ink = shades[brush]
    }
    const frames = [{ ...line.now, dirty, view: b }]
    if (line.a) frames.unshift({ ...line.base, dirty, view: cam })
    view.render(elapsed, frames)
    dirty = false
  }
  function frame(dt, event) {
    elapsed += dt
    navigate(dt)
    if (pending) {
      const hit = pick(...pending)
      pending = null
      hover = hit && !hit.ref ? hit.cell : null
    }
    render(event)
    updatePins()
  }
  function photo(label, event) {
    const s = Math.min(3200 / width, 2400 / height)
    view.resize(2 * Math.round((width * s) / 2), Math.round(height * s))
    try {
      render(event, true)
      canvas.toBlob((blob) => {
        if (blob) file(blob, label + '.png')
      }, 'image/png')
    } finally {
      resize()
    }
  }
  const fingers = new Map()
  let moved, start
  const span = () => {
    const [a, b] = fingers.values()
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  function manual() {
    auto = false
    motion = null
    if (focus !== null) {
      blur()
      target.d = Math.max(camera.d, 16)
      target.pitch = camera.pitch
      target.yaw = camera.yaw
    }
  }
  function zoom(factor) {
    manual()
    target.d = clamp(target.d * factor, 13.2, 69)
    hover = null
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    auto = false
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    start = { x: e.clientX, y: e.clientY }
    moved = fingers.size > 1
    hover = pending = null
  }
  canvas.onpointermove = (e) => {
    const item = fingers.get(e.pointerId),
      x = e.clientX,
      y = e.clientY
    if (!item) {
      if (brush && fingers.size === 0) pending = [x, y]
      return
    }
    const dx = x - item.x,
      dy = y - item.y
    if (fingers.size === 2) {
      const a = span()
      item.x = x
      item.y = y
      zoom((a + 1) / (span() + 1))
      return
    }
    if (!moved && Math.hypot(x - start.x, y - start.y) < 4) return
    moved = true
    manual()
    const speed = ((camera.d - 9) / Math.max(300, Math.min(height, width / (line.a ? 2 : 1)))) * 0.113
    target.yaw += dx * speed
    target.pitch = clamp(target.pitch + dy * speed, -1.56, 1.56)
    item.x = x
    item.y = y
  }
  canvas.onpointerup = (e) => {
    if (!fingers.delete(e.pointerId) || moved) return
    const hit = pick(e.clientX, e.clientY)
    if (hit) select(hit.cell, hit.ref)
  }
  canvas.onpointercancel = (e) => fingers.delete(e.pointerId)
  canvas.onpointerleave = () => {
    hover = pending = null
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 0.07 : e.ctrlKey ? 0.012 : 0.0018), -0.3, 0.3)))
  }
  return {
    projector: view,
    project: (cell) => view.worlds[0].project(cell),
    set,
    resize,
    wide,
    aim,
    photo,
    frame,
    set layer(v) {
      layer = v
    },
    set brush(v) {
      brush = v
      hover = pending = null
      auto = false
    },
    get zoom() {
      return clamp((far() - camera.d) / 21)
    },
    change() {
      dirty = true
    },
  }
}
