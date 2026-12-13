import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Scene } from 'three'
import { createRail } from '../src/rail.js'
import { inscription } from '../src/music.js'
import { orbit } from '../src/world.js'
import { V } from '../src/model.js'

test('real-time train integrates one complete loop; cinematic seek agrees', () => {
  const rail = createRail(new Scene()),
    origin = rail.train.position.clone()
  let last = origin.clone()
  for (let i = 1; i <= 2700; i++) {
    rail.update(i / 60, 0.25, 1 / 60)
    const cur = rail.train.position
    assert.ok(Math.abs(Math.hypot(cur.x / 11, cur.z / 8.4) - 1) < 0.005)
    assert.ok(Math.abs(cur.distanceTo(last) - 0.0227) < 0.001)
    last.copy(cur)
    if (i === 1800) {
      rail.seek(30)
      rail.update(30, 0.25, 0)
      assert.ok(last.distanceTo(cur) < 1e-8)
    }
  }
  assert.ok(origin.distanceTo(rail.train.position) < 1e-8)
})
test('same normalized message produces the same score; cadence resolves on D', () => {
  const a = inscription('海风 café')
  assert.deepEqual(a, inscription('海风 cafe\u0301'))
  assert.notDeepEqual(a.notes, inscription('海风').notes)
  for (const text of ['', '洄声岛', '海风 café', '🌙', '<demo>']) {
    const { notes } = inscription(text)
    assert.equal(notes.at(-1).pitch, 74)
    assert.ok(notes.every((n, i) => n.time > 0 && n.time < 8 && (!i || n.time > notes[i - 1].time)))
  }
})
test('camera orbit preserves subject and radius', () => {
  const subject = V(-2, 7, -1)
  for (let i = -12; i <= 12; i++) {
    const pose = orbit(i * 0.52, 0.13, 15.3, subject)
    assert.ok(Math.abs(pose.pos.distanceTo(subject) - 15.3) < 1e-10)
    assert.ok(pose.target.equals(subject))
  }
})
