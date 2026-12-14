import { buildFigure } from '../src/figure/build.ts'
import { PRESETS, defaultParams, describeBust, formatHeight, sanitizeParams, type Params } from '../src/params.ts'

function expect(condition: unknown, message: string) {
  if (!condition) throw new Error(message)
}

function finiteMesh(params: Params, name: string) {
  const started = performance.now()
  const model = buildFigure(params)
  const ms = performance.now() - started
  expect(model.parts.length > 4, `${name} missing parts`)
  let verts = 0
  const seen = new Set<Float32Array>()
  for (const part of model.parts) {
    expect(part.positions.length > 9, `${name} ${part.id} empty`)
    expect(part.indices.length >= 3, `${name} ${part.id} has no triangles`)
    if (!seen.has(part.positions)) {
      for (let i = 0; i < part.positions.length; i += 1) {
        expect(Number.isFinite(part.positions[i]), `${name} ${part.id} non-finite`)
      }
      seen.add(part.positions)
      verts += part.positions.length / 3
    }
  }
  const body = model.parts.find((part) => part.id === 'body')
  expect(body && body.positions.length > 30000, `${name} body is not the base mesh`)
  expect(model.bones.some((bone) => bone.name === 'head'), `${name} missing head`)
  expect(model.bones.some((bone) => bone.name === 'neck'), `${name} missing neck`)
  const cloth = model.parts.filter((part) => part.material === 'primary' || part.material === 'secondary')
  expect(cloth.length >= 1, `${name} missing clothes`)
  console.log(`${name.padEnd(18)} ${ms.toFixed(0).padStart(4)}ms  verts ${String(verts).padStart(6)}  hip ${model.metrics.hipWidth.toFixed(1)}  thigh ${model.metrics.thighWidth.toFixed(1)}`)
  return model
}

const narrow = finiteMesh(defaultParams(), 'balanced')
for (const preset of PRESETS) {
  if (preset.id !== 'balanced') finiteMesh(preset.params, preset.id)
}
for (const outfit of ['casual', 'dress', 'gym', 'swim', 'skirt', 'shorts', 'gown', 'pajamas'] as const) {
  finiteMesh(sanitizeParams({ ...defaultParams(), outfit }), `outfit-${outfit}`)
}
for (const bodyPose of ['stand', 'hip', 'walk', 'sit'] as const) {
  finiteMesh(sanitizeParams({ ...defaultParams(), bodyPose }), `pose-${bodyPose}`)
}
finiteMesh(sanitizeParams({
  ...defaultParams(),
  heightIn: 90,
  bustIn: 70,
  waistIn: 64,
  hipIn: 100,
  shoulderIn: 26,
  armIn: 26,
  thighIn: 48,
  upperThigh: 52,
  innerThigh: 42,
  outerThigh: 48,
  thighGap: 1,
  kneeSize: 32,
  calfSize: 34,
  bellySize: 1,
  bellyType: 'large',
  fupa: 1,
  folds: 1,
  butt: 1,
}), 'all-max')
finiteMesh(sanitizeParams({
  ...defaultParams(),
  heightIn: 54,
  bustIn: 30,
  waistIn: 22,
  hipIn: 32,
  upperThigh: 12,
  innerThigh: 8,
  outerThigh: 10,
  thighGap: 0,
  kneeSize: 9,
  calfSize: 9,
  bellySize: 0,
  bellyType: 'flat',
  outfit: 'swim',
}), 'all-min')

const wide = finiteMesh(sanitizeParams({ ...defaultParams(), hipIn: 100, upperThigh: 50, outerThigh: 46, innerThigh: 40 }), 'wide-thighs')
expect(wide.metrics.hipWidth > narrow.metrics.hipWidth + 8, 'hips did not widen')
expect(wide.metrics.thighWidth > narrow.metrics.thighWidth + 6, `thighs ${narrow.metrics.thighWidth} -> ${wide.metrics.thighWidth}`)
const bust = describeBust(defaultParams())
expect(bust.label === '34C', `cup ${bust.label}`)
expect(formatHeight(66).startsWith("5'6"), formatHeight(66))
console.log('validate ok')
