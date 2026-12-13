import * as T from 'three'
import { clamp, hash } from './grid.js'
import { radius } from './surface.js'

const { sin, cos, PI, max, min } = Math
const TAU = 2 * PI
const V = (x, y, z) => new T.Vector3(x, y, z)
const ivory = 0xfff4d8,
  pearl = 0xf0f7ff,
  gold = 0xfab35b,
  copper = 0xbb552f
const ink = 0x10273f,
  petrol = 0x146179,
  blue = 0x238da6,
  leaf = 0x42bb73
const amber = -1,
  cyan = -2,
  glass = -3
const finish = [0, 0xffc355, 0x75faff, 0x134057]
const still = [0, 0, 0, 0]
const skyline = [1.24, 1.56, 1.89, 2.16]
const footprint = [0.376, 0.449, 0.529, 0.613]

// A kit is one indexed mesh. Movable elements carry a pivot and an angular speed.
function kit() {
  const vertices = [],
    colors = [],
    coating = [],
    motion = [],
    index = []
  const tint = new T.Color()
  let pivot = still
  function moving(x, y, z, speed, build) {
    pivot = [x, y, z, speed]
    build()
    pivot = still
  }
  function face(c, a, b, d, e, cols = 1, rows = 1) {
    const k = vertices.length / 3
    const signal = c < 0 ? -c : 0
    tint.set(signal ? finish[signal] : c)
    for (let i = 0; i < (e ? 4 : 3); i++) {
      vertices.push(...(i === 0 ? a : i === 1 ? b : i === 2 ? d : e))
      colors.push(tint.r, tint.g, tint.b)
      coating.push(signal, i === 1 || i === 2 ? cols : 0, i > 1 ? rows : 0)
      motion.push(...pivot)
    }
    index.push(k, k + 1, k + 2)
    if (e) index.push(k, k + 2, k + 3)
  }

  // Each profile has height, radius, side finish, optional offset and turn.
  function tower(x, z, levels, count = 8, angle = 0) {
    let prev
    for (const [y, r, c, dx = 0, dz = 0, twist = 0, aspect = 1] of levels) {
      const rim = []
      for (let i = 0; i < count; i++) {
        const a = angle + twist + (i * TAU) / count
        rim.push([x + dx + r * sin(a), y, z + dz + r * aspect * cos(a)])
      }
      if (prev) {
        const cols = max(1, Math.round((r * TAU) / count / 0.035))
        const rows = max(1, Math.round((y - prev[0][1]) / 0.052))
        for (let i = 0; i < count; i++) {
          const j = (i + 1) % count
          face(c, prev[i], prev[j], rim[j], rim[i], cols, rows)
        }
      }
      prev = rim
    }
    const [y, r, c, dx = 0, dz = 0] = levels.at(-1)
    if (r > 0.001)
      for (let i = 0; i < count; i++) face(c, prev[i], prev[(i + 1) % count], [x + dx, y, z + dz])
  }
  function block(c, x, y, z, w, h, d, turn = 0) {
    const p = (i, j, k) => [
      x + (w * i * cos(turn) + d * k * sin(turn)) / 2,
      y + (h * j) / 2,
      z + (d * k * cos(turn) - w * i * sin(turn)) / 2,
    ]
    const low = [p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)]
    const high = [p(-1, 1, -1), p(1, 1, -1), p(1, 1, 1), p(-1, 1, 1)]
    face(c, ...low)
    face(c, ...high)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(c, low[i], low[j], high[j], high[i])
    }
  }
  function beam(c, a, b, r, tip = r) {
    const from = V(...a),
      to = V(...b)
    const axis = to.clone().sub(from).normalize()
    const u = axis
      .clone()
      .cross(Math.abs(axis.y) > 0.87 ? V(1, 0, 0) : V(0, 1, 0))
      .normalize()
    const v = axis.clone().cross(u)
    const corners = [u, v, u.clone().negate(), v.clone().negate()]
    const rim = (p, size) => corners.map((dir) => p.clone().addScaledVector(dir, size).toArray())
    const lower = rim(from, r),
      upper = rim(to, tip)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(c, lower[i], lower[j], upper[j], upper[i])
    }
    face(c, ...upper)
  }
  function band(x, y, z, r, width, paint, tilt = 0, n = 24) {
    const point = (i, d) => {
      const a = (i * TAU) / n,
        t = d * cos(a)
      return [x + d * sin(a), y + t * sin(tilt), z + t * cos(tilt)]
    }
    for (let i = 0; i < n; i++) {
      const col = typeof paint === 'function' ? paint(i) : paint
      if (!col) continue
      const a = point(i, r),
        b = point(i + 1, r)
      face(col, a, b, point(i + 1, r - width), point(i, r - width))
      if (tilt && width > 0.025) {
        const h = 0.017
        face(col === gold ? copper : col, a, b, [b[0], b[1] - h, b[2]], [a[0], a[1] - h, a[2]])
      }
    }
  }
  function finishMesh() {
    const g = new T.BufferGeometry()
    g.setIndex(index)
    for (const [name, values, size] of [
      ['position', vertices, 3],
      ['color', colors, 3],
      ['surface', coating, 3],
      ['rotor', motion, 4],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(values, size))
    g.computeBoundingSphere()
    return g
  }
  return { moving, face, tower, block, beam, band, finishMesh }
}

function prototype(stage, pattern) {
  const { moving, face, tower, block, beam, band, finishMesh } = kit()
  const gilded = pattern === 1
  const accent = gilded ? gold : blue
  const light = gilded ? amber : cyan
  const lots = [5, 6, 7, 8][stage]
  const height = skyline[stage]
  const base = [0.77, 0.801, 0.84, 0.865][stage]

  // Dark embedded caisson, luminous quay and thin ceramic parapet.
  tower(
    0,
    0,
    [
      [-0.92, base * 0.69],
      [-0.17, base * 0.93, ink],
      [-0.055, base * 0.98, petrol],
      [0.008, base, gold],
      [0.06, base + 0.025, ivory],
      [0.085, base + 0.025, light],
      [0.112, base, ink],
    ],
    16,
  )
  band(0, 0.115, 0, base, 0.081, ivory, 0, 32)
  band(0, 0.116, 0, base - 0.053, 0.024, (i) => (i % 4 ? gold : amber), 0, 32)
  band(0, 0.116, 0, 0.426, 0.118, petrol)
  band(0, 0.118, 0, 0.377, 0.026, (i) => (i % 3 ? ivory : cyan))
  for (let i = 0; i < lots; i++) {
    const a = (i * TAU) / lots,
      x = sin(a),
      z = cos(a)
    block(gold, 0.767 * x, 0.071, 0.767 * z, 0.17, 0.083, 0.23, a)
    block(ink, 0.867 * x, 0.083, 0.867 * z, 0.114, 0.055, 0.138, a)
    block(amber, 0.932 * x, 0.086, 0.932 * z, 0.075, 0.023, 0.014, a)
    block(pearl, 0.477 * x, 0.122, 0.477 * z, 0.064, 0.019, 0.289, a)
  }

  function wind(x, z, y, r) {
    tower(
      x,
      z,
      [
        [0.133, 0.083],
        [0.272, 0.059, accent],
        [y, 0.022, ivory],
      ],
      6,
    )
    beam(ink, [x, y, z - 0.057], [x, y, z + 0.074], 0.042)
    moving(x, y, z + 0.073, -2.8, () => {
      for (let j = 0; j < 3; j++) {
        const a = (j * TAU) / 3 + 0.27
        const edge = (l, w, h) => [x + sin(a) * l + cos(a) * w, y + cos(a) * l - sin(a) * w, z + 0.073 + h]
        const p = edge(0.015, 0, 0),
          q = edge(0.098, 0.041, 0.004)
        face(ivory, p, q, edge(r * 0.84, -0.014, 0.011), edge(r * 0.84, -0.051, 0))
        face(accent, edge(r * 0.84, -0.051, 0), edge(r * 0.84, -0.014, 0.011), edge(r, -0.043, 0.024))
      }
      beam(amber, [x, y, z + 0.056], [x, y, z + 0.123], 0.044, 0.021)
    })
  }
  function garden(x, y, z, r) {
    tower(
      x,
      z,
      [
        [y - 0.023, r],
        [y, r, ivory],
        [y + 0.014, r * 0.935, leaf],
      ],
      8,
    )
    for (let j = 0; j < 3; j++) {
      const u = x + r * 0.492 * sin(j * 2.09),
        v = z + r * 0.492 * cos(j * 2.09)
      const h = (j === 1 ? 0.97 : 0.69) * r
      tower(
        u,
        v,
        [
          [y + 0.013, r * 0.17],
          [y + h * 0.43, r * 0.25, 0x16906f],
          [y + h, 0.003, j ? 0x8bde62 : 0x43bc85],
        ],
        5,
      )
    }
  }
  function residence(x, z, y, r, index) {
    const skin = index % 2 ? pearl : ivory
    if (index % 3 === 2 && y > 0.487) {
      // Narrow balconies step back above a botanical terrace.
      const mid = 0.19 + 0.418 * (y - 0.19)
      tower(
        x,
        z,
        [
          [0.133, r],
          [0.211, r, gold],
          [mid, r * 0.87, glass],
          [mid + 0.045, r * 1.07, pearl],
          [mid + 0.069, r * 1.027, leaf],
          [mid + 0.091, r * 0.762, ivory, 0.021],
          [y, r * 0.547, glass, 0.042],
          [y + 0.026, r * 0.576, amber, 0.042],
          [y + 0.09, r * 0.312, ivory, 0.054],
          [y + 0.146, 0.016, gold, 0.061],
        ],
        6,
      )
      for (const s of [-1, 1]) {
        beam(
          skin,
          [x + 0.045, 0.232, z + r * s * 0.782],
          [x + 0.062, y + 0.046, z + r * s * 0.452],
          0.022,
          0.019,
        )
        const bx = x - r * 0.677,
          bz = z + s * 0.307 * r
        tower(
          bx,
          bz,
          [
            [mid + 0.056, 0.021],
            [mid + 0.083, 0.04, leaf],
            [mid + 0.193, 0.002, 0x91d745],
          ],
          5,
        )
      }
      return
    }
    tower(
      x,
      z,
      [
        [0.131, r],
        [0.2, r, skin],
        [0.225, r * 0.89, accent],
        [y - 0.098, r * 0.81, glass],
        [y - 0.082, r * 0.935, light],
        [y - 0.025, r * 0.935, skin],
        [y, r * 0.73, gold],
      ],
      7,
    )
    if (index % 2) garden(x, y + 0.012, z, r * 0.735)
    else {
      tower(
        x,
        z,
        [
          [y, 0.72 * r],
          [y + 0.04, 0.57 * r, pearl],
          [y + 0.096, 0.31 * r, accent],
        ],
        7,
      )
      block(amber, x, y + 0.107, z, 0.038, 0.032, 0.042)
    }
    if (y > 0.628) {
      for (let j = 0; j < 3; j++) {
        const a = (TAU * j) / 3
        beam(
          skin,
          [x + r * 0.93 * sin(a), 0.211, z + r * 0.93 * cos(a)],
          [x + r * 0.795 * sin(a), y - 0.071, z + r * 0.795 * cos(a)],
          0.026,
          0.018,
        )
      }
      beam(ink, [x * 0.45, y * 0.667, z * 0.45], [x * 0.79, y * 0.707, z * 0.79], 0.049)
      beam(amber, [x * 0.45, y * 0.667 + 0.031, z * 0.45], [x * 0.79, y * 0.707 + 0.031, z * 0.79], 0.019)
    }
  }
  function observatory(x, z, r, h) {
    tower(
      x,
      z,
      [
        [0.133, r],
        [h * 0.79, r * 0.86, glass],
        [h * 0.83, r * 0.958, amber],
        [h * 0.94, r, ivory],
        [h, r, accent],
        [h + r * 0.42, r * 0.919, pearl],
        [h + r * 0.749, r * 0.672, pearl],
        [h + r * 0.92, r * 0.41, ivory],
        [h + r, 0.19 * r, gold],
      ],
      10,
    )
    // The dark slit continues around the curved shutter.
    for (let i = 0; i < 7; i++) {
      const edge = (j, s) => [
        x + s * 0.122 * r,
        h + r * 1.048 * sin((j * PI) / 7),
        z + 1.048 * r * cos((j * PI) / 7),
      ]
      face(i === 1 ? cyan : ink, edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1))
    }
  }
  function solar(x, z, a) {
    tower(
      x,
      z,
      [
        [0.119, 0.184],
        [0.243, 0.16, ivory],
        [0.263, 0.159, accent],
      ],
      7,
    )
    const p = (i, j) => [x + i * cos(a) + j * sin(a), 0.31 + j * 0.33, z + j * cos(a) - i * sin(a)]
    face(gold, p(-0.178, -0.131), p(0.178, -0.131), p(0.178, 0.131), p(-0.178, 0.131))
    for (let i = -2; i < 2; i++)
      for (let j = -1; j < 1; j++) {
        const tile = (u, v) => {
          const s = p((i + u) * 0.084, (j + v) * 0.119)
          s[1] += 0.008
          return s
        }
        face(
          (i + j) % 2 ? petrol : 0x286ebb,
          tile(0.036, 0.046),
          tile(0.964, 0.046),
          tile(0.964, 0.954),
          tile(0.036, 0.954),
        )
      }
  }

  for (let i = 0; i < lots; i++) {
    const a = (i * TAU) / lots,
      r = 0.574 + stage * 0.027
    const x = r * sin(a),
      z = r * cos(a)
    tower(
      x,
      z,
      [
        [-0.276, 0.154],
        [0.055, 0.219, ink],
        [0.112, 0.217, gold],
        [0.151, 0.211, ivory],
      ],
      8,
    )
    if (i === 1) wind(x, z, 0.715 + stage * 0.121, 0.299)
    else if (i === 2 && stage < 2) solar(x, z, a)
    else if (i === lots - 1) observatory(x, z, 0.193, 0.333 + 0.056 * stage)
    else {
      const shape = 0.414 + 0.575 * hash(i + pattern * 8, stage + 43)
      const h = i === 0 ? 0.325 : (0.61 + 0.246 * stage) * shape + 0.117
      residence(x, z, h, 0.186 + 0.029 * sin(i), i + pattern)
    }
  }

  function halo(y, r, rate, tilt) {
    moving(0, y, 0, rate, () => {
      band(0, y, 0, r, 0.037, (i) => (i % 8 === 0 ? null : i % 8 === 1 ? cyan : gold), tilt, 40)
      band(0, y, 0, r - 0.039, 0.015, (i) => (i % 10 < 7 ? light : null), tilt, 40)
      for (let j = 0; j < 3; j++) {
        const a = ((j + 0.317) * TAU) / 3,
          x = r * sin(a),
          z = r * cos(a) * cos(tilt)
        const h = y + r * cos(a) * sin(tilt)
        tower(
          x,
          z,
          [
            [h - 0.048, 0.023],
            [h, 0.059, ink],
            [h + 0.043, 0.018, amber],
          ],
          5,
        )
      }
    })
  }
  function spire(y, h) {
    tower(
      0,
      0,
      [
        [y, 0.071],
        [y + 0.07, 0.047, gold],
        [h - 0.053, 0.018, ivory],
        [h - 0.026, 0.038, amber],
        [h, 0.001, amber],
      ],
      6,
    )
  }
  if (stage === 0) {
    if (!gilded) observatory(0, 0, 0.331, 0.626)
    else {
      tower(
        0,
        0,
        [
          [0.1, 0.309],
          [0.31, 0.343, ivory],
          [0.366, 0.288, gold],
          [0.529, 0.288, glass],
          [0.623, 0.302, ivory],
          [0.759, 0.213, blue],
          [0.827, 0.125, cyan],
          [0.901, 0.074, ivory],
        ],
        9,
      )
    }
    spire(0.896, height)
    halo(0.91, 0.312, 0.55, 0.32)
  } else {
    const crest = height - 0.24
    tower(
      0,
      0,
      [
        [0.109, 0.343],
        [0.236, 0.34, ivory],
        [0.282, 0.312, copper],
        [0.422, 0.293, glass],
        [0.458, 0.328, gold],
        [0.507, 0.312, pearl],
        [0.54, 0.239, light],
        [crest * 0.78, 0.192, glass, 0, 0, 0.19],
        [crest - 0.096, 0.142, glass],
        [crest - 0.049, 0.172, amber],
        [crest, 0.102, ivory],
      ],
      10,
    )
    if (pattern === 2) {
      // A luminous astrolabe suspended above the observation decks.
      const y = crest - 0.233
      tower(
        0,
        0,
        [
          [y - 0.388, 0.171],
          [y - 0.333, 0.289, gold],
          [y - 0.302, 0.317, amber],
          [y - 0.246, 0.194, ivory],
          [y - 0.233, 0.117, cyan],
          [y - 0.154, 0.2, blue],
          [y - 0.038, 0.248, petrol],
          [y + 0.032, 0.241, cyan],
          [y + 0.114, 0.219, blue],
          [y + 0.191, 0.161, petrol],
          [y + 0.228, 0.081, gold],
        ],
        14,
      )
      for (let i = 0; i < 4; i++) {
        const a = (TAU * i) / 4 + 0.162
        const foot = [0.283 * sin(a), 0.533, 0.283 * cos(a)]
        const p = [0.288 * sin(a), y - 0.334, 0.288 * cos(a)]
        const q = [0.291 * sin(a), y + 0.032, 0.291 * cos(a)]
        beam(ivory, foot, p, 0.058, 0.046)
        beam(gold, p, q, 0.036, 0.023)
        beam(cyan, q, [0.103 * sin(a), y + 0.198, 0.103 * cos(a)], 0.026, 0.018)
      }
      halo(y, 0.391, 0.462, 1.04)
      halo(y, 0.431, 0.462, -1.04)
    } else if (gilded) {
      // Wide canopy turned toward orbit. Stepped terraces punctuate the shaft.
      for (let i = 0; i < stage; i++) {
        const y = 0.61 + i * 0.267,
          r = 0.311 - i * 0.026
        tower(
          0,
          0,
          [
            [y, r * 0.62],
            [y + 0.048, r, ivory],
            [y + 0.069, r, cyan],
            [y + 0.083, r * 0.92, petrol],
          ],
          12,
        )
      }
      tower(
        0,
        0,
        [
          [crest - 0.277, 0.186],
          [crest - 0.166, 0.335, ivory],
          [crest - 0.128, 0.349, glass],
          [crest - 0.095, 0.349, gold],
          [crest - 0.035, 0.234, pearl],
          [crest, 0.106, blue],
        ],
        14,
      )
      halo(crest - 0.117, 0.511, 0.63, 0.316)
    } else {
      // Twisted ceramic fins sweep up the sides of the glass core.
      for (let j = 0; j < 3; j++) {
        function corner(t, u) {
          const a = (j * TAU) / 3 + t * 0.981 + u * 0.376 * (1 - 0.57 * t)
          const r = 0.265 + 0.079 * sin(t * PI) - 0.17 * t * t
          return [r * sin(a), 0.423 + (crest - 0.335 - 0.11 * j) * t, r * cos(a)]
        }
        for (let i = 0; i < 8; i++) {
          const a = i / 8,
            b = (i + 1) / 8
          face(j === 1 ? ivory : pearl, corner(a, -1), corner(a, 1), corner(b, 1), corner(b, -1))
          beam(j === 2 ? gold : light, corner(a, 1), corner(b, 1), 0.017, 0.017)
          beam(ink, corner(a, -1), corner(b, -1), 0.022, 0.019)
        }
      }
      halo(crest - 0.067, 0.433, 0.544, -0.224)
    }
    spire(crest - 0.012, height)
    if (stage === 3 && pattern !== 2) halo(crest - 0.298, 0.516, 0.392, -0.383)
  }
  return finishMesh()
}

// Daylight uses the scene's lights. At night each facade gains its own floorplan.
function cityMaterial(uniforms) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      `
      uniform float epoch;
      uniform vec3 star;
      attribute vec4 rotor;
      attribute vec3 surface;
      varying vec3 layer;
      varying vec2 lightState;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 site = normalize(instanceMatrix[3].xyz);
      float seed = dot(site,vec3(67.14,135.17,51.61));
      if (rotor.w != 0.) {
        float a = epoch*rotor.w + seed;
        mat2 spin = mat2(cos(a),sin(a),-sin(a),cos(a));
        transformed -= rotor.xyz;
        if (rotor.w<0.) transformed.xy = spin*transformed.xy;
        else transformed.xz = spin*transformed.xz;
        transformed += rotor.xyz;
      }
      layer = surface;
      lightState = vec2(1.-smoothstep(-.2,.28,dot(site,star)),seed);
    `,
      )
    shader.fragmentShader =
      `
      varying vec3 layer;
      varying vec2 lightState;
    ` +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      float dusk = lightState.x;
      if (layer.x > 2.5) {
        vec2 floorID = floor(layer.yz);
        float randomFloor = fract(sin(dot(floorID,vec2(9.31,24.519))+lightState.y)*127.132);
        vec2 span = abs(fract(layer.yz)-.5);
        float lamp = (1.-smoothstep(.34,.48,span.x))*(1.-smoothstep(.17,.37,span.y));
        float mask = mix(lamp,.414,smoothstep(.44,1.47,length(fwidth(layer.yz))));
        vec3 shade = mix(vec3(.139,.774,1.),vec3(1.,.533,.143),smoothstep(.25,.42,randomFloor));
        totalEmissiveRadiance += shade * (.25 + 1.81*dusk)*mask*(.15+.85*step(.12,randomFloor));
      } else if (layer.x > .5) {
        totalEmissiveRadiance += vColor.rgb*(.89 + 1.83*dusk);
      } else {
        totalEmissiveRadiance += vColor.rgb*(.071 + .051*dusk);
      }
    `,
      )
  }
  return material
}

function shuttle() {
  const { face, beam, finishMesh } = kit()
  const front = [0, 0, 0.104],
    tail = [0, 0, -0.076],
    keel = [0, -0.024, -0.019],
    crown = [0, 0.029, -0.012]
  for (const s of [-1, 1]) {
    const p = [s * 0.032, 0, -0.023],
      wing = [s * 0.107, 0, -0.064]
    face(ivory, front, crown, p)
    face(ink, front, keel, p)
    face(gold, crown, tail, p)
    face(cyan, keel, tail, p)
    face(pearl, [s * 0.016, 0, 0.033], wing, [s * 0.04, 0, -0.061], tail)
    face(amber, wing, [s * 0.085, 0, -0.059], [s * 0.111, 0.039, -0.073])
    beam(cyan, [s * 0.039, 0, -0.055], [s * 0.039, 0, -0.147], 0.014, 0.001)
  }
  return finishMesh()
}

const routeVertex = `
uniform vec2 viewport;
uniform vec3 star;
attribute vec3 tangent;
attribute vec4 flight;
varying vec4 route;
varying float dusk;
void main(){
  vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.);
  vec4 direction = projectionMatrix*modelViewMatrix*vec4(tangent,0.);
  vec2 v = (direction.xy*p.w-direction.w*p.xy)*viewport;
  vec2 orthogonal = vec2(-v.y,v.x)/max(length(v),.00001);
  p.xy += orthogonal*flight.y*max(4.6,viewport.y*.0084)*p.w/viewport;
  route = flight;
  dusk = 1.-smoothstep(-.24,.42,dot(star,normalize(position)));
  gl_Position = p;
}`
const routeFragment = `
uniform float epoch;
varying vec4 route;
varying float dusk;
void main(){
  float d=abs(route.y);
  float u=route.x;
  float progress=fract(epoch*route.z+route.w);
  float pulse=fract(progress-u);
  float wake=(1.-smoothstep(.0,.16,pulse))*smoothstep(-.017,.015,pulse);
  float bead=exp(-abs(u-progress)*85.);
  float course=1.-smoothstep(.038,.233,d);
  float glow=(1.-d)*(1.-d);
  float ends=.44+.56*smoothstep(0.,.13,min(u,1.-u));
  vec3 cold=vec3(.196,.911,1.);
  vec3 warm=vec3(1.,.623,.202);
  vec3 tint=mix(cold,warm,step(.54,route.w));
  float alpha=(course*(.731+.127*dusk)+glow*(.098+.116*dusk+.29*wake+.74*bead))*ends;
  gl_FragColor=vec4(mix(tint,vec3(1.),.22+.57*wake),min(.978,alpha));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

// Spherical arcs use great-circle interpolation, with a parabolic altitude profile.
function lane(from, to, grid, heights) {
  const start = from.up,
    cross = V().crossVectors(start, to.up)
  if (cross.lengthSq() < 1e-12) cross.crossVectors(start, Math.abs(start.y) < 0.85 ? V(0, 1, 0) : V(0, 0, 1))
  const across = cross.cross(start).normalize()
  const angle = start.angleTo(to.up)
  let rise = clamp(0.178 + angle * 0.718 - 0.177 * max(0, (from.top + to.top) * 0.5 - 11), 0.165, 0.879)
  // Follow the nearest geodesic cells to clear mountain ridges on long routes.
  const dir = V(),
    samples = Math.ceil(angle * 19)
  let cell = from.cell
  for (let i = 1; i < samples; i++) {
    const u = i / samples
    dir
      .copy(start)
      .multiplyScalar(cos(u * angle))
      .addScaledVector(across, sin(u * angle))
    let score = dir.dot(grid[cell])
    for (const neighbor of grid[cell].neighbors) {
      const d = dir.dot(grid[neighbor])
      if (d > score) {
        score = d
        cell = neighbor
      }
    }
    const clearance = radius(heights[cell]) + 0.175
    const linear = from.top + (to.top - from.top) * u
    rise = max(rise, min(1.14, (clearance - linear) / (4 * u * (1 - u))))
  }
  const speed = 1 / (3.18 + angle * 7.343)
  const phase = hash(from.id, to.id)
  function sample(u, p) {
    const r = from.top + (to.top - from.top) * u + 4 * rise * u * (1 - u)
    return p
      .copy(start)
      .multiplyScalar(cos(u * angle) * r)
      .addScaledVector(across, sin(u * angle) * r)
  }
  return { sample, speed, phase }
}

const segments = 48
function tradeNetwork(root, material, uniforms, grid) {
  const viewport = new T.Vector2(1280, 720)
  const paths = new T.ShaderMaterial({
    uniforms: { ...uniforms, viewport: { value: viewport } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: routeVertex,
    fragmentShader: routeFragment,
  })
  const cargo = shuttle(),
    routes = []
  let mesh,
    line,
    capacity = 0
  function remove() {
    if (!mesh) return
    root.remove(mesh, line)
    mesh.dispose()
    line.geometry.dispose()
  }
  function grow(n) {
    remove()
    capacity = T.MathUtils.ceilPowerOfTwo(max(n, 16))
    const g = new T.BufferGeometry(),
      index = []
    for (const attr of ['position', 'tangent', 'flight']) {
      const count = attr === 'flight' ? 4 : 3
      g.setAttribute(
        attr,
        new T.BufferAttribute(new Float32Array(capacity * 2 * (segments + 1) * count), count),
      )
    }
    for (let j = 0; j < capacity; j++)
      for (let i = 0; i < segments; i++) {
        const k = 2 * (j * (segments + 1) + i)
        index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
      }
    g.setIndex(index)
    line = new T.Mesh(g, paths)
    line.name = '星港航道'
    line.onBeforeRender = (renderer) => {
      const target = renderer.getRenderTarget()
      if (target) viewport.set(target.width, target.height)
      else renderer.getDrawingBufferSize(viewport)
    }
    mesh = new T.InstancedMesh(cargo, material, capacity)
    mesh.name = '信使'
    line.frustumCulled = mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(line, mesh)
  }

  const p = V(),
    ahead = V(),
    x = V(),
    y = V(),
    m = new T.Matrix4()
  function sync(sites, pairs, heights) {
    routes.length = 0
    for (const [a, b] of pairs)
      if (a !== b && sites.has(a) && sites.has(b))
        routes.push(lane(sites.get(a), sites.get(b), grid, heights))
    if (routes.length > capacity) grow(routes.length)
    if (!mesh) return
    const { position, tangent, flight } = line.geometry.attributes
    for (let j = 0; j < routes.length; j++) {
      const { sample, speed, phase } = routes[j]
      for (let i = 0; i <= segments; i++) {
        const u = i / segments
        sample(u, p)
        sample(u + 0.0005, ahead)
          .sub(p)
          .normalize()
        for (let s = 0; s <= 1; s++) {
          const k = 2 * (j * (segments + 1) + i) + s
          position.setXYZ(k, p.x, p.y, p.z)
          tangent.setXYZ(k, ahead.x, ahead.y, ahead.z)
          flight.setXYZW(k, u, 2 * s - 1, speed, phase)
        }
      }
    }
    mesh.count = routes.length
    line.visible = mesh.visible = mesh.count > 0
    line.geometry.setDrawRange(0, mesh.count * segments * 6)
    position.needsUpdate = tangent.needsUpdate = flight.needsUpdate = true
  }
  function update(t) {
    if (!routes.length) return
    for (let i = 0; i < routes.length; i++) {
      const { sample, speed, phase } = routes[i],
        u = (t * speed + phase) % 1
      sample(u, p)
      sample(u + 0.0005, ahead)
        .sub(p)
        .normalize()
      x.crossVectors(p, ahead).normalize()
      y.crossVectors(ahead, x)
      const s = clamp(min(u, 1 - u) * 16, 0.001, 1)
      m.makeBasis(x, y, ahead)
        .scale(x.set(s, s, s))
        .setPosition(p)
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return {
    sync,
    update,
    dispose() {
      remove()
      cargo.dispose()
      paths.dispose()
    },
  }
}

export function createCities(group, grid) {
  const root = new T.Group()
  root.name = '城邦'
  group.add(root)
  const uniforms = { epoch: { value: 0 }, star: { value: V(0.5, 0.5, 0.707) } }
  const material = cityMaterial(uniforms)
  const models = new Map(),
    trade = tradeNetwork(root, material, uniforms, grid)
  const up = V(0, 1, 0),
    placement = new T.Object3D()
  // A stepped hull casts the skyline shadow with a single inexpensive pass.
  const shadowShape = new T.LatheGeometry(
    [
      [-0.51, 0.774],
      [0.102, 0.765],
      [0.196, 0.641],
      [0.428, 0.556],
      [0.548, 0.252],
      [0.823, 0.187],
      [0.996, 0],
    ].map(([y, r]) => new T.Vector2(r, y)),
    8,
  )
  const shadow = new T.InstancedMesh(
    shadowShape,
    new T.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    grid.length,
  )
  shadow.name = '城邦投影'
  shadow.frustumCulled = false
  shadow.castShadow = true
  shadow.count = 0
  root.add(shadow)
  const heights = new Float32Array(grid.length)
  let lastLayout = ''
  function sync(state, routes = []) {
    // Only topography, city tiers and route changes alter the shared geometry.
    const layout =
      state.towns.map((t) => [t.id, t.cell, t.stage].join(',')).join('|') + ';' + routes.join('|')
    if (layout === lastLayout && state.height.every((h, i) => h === heights[i])) return
    heights.set(state.height)
    lastLayout = layout
    const sites = new Map()
    shadow.count = 0
    for (const mesh of models.values()) mesh.count = 0
    for (const town of state.towns) {
      const { id, cell, stage } = town,
        dir = V().copy(grid[cell]).normalize()
      const ground = radius(state.height[cell])
      const pattern = id % (stage === 3 ? 3 : 2),
        kind = stage * 3 + pattern
      if (!models.has(kind)) {
        const mesh = new T.InstancedMesh(prototype(stage, pattern), material, grid.length)
        mesh.name = '聚落 · ' + kind
        mesh.count = 0
        mesh.frustumCulled = false
        root.add(mesh)
        models.set(kind, mesh)
      }
      const scale = footprint[stage]
      placement.position.copy(dir).multiplyScalar(ground)
      placement.quaternion.setFromUnitVectors(up, dir)
      placement.rotateY(hash(id, 33) * TAU)
      placement.scale.setScalar(scale)
      placement.updateMatrix()
      const mesh = models.get(kind)
      mesh.setMatrixAt(mesh.count++, placement.matrix)
      placement.scale.y = scale * skyline[stage]
      placement.updateMatrix()
      shadow.setMatrixAt(shadow.count++, placement.matrix)
      const top = ground + scale * skyline[stage]
      sites.set(id, { id, cell, up: dir, top })
    }
    for (const mesh of [...models.values(), shadow]) {
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16)
      mesh.instanceMatrix.needsUpdate = true
    }
    trade.sync(sites, routes, state.height)
  }
  function update(t, sun) {
    uniforms.epoch.value = t
    uniforms.star.value.copy(sun)
    trade.update(t)
  }
  function dispose() {
    group.remove(root)
    trade.dispose()
    shadow.dispose()
    shadow.geometry.dispose()
    shadow.material.dispose()
    for (const mesh of models.values()) {
      mesh.dispose()
      mesh.geometry.dispose()
    }
    material.dispose()
    root.clear()
    models.clear()
  }
  return { sync, update, dispose }
}
