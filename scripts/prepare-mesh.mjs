import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const objPath = path.join(root, 'src/figure/assets/base.obj')
const targetPath = path.join(root, 'src/figure/assets/female-young.target')
const outPath = path.join(root, 'src/figure/bodyData.ts')
const IN = 10 / 2.54

const HEAD = 0
const NECK = 1
const CHEST = 2
const BELLY = 3
const PELVIS = 4
const ARM_U = 5
const ARM_F = 6
const HAND = 7
const THIGH = 8
const CALF = 9
const FOOT = 10
const EYE = 11
const LASH = 12
const TEETH = 13

const BONES = [
  { name: 'hips', parent: -1, joint: 'joint-pelvis' },
  { name: 'spine', parent: 0, joint: 'joint-spine-3' },
  { name: 'chest', parent: 1, joint: 'joint-spine-1' },
  { name: 'neck', parent: 2, joint: 'joint-neck' },
  { name: 'head', parent: 3, joint: 'joint-head' },
  { name: 'armL', parent: 2, joint: 'joint-l-shoulder' },
  { name: 'foreL', parent: 5, joint: 'joint-l-elbow' },
  { name: 'handL', parent: 6, joint: 'joint-l-hand' },
  { name: 'armR', parent: 2, joint: 'joint-r-shoulder' },
  { name: 'foreR', parent: 8, joint: 'joint-r-elbow' },
  { name: 'handR', parent: 9, joint: 'joint-r-hand' },
  { name: 'thighL', parent: 0, joint: 'joint-l-upper-leg' },
  { name: 'calfL', parent: 11, joint: 'joint-l-knee' },
  { name: 'footL', parent: 12, joint: 'joint-l-ankle' },
  { name: 'thighR', parent: 0, joint: 'joint-r-upper-leg' },
  { name: 'calfR', parent: 14, joint: 'joint-r-knee' },
  { name: 'footR', parent: 15, joint: 'joint-r-ankle' },
]

const text = fs.readFileSync(objPath, 'utf8')
const verts = []
let group = ''
const faces = new Map()
const jointVerts = new Map()

function bucket(name) {
  if (!faces.has(name)) faces.set(name, [])
  return faces.get(name)
}

for (const line of text.split('\n')) {
  if (line.startsWith('v ')) {
    const p = line.trim().split(/\s+/)
    verts.push([Number(p[1]), Number(p[2]), Number(p[3])])
  } else if (line.startsWith('g ')) {
    group = line.slice(2).trim()
  } else if (line.startsWith('f ')) {
    const idx = line.trim().split(/\s+/).slice(1).map((token) => Number.parseInt(token, 10) - 1)
    if (idx.length >= 3) bucket(group).push(idx)
    if (group.startsWith('joint-')) {
      if (!jointVerts.has(group)) jointVerts.set(group, new Set())
      const set = jointVerts.get(group)
      for (const i of idx) set.add(i)
    }
  }
}

const target = new Float32Array(verts.length * 3)
for (const line of fs.readFileSync(targetPath, 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue
  const [i, dx, dy, dz] = line.trim().split(/\s+/).map(Number)
  if (!Number.isFinite(i)) continue
  target[i * 3] = dx
  target[i * 3 + 1] = dy
  target[i * 3 + 2] = dz
}

function centroid(name) {
  const set = jointVerts.get(name)
  if (!set || set.size === 0) throw new Error(`missing ${name}`)
  let x = 0
  let y = 0
  let z = 0
  for (const i of set) {
    x += verts[i][0]
    y += verts[i][1]
    z += verts[i][2]
  }
  return [x / set.size, y / set.size, z / set.size]
}

function nearestDelta(x, y, z) {
  let best = 0
  let bestD = Infinity
  const limit = Math.min(verts.length, 13380)
  for (let i = 0; i < limit; i += 1) {
    const dx = verts[i][0] - x
    const dy = verts[i][1] - y
    const dz = verts[i][2] - z
    const d = dx * dx + dy * dy + dz * dz
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return [target[best * 3], target[best * 3 + 1], target[best * 3 + 2]]
}

const bodyFaces = faces.get('body') ?? []
const bodyIds = new Set()
for (const face of bodyFaces) for (const i of face) bodyIds.add(i)
let minY = Infinity
for (const i of bodyIds) {
  const y = verts[i][1] + target[i * 3 + 1]
  if (y < minY) minY = y
}

function toInch(x, y, z) {
  return [x * IN, (y - minY) * IN, z * IN]
}

const positions = []
const region = []
const remap = new Map()

function add(orig, x, y, z, regionId) {
  const found = remap.get(orig)
  if (found !== undefined) return found
  const id = positions.length / 3
  positions.push(x, y, z)
  region.push(regionId)
  remap.set(orig, id)
  return id
}

const orderedBody = [...bodyIds].sort((a, b) => a - b)
for (const i of orderedBody) {
  const x = verts[i][0] + target[i * 3]
  const y = verts[i][1] + target[i * 3 + 1]
  const z = verts[i][2] + target[i * 3 + 2]
  const p = toInch(x, y, z)
  add(i, p[0], p[1], p[2], 0)
}
let bodyCount = positions.length / 3

function addGroup(names, regionId) {
  const indices = []
  for (const name of names) {
    for (const face of faces.get(name) ?? []) {
      const poly = face.map((orig) => {
        const delta = nearestDelta(verts[orig][0], verts[orig][1], verts[orig][2])
        const p = toInch(verts[orig][0] + delta[0], verts[orig][1] + delta[1], verts[orig][2] + delta[2])
        return add(orig, p[0], p[1], p[2], regionId)
      })
      for (let i = 1; i < poly.length - 1; i += 1) indices.push(poly[0], poly[i], poly[i + 1])
    }
  }
  return indices
}

const groupNames = [...faces.keys()]
const bodyIndices = []
for (const face of bodyFaces) {
  const poly = face.map((orig) => remap.get(orig))
  for (let i = 1; i < poly.length - 1; i += 1) bodyIndices.push(poly[0], poly[i], poly[i + 1])
}
function subdivideBody() {
  const mid = new Map()
  const point = (a, b) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`
    const found = mid.get(key)
    if (found !== undefined) return found
    const id = positions.length / 3
    positions.push(
      (positions[a * 3] + positions[b * 3]) / 2,
      (positions[a * 3 + 1] + positions[b * 3 + 1]) / 2,
      (positions[a * 3 + 2] + positions[b * 3 + 2]) / 2,
    )
    region.push(0)
    mid.set(key, id)
    return id
  }
  const next = []
  for (let f = 0; f < bodyIndices.length; f += 3) {
    const a = bodyIndices[f]
    const b = bodyIndices[f + 1]
    const c = bodyIndices[f + 2]
    const ab = point(a, b)
    const bc = point(b, c)
    const ca = point(c, a)
    next.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca)
  }
  bodyIndices.length = 0
  for (const index of next) bodyIndices.push(index)
  bodyCount = positions.length / 3
}
subdivideBody()
const eyeLIndices = addGroup(['helper-l-eye'], EYE)
const eyeRIndices = addGroup(['helper-r-eye'], EYE)
const lashLIndices = addGroup(groupNames.filter((name) => name.startsWith('helper-l-eyelash')), LASH)
const lashRIndices = addGroup(groupNames.filter((name) => name.startsWith('helper-r-eyelash')), LASH)
const teethIndices = addGroup(['helper-upper-teeth', 'helper-lower-teeth'], TEETH)

function bonePoint(jointName) {
  const c = centroid(jointName)
  const delta = nearestDelta(c[0], c[1], c[2])
  return toInch(c[0] + delta[0], c[1] + delta[1], c[2] + delta[2])
}

function averageJoints(prefix, suffix) {
  const names = []
  for (const name of jointVerts.keys()) {
    if (name.startsWith(prefix) && name.endsWith(suffix)) names.push(name)
  }
  if (names.length === 0) throw new Error(`no joints ${prefix}*${suffix}`)
  let x = 0
  let y = 0
  let z = 0
  for (const name of names) {
    const p = bonePoint(name)
    x += p[0]
    y += p[1]
    z += p[2]
  }
  return [x / names.length, y / names.length, z / names.length]
}

const boneRest = BONES.map((bone) => bonePoint(bone.joint))
const fingerL = averageJoints('joint-l-finger-', '-4')
const fingerR = averageJoints('joint-r-finger-', '-4')
const toeL = averageJoints('joint-l-toe-', '-4')
const toeR = averageJoints('joint-r-toe-', '-4')
const spine2 = bonePoint('joint-spine-2')
const eye = bonePoint('joint-l-eye')
const jaw = bonePoint('joint-jaw')
const head = boneRest[4]
const headTop = [head[0], head[1] + 4.2, head[2] + 0.2]
const grounded = [fingerL, fingerR, toeL, toeR, spine2, eye, jaw, headTop, ...boneRest]

const seg = (regionId, a, b, torso = false) => ({ regionId, a, b, torso })
const segments = [
  seg(HEAD, boneRest[3], headTop),
  seg(NECK, boneRest[2], boneRest[3]),
  seg(CHEST, bonePoint('joint-spine-2'), boneRest[2], true),
  seg(BELLY, boneRest[1], bonePoint('joint-spine-2'), true),
  seg(PELVIS, boneRest[0], boneRest[1], true),
  seg(ARM_U, boneRest[5], boneRest[6]),
  seg(ARM_F, boneRest[6], boneRest[7]),
  seg(HAND, boneRest[7], fingerL),
  seg(ARM_U, boneRest[8], boneRest[9]),
  seg(ARM_F, boneRest[9], boneRest[10]),
  seg(HAND, boneRest[10], fingerR),
  seg(THIGH, boneRest[11], boneRest[12]),
  seg(CALF, boneRest[12], boneRest[13]),
  seg(FOOT, boneRest[13], toeL),
  seg(THIGH, boneRest[14], boneRest[15]),
  seg(CALF, boneRest[15], boneRest[16]),
  seg(FOOT, boneRest[16], toeR),
]

function distToSeg(px, py, pz, a, b) {
  const abx = b[0] - a[0]
  const aby = b[1] - a[1]
  const abz = b[2] - a[2]
  const ab2 = abx * abx + aby * aby + abz * abz || 1
  let t = ((px - a[0]) * abx + (py - a[1]) * aby + (pz - a[2]) * abz) / ab2
  if (t < 0) t = 0
  if (t > 1) t = 1
  const dx = px - (a[0] + abx * t)
  const dy = py - (a[1] + aby * t)
  const dz = pz - (a[2] + abz * t)
  return dx * dx + dy * dy + dz * dz
}

const shoulderX = Math.abs(boneRest[5][0])
for (let i = 0; i < bodyCount; i += 1) {
  const x = positions[i * 3]
  const y = positions[i * 3 + 1]
  const z = positions[i * 3 + 2]
  let best = CHEST
  let bestD = Infinity
  for (const item of segments) {
    let d = distToSeg(x, y, z, item.a, item.b)
    if (item.torso && Math.abs(x) < shoulderX * 0.78) d *= 0.62
    if (!item.torso && Math.abs(x) > shoulderX * 1.05 && y > boneRest[0][1]) d *= 0.78
    if (d < bestD) {
      bestD = d
      best = item.regionId
    }
  }
  region[i] = best
}

function smoothBody() {
  const lists = Array.from({ length: bodyCount }, () => [])
  for (let i = 0; i < bodyIndices.length; i += 3) {
    const a = bodyIndices[i]
    const b = bodyIndices[i + 1]
    const c = bodyIndices[i + 2]
    lists[a].push(b, c)
    lists[b].push(a, c)
    lists[c].push(a, b)
  }
  const allow = new Set([CHEST, BELLY, PELVIS, ARM_U, ARM_F, THIGH, CALF, NECK])
  let current = positions.slice(0, bodyCount * 3)
  for (let pass = 0; pass < 2; pass += 1) {
    const next = current.slice()
    for (let i = 0; i < bodyCount; i += 1) {
      if (!allow.has(region[i])) continue
      const nbr = lists[i]
      if (nbr.length === 0) continue
      let x = 0
      let y = 0
      let z = 0
      const seen = new Set()
      let n = 0
      for (const j of nbr) {
        if (seen.has(j)) continue
        seen.add(j)
        x += current[j * 3]
        y += current[j * 3 + 1]
        z += current[j * 3 + 2]
        n += 1
      }
      const lambda = region[i] === NECK ? 0.08 : 0.2
      next[i * 3] = current[i * 3] * (1 - lambda) + (x / n) * lambda
      next[i * 3 + 1] = current[i * 3 + 1] * (1 - lambda) + (y / n) * lambda
      next[i * 3 + 2] = current[i * 3 + 2] * (1 - lambda) + (z / n) * lambda
    }
    current = next
  }
  for (let i = 0; i < current.length; i += 1) positions[i] = current[i]
  let foot = Infinity
  for (let i = 0; i < bodyCount; i += 1) foot = Math.min(foot, positions[i * 3 + 1])
  if (foot !== 0) {
    for (let i = 0; i < positions.length / 3; i += 1) positions[i * 3 + 1] -= foot
    for (const point of grounded) point[1] -= foot
  }
}
smoothBody()

const skinJoints = new Uint8Array((positions.length / 3) * 4)
const skinWeights = new Uint8Array((positions.length / 3) * 4)
const weightSegs = BONES.map((bone, index) => {
  let tail = boneRest[BONES.findIndex((item) => item.parent === index)] 
  if (bone.name === 'head') tail = headTop
  if (bone.name === 'handL') tail = fingerL
  if (bone.name === 'handR') tail = fingerR
  if (bone.name === 'footL') tail = toeL
  if (bone.name === 'footR') tail = toeR
  if (!tail) tail = [boneRest[index][0], boneRest[index][1] + 2, boneRest[index][2]]
  return { index, a: boneRest[index], b: tail }
})

for (let i = 0; i < positions.length / 3; i += 1) {
  const x = positions[i * 3]
  const y = positions[i * 3 + 1]
  const z = positions[i * 3 + 2]
  const scored = weightSegs.map((item) => ({
    index: item.index,
    w: 1 / (distToSeg(x, y, z, item.a, item.b) + 2.4),
  }))
  scored.sort((a, b) => b.w - a.w)
  const top = scored.slice(0, 4)
  const sum = top.reduce((acc, item) => acc + item.w, 0) || 1
  let leftover = 255
  for (let k = 0; k < 4; k += 1) {
    const value = k === 3 ? leftover : Math.round((top[k].w / sum) * 255)
    skinJoints[i * 4 + k] = top[k].index
    skinWeights[i * 4 + k] = Math.max(0, value)
    leftover -= skinWeights[i * 4 + k]
  }
}

let maxY = 0
const counts = new Map()
const yRange = new Map()
for (let i = 0; i < bodyCount; i += 1) {
  maxY = Math.max(maxY, positions[i * 3 + 1])
  const id = region[i]
  counts.set(id, (counts.get(id) ?? 0) + 1)
  const y = positions[i * 3 + 1]
  const range = yRange.get(id) ?? [Infinity, -Infinity]
  range[0] = Math.min(range[0], y)
  range[1] = Math.max(range[1], y)
  yRange.set(id, range)
}

const names = ['head', 'neck', 'chest', 'belly', 'pelvis', 'armU', 'armF', 'hand', 'thigh', 'calf', 'foot']
console.log('height', maxY.toFixed(2), 'body', bodyCount, 'total', positions.length / 3)
for (let i = 0; i < names.length; i += 1) {
  const range = yRange.get(i)
  console.log(names[i].padEnd(8), String(counts.get(i) ?? 0).padStart(5), range ? `${range[0].toFixed(1)}-${range[1].toFixed(1)}` : '')
}
console.log('bones', boneRest.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' | '))

const marks = {
  height: maxY,
  hipY: boneRest[0][1],
  waistY: spine2[1],
  bustY: boneRest[2][1] - (boneRest[2][1] - spine2[1]) * 0.42,
  kneeY: boneRest[12][1],
  ankleY: boneRest[13][1],
  neckY: boneRest[3][1],
  headY: boneRest[4][1],
  shoulderY: boneRest[5][1],
  shoulderX: boneRest[5][0],
  eyeY: eye[1],
  mouthY: jaw[1],
  frontZ: 0,
  backZ: 0,
  pelvisZ: boneRest[0][2],
}
let frontZ = -Infinity
let backZ = Infinity
for (let i = 0; i < bodyCount; i += 1) {
  if (region[i] !== CHEST && region[i] !== BELLY) continue
  if (Math.abs(positions[i * 3 + 1] - marks.bustY) > 2.4) continue
  frontZ = Math.max(frontZ, positions[i * 3 + 2])
  backZ = Math.min(backZ, positions[i * 3 + 2])
}
marks.frontZ = frontZ
marks.backZ = backZ
console.log('marks', marks)

function b64(typed) {
  return Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength).toString('base64')
}

const file = `// Generated from the CC0 MakeHuman hm08 base mesh and the young-adult female morph.
// Copyright (C) 2020 Data Collection AB, Joel Palmius, Jonas Hauquier — released as CC0.
// Regenerate with: node scripts/prepare-mesh.mjs

function decode(b64: string) {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i)
  return out
}

function decodeF32(b64: string) {
  const bytes = decode(b64)
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4)
}

function decodeU32(b64: string) {
  const bytes = decode(b64)
  return new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4)
}

export const bodyCount = ${bodyCount}
export const rest = decodeF32(${JSON.stringify(b64(Float32Array.from(positions)))})
export const region = decode(${JSON.stringify(b64(Uint8Array.from(region)))})
export const skinJoints = decode(${JSON.stringify(b64(skinJoints))})
export const skinWeights = decode(${JSON.stringify(b64(skinWeights))})
export const bodyIndices = decodeU32(${JSON.stringify(b64(Uint32Array.from(bodyIndices)))})
export const eyeLIndices = decodeU32(${JSON.stringify(b64(Uint32Array.from(eyeLIndices)))})
export const eyeRIndices = decodeU32(${JSON.stringify(b64(Uint32Array.from(eyeRIndices)))})
export const lashLIndices = decodeU32(${JSON.stringify(b64(Uint32Array.from(lashLIndices)))})
export const lashRIndices = decodeU32(${JSON.stringify(b64(Uint32Array.from(lashRIndices)))})
export const teethIndices = decodeU32(${JSON.stringify(b64(Uint32Array.from(teethIndices)))})
export const boneNames = ${JSON.stringify(BONES.map((bone) => bone.name))}
export const boneParents = ${JSON.stringify(BONES.map((bone) => bone.parent))}
export const boneRest = decodeF32(${JSON.stringify(b64(Float32Array.from(boneRest.flat())))})
export const marks = ${JSON.stringify(marks, null, 2)}
`
fs.writeFileSync(outPath, file)
console.log('wrote', outPath, 'bytes', file.length)
