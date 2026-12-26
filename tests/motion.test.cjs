const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const JS_DIR = path.resolve(__dirname, '..', 'public', 'js')

test('Motorcycle disc geometry has six separate parts with finite normals', () => {
  const mesh = fs.readFileSync(path.join(JS_DIR, 'machinery.js'), 'utf8').split('// Rotation and explosion')[0].replace('export function', 'function')
  const data = vm.runInNewContext(mesh + '\nbuildBrake()')
  assert.equal(data.length % 24, 0)
  assert.ok(data.length / 24 < 50000)
  assert.ok(data.every(Number.isFinite))
  const pieces = new Set()
  for (let i = 0; i < data.length; i += 8) {
    pieces.add(data[i + 7])
    assert.ok(Math.abs(Math.hypot(data[i + 3], data[i + 4], data[i + 5]) - 1) < 1e-4)
  }
  assert.deepEqual([...pieces].sort(), [0, 1, 2, 3, 4, 5])
})

test('Scroll, scrub and reverse, reduced motion, and no idle rendering', () => {
  const frames = [], poses = [], els = new Map()
  const node = () => ({ style: { setProperty() {} }, setAttribute() {}, addEventListener() {}, clientWidth: 580, clientHeight: 500, dataset: { renderer: 'canvas' } })
  const find = s => { if (!els.has(s)) els.set(s, node()); return els.get(s) }
  const items = [node(), node(), node()]
  const observers = []
  const context = {
    document: { createElement: node },
    location: { protocol: 'file:' },
    enter() {},
    $: find,
    all: () => items,
    queueScroll() {},
    motion: { matches: false, addEventListener() {} },
    ResizeObserver: class { observe() {} },
    IntersectionObserver: class { constructor(cb) { observers.push(cb) } observe() {} disconnect() {} },
    requestAnimationFrame: fn => frames.push(fn),
    sequence: node(),
    brakeStage: node(),
    window: { createBrakeFallback: () => ((_w, _h, pose) => poses.push({ ...pose })) }
  }
  vm.runInNewContext(fs.readFileSync(path.join(JS_DIR, 'workshop.js'), 'utf8'), context)
  observers.forEach(cb => cb([{ isIntersecting: true }]))
  let clock = 0
  function flush() {
    let ticks = 0
    while (frames.length) {
      assert.equal(frames.length, 1)
      frames.shift()(clock += 16)
      assert.ok(++ticks < 28)
    }
  }
  flush()
  for (const progress of [0, .48, 1, .48, 0]) {
    context.window.setWorkshop(progress, true)
    flush()
    if (progress === .48) assert.ok(poses.at(-1).split > 0 && poses.at(-1).split < .1)
    else assert.equal(poses.at(-1).split, progress)
    assert.equal(poses.at(-1).open, progress === 0 ? 0 : 1)
    assert.equal(find('#partInfo h3').textContent, progress === 0 ? 'The complete assembly' : progress === 1 ? 'Disc, carrier and hub' : 'Caliper and pads')
  }
  for (let n = 0; n < 50; n++) find('#left').onclick()
  assert.equal(frames.length, 1)
  flush()
  context.motion.matches = true
  context.window.setWorkshop(1, false)
  flush()
  items[0].onclick()
  flush()
  assert.equal(poses.at(-1).open, 0)
  assert.equal(frames.length, 0)
})

test('Canvas fallback draws one cropped sprite per layer', () => {
  let images = 0
  const ctx = new Proxy({ drawImage() { images++ } }, { get: (o, k) => o[k] || (() => ctx) })
  const host = { replaceChildren() {}, dataset: {} }
  const sandbox = { window: {}, document: { createElement: () => ({ getContext: () => ctx }) }, Path2D: class {}, devicePixelRatio: 2 }
  vm.runInNewContext(fs.readFileSync(path.join(JS_DIR, 'brake.js'), 'utf8'), sandbox)
  const draw = sandbox.window.createBrakeFallback(host)
  draw(580, 500, { yaw: .4, roll: 0, open: 1, split: 1, spin: .12 })
  assert.equal(images, 10)
})
