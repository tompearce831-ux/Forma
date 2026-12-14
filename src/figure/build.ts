import * as THREE from 'three'
import { bandCircumference, sanitizeParams, type Params } from '../params.ts'
import {
  bodyCount,
  bodyIndices,
  boneNames,
  boneParents,
  boneRest,
  eyeLIndices,
  eyeRIndices,
  lashLIndices,
  lashRIndices,
  marks,
  region,
  rest,
  skinJoints,
  skinWeights,
  teethIndices,
} from './bodyData.ts'

export type BoneName =
  | 'hips' | 'spine' | 'chest' | 'neck' | 'head'
  | 'armL' | 'foreL' | 'handL'
  | 'armR' | 'foreR' | 'handR'
  | 'thighL' | 'calfL' | 'footL'
  | 'thighR' | 'calfR' | 'footR'

export type Bone = {
  name: BoneName
  parent: BoneName | null
  position: [number, number, number]
  rotation: [number, number, number]
}

export type Part = {
  id: string
  bone: BoneName
  material: 'skin' | 'primary' | 'secondary' | 'sole' | 'shoe' | 'hair' | 'sclera' | 'iris' | 'pupil' | 'lash' | 'teeth' | 'seat'
  roughness: number
  sheen: number
  positions: Float32Array
  normals: Float32Array
  indices: Uint32Array
  colors?: Float32Array
  source?: Uint32Array
}

export type FigureModel = {
  parts: Part[]
  bones: Bone[]
  pose: { height: number; span: number; platformR: number }
  metrics: { height: number; hipWidth: number; thighWidth: number; bustDepth: number }
}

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
const TEETH = 13

const CHEST_B = 2
const HEAD_B = 4
const ARM_L = 5
const FORE_L = 6
const HAND_L = 7
const ARM_R = 8
const FORE_R = 9
const THIGH_L = 11
const CALF_L = 12
const FOOT_L = 13
const THIGH_R = 14
const CALF_R = 15
const FOOT_R = 16

const TAU = Math.PI * 2
const SMOOTH = [0.04, 0.12, 0.32, 0.36, 0.34, 0.26, 0.2, 0.03, 0.34, 0.24, 0.05]

const neighbors = buildNeighbors()
let wound: Uint32Array | null = null

function buildNeighbors() {
  const lists: number[][] = Array.from({ length: bodyCount }, () => [])
  for (let i = 0; i < bodyIndices.length; i += 3) {
    const a = bodyIndices[i]
    const b = bodyIndices[i + 1]
    const c = bodyIndices[i + 2]
    lists[a].push(b, c)
    lists[b].push(a, c)
    lists[c].push(a, b)
  }
  const offsets = new Uint32Array(bodyCount + 1)
  let count = 0
  for (let i = 0; i < bodyCount; i += 1) {
    const unique = [...new Set(lists[i])].slice(0, 8)
    lists[i] = unique
    count += unique.length
    offsets[i + 1] = count
  }
  const flat = new Uint32Array(count)
  let cursor = 0
  for (const list of lists) {
    for (const value of list) {
      flat[cursor] = value
      cursor += 1
    }
  }
  return { offsets, flat }
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const t = clamp((value - edge0) / (edge1 - edge0 || 1), 0, 1)
  return t * t * (3 - 2 * t)
}

function mapY(y: number, hipY: number, totalH: number, legRatio: number) {
  const blend = 2.6
  const torsoLen = Math.max(6, totalH - hipY)
  const newLeg = hipY * legRatio
  const newTorso = Math.max(6, totalH - newLeg)
  const legY = y * legRatio
  const torsoY = newLeg + ((y - hipY) / torsoLen) * newTorso
  if (y <= hipY - blend) return legY
  if (y >= hipY + blend) return torsoY
  const t = smoothstep(hipY - blend, hipY + blend, y)
  return legY * (1 - t) + torsoY * t
}

function computeNormals(pos: Float32Array, indices: Uint32Array, count: number) {
  const normals = new Float32Array(count * 3)
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i]
    const b = indices[i + 1]
    const c = indices[i + 2]
    const ax = pos[a * 3]
    const ay = pos[a * 3 + 1]
    const az = pos[a * 3 + 2]
    const e1x = pos[b * 3] - ax
    const e1y = pos[b * 3 + 1] - ay
    const e1z = pos[b * 3 + 2] - az
    const e2x = pos[c * 3] - ax
    const e2y = pos[c * 3 + 1] - ay
    const e2z = pos[c * 3 + 2] - az
    const nx = e1y * e2z - e1z * e2y
    const ny = e1z * e2x - e1x * e2z
    const nz = e1x * e2y - e1y * e2x
    normals[a * 3] += nx
    normals[a * 3 + 1] += ny
    normals[a * 3 + 2] += nz
    normals[b * 3] += nx
    normals[b * 3 + 1] += ny
    normals[b * 3 + 2] += nz
    normals[c * 3] += nx
    normals[c * 3 + 1] += ny
    normals[c * 3 + 2] += nz
  }
  for (let i = 0; i < count; i += 1) {
    const x = normals[i * 3]
    const y = normals[i * 3 + 1]
    const z = normals[i * 3 + 2]
    const len = Math.hypot(x, y, z) || 1
    normals[i * 3] = x / len
    normals[i * 3 + 1] = y / len
    normals[i * 3 + 2] = z / len
  }
  return normals
}

function bodyTris() {
  if (wound) return wound
  const normals = computeNormals(rest, bodyIndices, rest.length / 3)
  let z = -Infinity
  let index = 0
  for (let i = 0; i < bodyCount; i += 1) {
    if (region[i] !== CHEST) continue
    if (rest[i * 3 + 2] > z) {
      z = rest[i * 3 + 2]
      index = i
    }
  }
  wound = bodyIndices
  if (normals[index * 3 + 2] < 0) {
    wound = bodyIndices.slice()
    for (let i = 0; i < wound.length; i += 3) {
      const swap = wound[i + 1]
      wound[i + 1] = wound[i + 2]
      wound[i + 2] = swap
    }
  }
  return wound
}

function skinMatrices(bones: Float32Array, pose: Map<number, [number, number, number]>) {
  const worlds: THREE.Matrix4[] = []
  const skins: THREE.Matrix4[] = []
  for (let i = 0; i < boneNames.length; i += 1) {
    const parent = boneParents[i]
    const restV = new THREE.Vector3(bones[i * 3], bones[i * 3 + 1], bones[i * 3 + 2])
    const parentRest = parent >= 0
      ? new THREE.Vector3(bones[parent * 3], bones[parent * 3 + 1], bones[parent * 3 + 2])
      : new THREE.Vector3()
    const rot = pose.get(i) ?? [0, 0, 0]
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'XYZ'))
    local.setPosition(restV.clone().sub(parentRest))
    const world = parent >= 0 ? new THREE.Matrix4().multiplyMatrices(worlds[parent], local) : local
    worlds.push(world)
    const inv = new THREE.Matrix4().makeTranslation(-restV.x, -restV.y, -restV.z)
    skins.push(new THREE.Matrix4().multiplyMatrices(world, inv))
  }
  return skins.map((matrix) => matrix.elements)
}

function applySkin(pos: Float32Array, count: number, joints: Uint8Array, weights: Uint8Array, mats: number[][], source?: Uint32Array) {
  const out = new Float32Array(pos.length)
  const n = source ? source.length : count
  for (let i = 0; i < n; i += 1) {
    const src = source ? source[i] : i
    const x = pos[i * 3]
    const y = pos[i * 3 + 1]
    const z = pos[i * 3 + 2]
    const o = src * 4
    const w0 = weights[o]
    const w1 = weights[o + 1]
    const w2 = weights[o + 2]
    const w3 = weights[o + 3]
    const sum = w0 + w1 + w2 + w3 || 1
    let ox = 0
    let oy = 0
    let oz = 0
    const blend = (joint: number, w: number) => {
      if (w === 0) return
      const m = mats[joint]
      const tw = w / sum
      ox += tw * (m[0] * x + m[4] * y + m[8] * z + m[12])
      oy += tw * (m[1] * x + m[5] * y + m[9] * z + m[13])
      oz += tw * (m[2] * x + m[6] * y + m[10] * z + m[14])
    }
    blend(joints[o], w0)
    blend(joints[o + 1], w1)
    blend(joints[o + 2], w2)
    blend(joints[o + 3], w3)
    out[i * 3] = ox
    out[i * 3 + 1] = oy
    out[i * 3 + 2] = oz
  }
  return out
}

function poseMap(name: Params['bodyPose']) {
  const pose = new Map<number, [number, number, number]>()
  const set = (index: number, x: number, y = 0, z = 0) => pose.set(index, [x, y, z])
  if (name === 'hip') {
    set(ARM_L, 0.05, 0.22, -0.22)
    set(FORE_L, 0.55, 0.05, -0.82)
    set(HAND_L, 0.15, 0.25, 0.35)
  } else if (name === 'walk') {
    set(THIGH_L, -0.62)
    set(CALF_L, 0.42)
    set(FOOT_L, -0.2)
    set(THIGH_R, 0.48)
    set(CALF_R, 0.18)
    set(ARM_R, -0.55)
    set(ARM_L, 0.5)
    set(FORE_R, 0.25)
    set(FORE_L, 0.15)
    set(CHEST_B, 0.04, 0.18, 0)
  } else if (name === 'sit') {
    set(THIGH_L, -1.42, 0.05, -0.04)
    set(THIGH_R, -1.42, -0.05, 0.04)
    set(CALF_L, 1.55)
    set(CALF_R, 1.55)
    set(FOOT_L, 0.15)
    set(FOOT_R, 0.15)
    set(ARM_L, -0.45, 0.1, 0.18)
    set(ARM_R, -0.45, -0.1, -0.18)
    set(FORE_L, 0.7)
    set(FORE_R, 0.7)
  }
  return pose
}

type Level = {
  s: number
  hipY: number
  waistY: number
  bustY: number
  kneeY: number
  ankleY: number
  neckY: number
  headY: number
  shoulderY: number
  shoulderX: number
  eyeY: number
  mouthY: number
  frontZ: number
  backZ: number
  pelvisZ: number
  totalH: number
}

function sphereMesh(cx: number, cy: number, cz: number, radius: number, colorId: Part['material'], id: string, segs = 14, rings = 10): Part {
  const positions: number[] = []
  const indices: number[] = []
  for (let y = 0; y <= rings; y += 1) {
    const v = y / rings
    const phi = v * Math.PI
    for (let x = 0; x <= segs; x += 1) {
      const u = x / segs
      const theta = u * TAU
      positions.push(
        cx + Math.cos(theta) * Math.sin(phi) * radius,
        cy + Math.cos(phi) * radius,
        cz + Math.sin(theta) * Math.sin(phi) * radius,
      )
    }
  }
  const stride = segs + 1
  for (let y = 0; y < rings; y += 1) {
    for (let x = 0; x < segs; x += 1) {
      const a = y * stride + x
      indices.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1)
    }
  }
  const pos = Float32Array.from(positions)
  const idx = Uint32Array.from(indices)
  return {
    id,
    bone: 'head',
    material: colorId,
    roughness: colorId === 'pupil' ? 0.2 : 0.24,
    sheen: 0.2,
    positions: pos,
    normals: computeNormals(pos, idx, pos.length / 3),
    indices: idx,
  }
}

function hairStyles(style: Params['hairStyle'], s: number) {
  if (style === 'crop') return { len: 2.2 * s, bangs: 1.5 * s, wave: 0.08 * s, tail: 0, bun: false }
  if (style === 'bob') return { len: 9 * s, bangs: 3.2 * s, wave: 0.2 * s, tail: 0, bun: false }
  if (style === 'ponytail') return { len: 3.3 * s, bangs: 2.6 * s, wave: 0.12 * s, tail: 18 * s, bun: false }
  if (style === 'bun') return { len: 2.6 * s, bangs: 2.1 * s, wave: 0.06 * s, tail: 0, bun: true }
  if (style === 'waves') return { len: 23 * s, bangs: 3.4 * s, wave: 0.9 * s, tail: 0, bun: false }
  return { len: 25 * s, bangs: 3.2 * s, wave: 0.24 * s, tail: 0, bun: false }
}

export function buildFigure(input: Params): FigureModel {
  const p = sanitizeParams(input)
  const count = rest.length / 3
  const pos = new Float32Array(rest)
  const bones = new Float32Array(boneRest)
  const s = p.heightIn / marks.height
  for (let i = 0; i < pos.length; i += 1) pos[i] *= s
  for (let i = 0; i < bones.length; i += 1) bones[i] *= s
  const hip0 = marks.hipY * s
  const total0 = marks.height * s
  for (let i = 0; i < count; i += 1) pos[i * 3 + 1] = mapY(pos[i * 3 + 1], hip0, total0, p.legRatio)
  for (let i = 0; i < boneNames.length; i += 1) {
    bones[i * 3 + 1] = mapY(bones[i * 3 + 1], hip0, total0, p.legRatio)
  }
  const yOf = (value: number) => mapY(value * s, hip0, total0, p.legRatio)
  const L: Level = {
    s,
    hipY: yOf(marks.hipY),
    waistY: yOf(marks.waistY),
    bustY: yOf(marks.bustY),
    kneeY: yOf(marks.kneeY),
    ankleY: yOf(marks.ankleY),
    neckY: yOf(marks.neckY),
    headY: yOf(marks.headY),
    shoulderY: yOf(marks.shoulderY),
    shoulderX: marks.shoulderX * s,
    eyeY: yOf(marks.eyeY),
    mouthY: yOf(marks.mouthY),
    frontZ: marks.frontZ * s,
    backZ: marks.backZ * s,
    pelvisZ: marks.pelvisZ * s,
    totalH: total0,
  }
  for (let i = 0; i < count; i += 1) {
    if (region[i] === TEETH) pos[i * 3 + 2] -= 0.07 * s
  }

  const bind = new Float32Array(pos)
  shapeBody(pos, bones, p, L)
  smoothDisplacement(pos, bind)
  separateThighs(pos, p, L)
  clearArms(pos, L)
  const normals = computeNormals(pos, bodyTris(), count)
  orientCheck(normals)

  const metrics = measure(pos, bones, L)
  const clothes = garments(pos, normals, p, L)
  const hair = buildHair(pos, normals, p, L)
  const mats = skinMatrices(bones, poseMap(p.bodyPose))
  const posed = applySkin(pos, count, skinJoints, skinWeights, mats)
  for (const shell of clothes) {
    shell.positions = shell.rigidBone === undefined
      ? applySkin(shell.positions, shell.positions.length / 3, skinJoints, skinWeights, mats, shell.source)
      : skinRigid(shell.positions, shell.rigidBone, mats)
  }
  for (const shell of hair) shell.positions = skinHair(shell.positions, mats)

  let minY = Infinity
  for (let i = 0; i < bodyCount; i += 1) minY = Math.min(minY, posed[i * 3 + 1])
  const drop = minY
  if (drop !== 0) {
    for (let i = 0; i < bodyCount * 3; i += 3) posed[i + 1] -= drop
    for (const shell of clothes) shiftY(shell.positions, -drop)
    for (const shell of hair) shiftY(shell.positions, -drop)
  }

  const parts: Part[] = []
  const bodyPos = posed
  const bodyN = computeNormals(bodyPos, joinIndex(bodyTris(), joinIndex(joinIndex(eyeLIndices, eyeRIndices), joinIndex(joinIndex(lashLIndices, lashRIndices), teethIndices))), count)
  parts.push({
    id: 'body',
    bone: 'hips',
    material: 'skin',
    roughness: 0.46,
    sheen: 0.5,
    positions: bodyPos,
    normals: bodyN,
    indices: bodyTris(),
    colors: faceColors(bind, L),
  })
  pushMesh(parts, 'eyes', 'sclera', 0.16, 0.15, bodyPos, bodyN, joinIndex(eyeLIndices, eyeRIndices))
  pushMesh(parts, 'lashes', 'lash', 0.55, 0.2, bodyPos, bodyN, joinIndex(lashLIndices, lashRIndices))
  pushMesh(parts, 'teeth', 'teeth', 0.34, 0.05, bodyPos, bodyN, teethIndices)
  parts.push(...eyeDetails(bodyPos, eyeLIndices, 'l'), ...eyeDetails(bodyPos, eyeRIndices, 'r'))
  for (const shell of hair) {
    shell.normals = computeNormals(shell.positions, shell.indices, shell.positions.length / 3)
    parts.push(shell)
  }
  for (const shell of clothes) {
    shell.normals = computeNormals(shell.positions, shell.indices, shell.positions.length / 3)
    parts.push(shell)
  }
  if (p.bodyPose === 'sit') parts.push(seatFor(bodyPos))

  let maxY = 0
  let span = 12
  for (let i = 0; i < bodyCount; i += 1) {
    maxY = Math.max(maxY, bodyPos[i * 3 + 1])
    span = Math.max(span, Math.hypot(bodyPos[i * 3], bodyPos[i * 3 + 2]) * 2)
  }
  const modelBones: Bone[] = boneNames.map((name, index) => ({
    name: name as BoneName,
    parent: boneParents[index] >= 0 ? boneNames[boneParents[index]] as BoneName : null,
    position: [bones[index * 3], bones[index * 3 + 1] - drop, bones[index * 3 + 2]],
    rotation: poseMap(p.bodyPose).get(index) ?? [0, 0, 0],
  }))
  return {
    parts,
    bones: modelBones,
    pose: { height: Math.max(maxY, 24), span, platformR: Math.max(20, span * 0.62) },
    metrics: { ...metrics, height: p.heightIn },
  }
}

function skinHair(pos: Float32Array, mats: number[][]) {
  return skinRigid(pos, HEAD_B, mats)
}

function skinRigid(pos: Float32Array, bone: number, mats: number[][]) {
  const count = pos.length / 3
  const joints = new Uint8Array(count * 4)
  const weights = new Uint8Array(count * 4)
  for (let i = 0; i < count; i += 1) {
    joints[i * 4] = bone
    weights[i * 4] = 255
  }
  return applySkin(pos, count, joints, weights, mats)
}

function shiftY(pos: Float32Array, dy: number) {
  for (let i = 1; i < pos.length; i += 3) pos[i] += dy
}

function joinIndex(a: Uint32Array, b: Uint32Array) {
  const out = new Uint32Array(a.length + b.length)
  out.set(a, 0)
  out.set(b, a.length)
  return out
}

function pushMesh(parts: Part[], id: string, material: Part['material'], roughness: number, sheen: number, pos: Float32Array, normals: Float32Array, indices: Uint32Array) {
  if (indices.length === 0) return
  parts.push({ id, bone: 'head', material, roughness, sheen, positions: pos, normals, indices })
}

function orientCheck(normals: Float32Array) {
  let z = -Infinity
  let index = 0
  for (let i = 0; i < bodyCount; i += 1) {
    if (region[i] !== CHEST) continue
    if (rest[i * 3 + 2] > z) {
      z = rest[i * 3 + 2]
      index = i
    }
  }
  if (normals[index * 3 + 2] < 0) {
    for (let i = 0; i < normals.length; i += 1) normals[i] *= -1
  }
}

function shapeBody(pos: Float32Array, bones: Float32Array, p: Params, L: Level) {
  const hipPush = (p.hipIn - 39) / TAU
  const waistPush = (p.waistIn - 27) / TAU
  const shoulderPush = (p.shoulderIn - 15) / 2
  const armPush = (p.armIn - 11) / TAU
  const upperPush = (p.upperThigh - 23.5) / TAU
  const outerPush = (p.outerThigh - 23) / TAU
  const innerPush = (p.innerThigh - 20) / TAU
  const thighPush = (p.thighIn - 22.5) / TAU
  const kneePush = (p.kneeSize - 14) / TAU
  const calfPush = (p.calfSize - 14.5) / TAU
  const bustPush = (p.bustIn - 37) / TAU + 0.42
  const ribPush = (bandCircumference(p) - 34.6) / TAU * 0.4
  const hipCenter = L.hipY + (0.42 - p.hipTilt) * 2.4 + (0.5 - p.hipAngle) * 1.2
  const bellyAmp = { flat: 0.22, soft: 0.95, round: 1.5, large: 2.1 }[p.bellyType]
  const bellyAmount = p.bellySize * bellyAmp * 6.4 * L.s
  const bellyY = lerp(L.bustY - 0.4 * L.s, L.hipY - 0.8 * L.s, p.bellySit)
  const soft = (p.weight - 0.32) * 1.7
  const spread = lerp(2.15, 4.5, p.bustSpread) * L.s
  const lobeY = L.bustY + (p.bustHeight - 0.62) * 4.2 * L.s
  const lobeZ = L.pelvisZ + L.s * 0.4
  const sigma = lerp(3.5, 2.7, p.bustShape) * L.s
  const buttAmount = Math.max(0, p.butt - 0.1) * lerp(2.3, 5.2, p.cheekRound) * L.s * lerp(0.72, 1.25, p.cheekMatch)
  const buttY = L.hipY + (p.cheekHeight - 0.5) * 3.6 * L.s
  const buttSpread = lerp(2, 3.5, p.cheekMatch) * L.s * (1 + Math.max(0, hipPush) * 0.06)
  const buttZ = L.backZ + 0.2 * L.s
  const fupaAmount = p.fupa * 3.5 * L.s
  for (let i = 0; i < bodyCount; i += 1) {
    const r = region[i]
    if (r > FOOT) continue
    let x = pos[i * 3]
    let y = pos[i * 3 + 1]
    let z = pos[i * 3 + 2]
    const side = x >= 0 ? 1 : -1
    let dx = x
    let dz = z - L.pelvisZ
    let horiz = Math.hypot(dx, dz) || 1

    if ((r === PELVIS || r === BELLY || r === THIGH || r === CHEST) && horiz > 0.35) {
      const below = clamp((hipCenter - y) / (20 * L.s), 0, 1)
      const above = clamp((y - hipCenter) / (8 * L.s), 0, 1)
      const taper = (1 - below ** 1.35) * (1 - above * 0.75)
      const reach = smoothstep(1.1 * L.s, 3.6 * L.s, horiz)
      let w = taper * reach
      if (r === CHEST) w *= 0.18
      if (r === THIGH && y < L.kneeY + 2) w *= 0.35
      const tiltZ = (p.hipTilt - 0.4) * 0.35
      x += (dx / horiz) * hipPush * w
      z += (dz / horiz) * hipPush * w * 0.82 + tiltZ * hipPush * w * 0.2
    }

    if (r === CHEST || r === BELLY || r === PELVIS || r === NECK) {
      const w = Math.exp(-((y - L.waistY) ** 2) / (2 * (3.2 * L.s) ** 2))
      const lateral = Math.min(1, Math.abs(x) / (4.2 * L.s))
      x += (dx / horiz) * waistPush * w * (0.4 + 0.6 * lateral)
      z += (dz / horiz) * waistPush * w * 0.75
    }

    if (r === CHEST || r === BELLY || (r === NECK && y < L.neckY)) {
      const gy = Math.exp(-((y - L.bustY) ** 2) / (2 * (3.8 * L.s) ** 2))
      x += (dx / horiz) * ribPush * gy * 0.65
      z += (dz / horiz) * ribPush * gy * 0.45
      if (z > L.pelvisZ && (r === CHEST || (r === BELLY && y > L.waistY - 1))) {
        const sy = sigma * lerp(1, 1.45, p.bustShape)
        for (const lobe of [-1, 1]) {
          const lx = x - lobe * spread
          const ly = y - lobeY
          const lz = z - lobeZ
          const g = Math.exp(-(lx * lx) / (2 * sigma * sigma) - (ly * ly) / (2 * sy * sy) - (lz * lz) / (2 * (sigma * 0.85) ** 2))
          const lift = (0.42 - p.bustAngle) * bustPush
          x += (lx / sigma) * bustPush * g * 0.22
          y += lift * g * 0.55 + (ly / sy) * bustPush * g * 0.08
          z += bustPush * g * lerp(0.82, 1, p.bustShape)
        }
      }
    }

    if ((r === BELLY || r === PELVIS || r === CHEST) && z > L.pelvisZ - 0.2) {
      const cz = L.pelvisZ - 1.1 * L.s
      const bx = x
      const by = y - bellyY
      const bz = z - cz
      const dist = Math.hypot(bx, by, bz) || 1
      const sg = (3.3 + bellyAmount * 0.18) * L.s
      const g = Math.exp(-(bx * bx + by * by * 0.65 + bz * bz * 0.4) / (2 * sg * sg))
      x += (bx / dist) * bellyAmount * g
      y += (by / dist) * bellyAmount * g * 0.28
      z += (Math.max(bz, 0.3) / dist) * bellyAmount * g
      if (p.folds > 0.02 && r !== CHEST) {
        const ripple = Math.sin((y - bellyY) * (1.7 / L.s)) * p.folds * p.folds * 0.62 * L.s
        x += (dx / horiz) * ripple * g
        z += (dz / horiz) * ripple * g
      }
    }

    if (r === PELVIS || r === BELLY) {
      const fy = L.hipY - 0.4 * L.s
      const g = Math.exp(-((y - fy) ** 2) / (2 * (1.8 * L.s) ** 2) - (x * x) / (2 * (2.4 * L.s) ** 2))
      if (z > L.pelvisZ) z += fupaAmount * g
    }

    if (r === PELVIS || r === THIGH) {
      for (const lobe of [-1, 1]) {
        const lx = x - lobe * buttSpread
        const ly = y - buttY
        const lz = z - buttZ
        if (Math.abs(x) < 0.4 * L.s) continue
        const g = Math.exp(-(lx * lx) / (2 * (2.4 * L.s) ** 2) - (ly * ly) / (2 * (2.8 * L.s) ** 2) - (lz * lz) / (2 * (2.2 * L.s) ** 2))
        x += Math.sign(lobe) * buttAmount * g * 0.28
        z -= buttAmount * g
      }
    }

    const leg = r === THIGH || r === CALF
    if (leg || r === FOOT) {
      const bone = side > 0 ? THIGH_L : THIGH_R
      const ax = bones[bone * 3]
      const ay = bones[bone * 3 + 1]
      const az = bones[bone * 3 + 2]
      const bx = bones[(bone + 1) * 3]
      const by = bones[(bone + 1) * 3 + 1]
      const bz = bones[(bone + 1) * 3 + 2]
      const hit = closest(x, y, z, ax, ay, az, bx, by, bz)
      const radial = Math.hypot(hit.dx, hit.dy, hit.dz) || 1
      const ux = hit.dx / radial
      const lateral = ux * side
      const along = clamp((y - L.kneeY) / (L.hipY - L.kneeY || 1), 0, 1)
      const upperF = Math.exp(-(hit.t ** 2) / 0.22)
      const midF = Math.exp(-((hit.t - 0.42) ** 2) / 0.2)
      const outerF = clamp(lateral, 0, 1)
      const innerF = clamp(-lateral, 0, 1)
      const column = lerp(0.55, 1, along)
      const tapered = lerp(0.22, 1, along)
      const shape = lerp(tapered, column, p.thighShape)
      let push = 0
      if (r === THIGH) {
        push = upperPush * upperF * 1.05 + thighPush * midF * 0.9 + outerPush * outerF * (0.4 + 0.7 * upperF) + innerPush * innerF * (0.35 + 0.65 * upperF)
        push *= shape
      }
      const kneeF = Math.exp(-((y - L.kneeY) ** 2) / (2 * (2.3 * L.s) ** 2))
      push += kneePush * kneeF
      if (r === CALF || r === FOOT) {
        const calfBone = side > 0 ? CALF_L : CALF_R
        const c0 = calfBone * 3
        const c1 = (calfBone + 1) * 3
        const ch = closest(x, y, z, bones[c0], bones[c0 + 1], bones[c0 + 2], bones[c1], bones[c1 + 1], bones[c1 + 2])
        const cr = Math.hypot(ch.dx, ch.dy, ch.dz) || 1
        const calfF = Math.exp(-((ch.t - 0.42) ** 2) / 0.16)
        x += (ch.dx / cr) * calfPush * calfF
        y += (ch.dy / cr) * calfPush * calfF * 0.2
        z += (ch.dz / cr) * calfPush * calfF
      }
      x += ux * push
      y += (hit.dy / radial) * push * 0.12
      z += (hit.dz / radial) * push
      if (soft !== 0 && r !== FOOT) {
        x += ux * soft * 0.45
        z += (hit.dz / radial) * soft * 0.45
      }
    }

    if (r === ARM_U || r === ARM_F || r === HAND || r === CHEST || r === NECK) {
      const wShoulder = Math.exp(-((y - L.shoulderY) ** 2) / (2 * (3 * L.s) ** 2))
      const armSide = x >= 0 ? 1 : -1
      const follow = r === ARM_U ? 0.8 : r === ARM_F ? 0.42 : r === HAND ? 0.18 : wShoulder
      x += armSide * shoulderPush * follow
    }

    if (r === ARM_U || r === ARM_F || r === HAND) {
      const arm = side > 0 ? ARM_L : ARM_R
      const a0 = arm * 3
      const a1 = (arm + 1) * 3
      const a2 = (arm + 2) * 3
      const upper = closest(x, y, z, bones[a0], bones[a0 + 1], bones[a0 + 2], bones[a1], bones[a1 + 1], bones[a1 + 2])
      const lower = closest(x, y, z, bones[a1], bones[a1 + 1], bones[a1 + 2], bones[a2], bones[a2 + 1], bones[a2 + 2])
      const use = r === ARM_U ? upper : lower
      const radial = Math.hypot(use.dx, use.dy, use.dz) || 1
      const gain = r === HAND ? 0.32 : r === ARM_F ? 0.78 : 1
      x += (use.dx / radial) * armPush * gain
      y += (use.dy / radial) * armPush * gain * 0.15
      z += (use.dz / radial) * armPush * gain
    }

    if (soft !== 0 && (r === CHEST || r === BELLY || r === PELVIS || r === NECK)) {
      x += (dx / horiz) * soft * 0.55
      z += (dz / horiz) * soft * 0.4
    }

    pos[i * 3] = x
    pos[i * 3 + 1] = y
    pos[i * 3 + 2] = z
  }
}

function closest(px: number, py: number, pz: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  const abx = bx - ax
  const aby = by - ay
  const abz = bz - az
  const ab2 = abx * abx + aby * aby + abz * abz || 1
  let t = ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / ab2
  if (t < 0) t = 0
  if (t > 1) t = 1
  const cx = ax + abx * t
  const cy = ay + aby * t
  const cz = az + abz * t
  return { t, dx: px - cx, dy: py - cy, dz: pz - cz }
}

function smoothDisplacement(pos: Float32Array, bind: Float32Array) {
  const disp = new Float32Array(bodyCount * 3)
  for (let i = 0; i < bodyCount * 3; i += 1) disp[i] = pos[i] - bind[i]
  for (let pass = 0; pass < 2; pass += 1) {
    const next = disp.slice()
    for (let i = 0; i < bodyCount; i += 1) {
      const lam = SMOOTH[region[i]] ?? 0
      if (lam <= 0) continue
      const start = neighbors.offsets[i]
      const end = neighbors.offsets[i + 1]
      if (end <= start) continue
      let x = 0
      let y = 0
      let z = 0
      for (let k = start; k < end; k += 1) {
        const j = neighbors.flat[k] * 3
        x += disp[j]
        y += disp[j + 1]
        z += disp[j + 2]
      }
      const n = end - start
      next[i * 3] = disp[i * 3] * (1 - lam) + (x / n) * lam
      next[i * 3 + 1] = disp[i * 3 + 1] * (1 - lam) + (y / n) * lam
      next[i * 3 + 2] = disp[i * 3 + 2] * (1 - lam) + (z / n) * lam
    }
    disp.set(next)
  }
  for (let i = 0; i < bodyCount * 3; i += 1) pos[i] = bind[i] + disp[i]
}

function separateThighs(pos: Float32Array, p: Params, L: Level) {
  const gap = (p.thighGap - 0.28) * 8
  for (let i = 0; i < bodyCount; i += 1) {
    const r = region[i]
    if (r !== THIGH && r !== CALF && r !== FOOT && r !== PELVIS) continue
    const y = pos[i * 3 + 1]
    const w = r === PELVIS ? smoothstep(L.hipY + 0.4, L.hipY - 3.5, y) * 0.35 : smoothstep(L.hipY - 0.6, L.hipY - 6, y)
    const side = pos[i * 3] >= 0 ? 1 : -1
    pos[i * 3] += side * gap * w
    if (r === THIGH || r === CALF) {
      const floor = side * (0.4 + Math.max(0, p.thighGap) * 0.55)
      if (side > 0 && pos[i * 3] < floor) pos[i * 3] = lerp(pos[i * 3], floor, 0.75 * w)
      if (side < 0 && pos[i * 3] > floor) pos[i * 3] = lerp(pos[i * 3], floor, 0.75 * w)
    }
  }
}

function clearArms(pos: Float32Array, L: Level) {
  const bins = 32
  const maxX = new Float32Array(bins)
  for (let i = 0; i < bodyCount; i += 1) {
    const r = region[i]
    if (r !== CHEST && r !== BELLY && r !== PELVIS && r !== NECK) continue
    const b = clamp(Math.round((pos[i * 3 + 1] / L.totalH) * (bins - 1)), 0, bins - 1)
    maxX[b] = Math.max(maxX[b], Math.abs(pos[i * 3]))
  }
  for (let i = 1; i < bins - 1; i += 1) maxX[i] = (maxX[i - 1] + maxX[i] + maxX[i + 1]) / 3
  for (let i = 0; i < bodyCount; i += 1) {
    const r = region[i]
    if (r !== ARM_U && r !== ARM_F && r !== HAND) continue
    const y = pos[i * 3 + 1]
    const b = clamp(Math.round((y / L.totalH) * (bins - 1)), 0, bins - 1)
    const limit = maxX[b] + 0.85
    const x = pos[i * 3]
    if (Math.abs(x) >= limit) continue
    const follow = r === HAND ? 1 : r === ARM_F ? 0.72 : 0.38
    pos[i * 3] = lerp(x, Math.sign(x || 1) * limit, follow)
  }
}

function measure(pos: Float32Array, bones: Float32Array, L: Level) {
  let hipMax = 0
  let hipMin = 0
  let thigh = 0
  let bustFront = -Infinity
  let bustBack = Infinity
  for (let i = 0; i < bodyCount; i += 1) {
    const r = region[i]
    const x = pos[i * 3]
    const y = pos[i * 3 + 1]
    const z = pos[i * 3 + 2]
    if ((r === PELVIS || r === THIGH || r === BELLY) && Math.abs(y - L.hipY) < 3.2) {
      hipMax = Math.max(hipMax, x)
      hipMin = Math.min(hipMin, x)
    }
    if (r === THIGH) {
      const side = x >= 0 ? THIGH_L : THIGH_R
      const dx = x - bones[side * 3]
      const dy = y - bones[side * 3 + 1]
      const dz = z - bones[side * 3 + 2]
      thigh = Math.max(thigh, Math.hypot(dx, dy, dz))
    }
    if ((r === CHEST || r === BELLY) && Math.abs(y - L.bustY) < 2.5) {
      bustFront = Math.max(bustFront, z)
      bustBack = Math.min(bustBack, z)
    }
  }
  return {
    height: L.totalH,
    hipWidth: hipMax - hipMin,
    thighWidth: thigh * 2,
    bustDepth: bustFront - bustBack,
  }
}

type Shell = Part & { source?: Uint32Array; rigidBone?: number }

function latheGarment(pos: Float32Array, L: Level, flare: number, length: number, id: string, material: Part['material'], roughness: number): Shell | null {
  const bins = 64
  const pick = new Array<number>(bins).fill(-1)
  const score = new Array<number>(bins).fill(Infinity)
  for (let i = 0; i < bodyCount; i += 1) {
    const part = region[i]
    if (part !== PELVIS && part !== BELLY) continue
    const y = pos[i * 3 + 1]
    if (Math.abs(y - L.hipY) > 2.2) continue
    const ang = Math.atan2(pos[i * 3], pos[i * 3 + 2])
    const bin = Math.floor(((ang + Math.PI) / TAU) * bins) % bins
    const dist = Math.abs(y - L.hipY)
    if (dist < score[bin]) {
      score[bin] = dist
      pick[bin] = i
    }
  }
  const steps = 8
  const positions: number[] = []
  const samples = pick.filter((index) => index >= 0)
  for (let b = 0; b < bins; b += 1) {
    const ang = ((b + 0.5) / bins) * TAU - Math.PI
    let index = -1
    let best = Infinity
    for (const candidate of samples) {
      let delta = Math.abs(Math.atan2(pos[candidate * 3], pos[candidate * 3 + 2]) - ang)
      if (delta > Math.PI) delta = TAU - delta
      if (delta < best) {
        best = delta
        index = candidate
      }
    }
    const base = index >= 0 ? Math.hypot(pos[index * 3], pos[index * 3 + 2]) || 1 : 6.5 * L.s
    const yTop = L.hipY + 1.6 * L.s
    const drop = Math.max(length, yTop - (L.kneeY - 1.2 * L.s))
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps
      const eased = t * t * (3 - 2 * t)
      const radius = lerp(base + 0.35 * L.s, Math.max(base + 0.8 * L.s, 7.4 * L.s) + flare, eased)
      positions.push(Math.sin(ang) * radius, yTop - t * drop, Math.cos(ang) * radius)
    }
  }
  const indices: number[] = []
  const stride = steps + 1
  for (let b = 0; b < bins; b += 1) {
    const next = (b + 1) % bins
    for (let s = 0; s < steps; s += 1) {
      const a = b * stride + s
      const c = next * stride + s
      indices.push(a, c, a + 1, a + 1, c, c + 1)
    }
  }
  const out = Float32Array.from(positions)
  const idx = Uint32Array.from(indices)
  return {
    id,
    bone: 'hips',
    material,
    roughness,
    sheen: 0.2,
    positions: out,
    normals: computeNormals(out, idx, out.length / 3),
    indices: idx,
    rigidBone: 0,
  }
}

function garments(pos: Float32Array, normals: Float32Array, p: Params, L: Level) {
  const y = (i: number) => pos[i * 3 + 1]
  const r = (i: number) => region[i]
  const torso = (i: number) => r(i) === CHEST || r(i) === BELLY || (r(i) === PELVIS && y(i) > L.hipY - 2.2)
  const legs = (i: number) => r(i) === PELVIS || r(i) === THIGH || (r(i) === CALF && y(i) > L.ankleY + 1.15) || (r(i) === BELLY && y(i) < L.waistY + 0.4)
  const sleeves = (i: number) => r(i) === ARM_U
  const longSleeves = (i: number) => r(i) === ARM_U || r(i) === ARM_F
  const feet = (i: number) => r(i) === FOOT || (r(i) === CALF && y(i) < L.ankleY + 1.7)
  const shells: Shell[] = []
  const add = (id: string, material: Part['material'], mask: (i: number) => boolean, roughness: number, flare = 0, thickness = 0.22) => {
    const shell = extrude(pos, normals, L, id, material, mask, roughness, flare, thickness)
    if (shell) shells.push(shell)
  }
  if (p.outfit === 'casual') {
    add('tee', 'primary', (i) => torso(i) || sleeves(i), 0.78, 0, 0.26)
    add('jeans', 'secondary', legs, 0.72, 0, 0.18)
  } else if (p.outfit === 'dress') {
    add('dress', 'primary', (i) => torso(i) || sleeves(i) || r(i) === PELVIS || r(i) === THIGH || (r(i) === CALF && y(i) > L.ankleY + 2), 0.58, 3.2, 0.22)
  } else if (p.outfit === 'gym') {
    add('sport-top', 'primary', (i) => r(i) === CHEST || sleeves(i) || (r(i) === BELLY && y(i) > L.waistY + 2.1), 0.42, 0, 0.18)
    add('leggings', 'secondary', (i) => r(i) === PELVIS || r(i) === THIGH || (r(i) === CALF && y(i) > L.ankleY + 0.8) || (r(i) === BELLY && y(i) < L.waistY + 1.1), 0.38, 0, 0.16)
  } else if (p.outfit === 'swim') {
    add('swimsuit', 'primary', (i) => r(i) === CHEST || r(i) === BELLY || r(i) === PELVIS || (r(i) === THIGH && y(i) > L.kneeY + 1.5), 0.32, 0, 0.16)
  } else if (p.outfit === 'skirt') {
    add('top', 'primary', (i) => torso(i) || sleeves(i), 0.64, 0, 0.24)
    const skirt = latheGarment(pos, L, 6.5, Math.max(12, L.hipY - L.kneeY - 1), 'skirt', 'secondary', 0.6)
    if (skirt) shells.push(skirt)
  } else if (p.outfit === 'shorts') {
    add('tank', 'primary', (i) => r(i) === CHEST || r(i) === BELLY || (r(i) === PELVIS && y(i) > L.hipY - 0.3), 0.7, 0, 0.22)
    add('shorts', 'secondary', (i) => r(i) === PELVIS || (r(i) === THIGH && y(i) > L.hipY - 7), 0.68, 0.4, 0.18)
  } else if (p.outfit === 'gown') {
    add('gown', 'primary', (i) => r(i) === NECK || torso(i) || longSleeves(i) || r(i) === PELVIS || r(i) === THIGH || r(i) === CALF || r(i) === FOOT, 0.5, 6.5, 0.22)
  } else {
    add('pajama-top', 'primary', (i) => torso(i) || longSleeves(i), 0.8, 0, 0.24)
    add('pajama-pants', 'secondary', legs, 0.8, 0, 0.18)
  }
  if (p.outfit !== 'swim' && p.outfit !== 'gown') {
    add('shoes', 'shoe', feet, 0.48, 0, 0.22)
    const sole = extrude(pos, normals, L, 'sole', 'sole', (i) => r(i) === FOOT && normals[i * 3 + 1] < -0.15, 0.76, 0, 0.14, true)
    if (sole) {
      for (let i = 1; i < sole.positions.length; i += 3) sole.positions[i] -= 0.2
      shells.push(sole)
    }
  }
  return shells
}

function extrude(
  pos: Float32Array,
  normals: Float32Array,
  L: Level,
  id: string,
  material: Part['material'],
  mask: (i: number) => boolean,
  roughness: number,
  flare: number,
  thickness: number,
  allowEmpty = false,
): Shell | null {
  const tris = bodyTris()
  const map = new Map<number, number>()
  const positions: number[] = []
  const source: number[] = []
  const indices: number[] = []
  for (let f = 0; f < tris.length; f += 3) {
    const a = tris[f]
    const b = tris[f + 1]
    const c = tris[f + 2]
    if ((mask(a) ? 1 : 0) + (mask(b) ? 1 : 0) + (mask(c) ? 1 : 0) < 2) continue
    const tri: number[] = []
    for (const v of [a, b, c]) {
      let next = map.get(v)
      if (next === undefined) {
        next = positions.length / 3
        map.set(v, next)
        source.push(v)
        let x = pos[v * 3]
        let y = pos[v * 3 + 1]
        let z = pos[v * 3 + 2]
        if (flare > 0 && y < L.hipY + 0.6) {
          const hem = Math.max(8, L.hipY - L.ankleY)
          const t = clamp((L.hipY + 0.3 - y) / hem, 0, 1)
          const eased = t * t * (3 - 2 * t)
          const current = Math.hypot(x, z) || 0.001
          const radius = lerp(current, Math.max(current, 7.2 * L.s) + flare, eased)
          x = (x / current) * radius
          z = (z / current) * radius
        }
        positions.push(x + normals[v * 3] * thickness, y + normals[v * 3 + 1] * thickness, z + normals[v * 3 + 2] * thickness)
      }
      tri.push(next)
    }
    indices.push(tri[0], tri[1], tri[2])
  }
  if (indices.length === 0) {
    if (allowEmpty) return null
    throw new Error(`empty garment ${id}`)
  }
  if (id !== 'sole' && material !== 'hair') tidyHem(positions, indices)
  const outPos = Float32Array.from(positions)
  const outIndex = Uint32Array.from(indices)
  return {
    id,
    bone: 'hips',
    material,
    roughness,
    sheen: material === 'primary' ? 0.28 : 0.12,
    positions: outPos,
    normals: computeNormals(outPos, outIndex, outPos.length / 3),
    indices: outIndex,
    source: Uint32Array.from(source),
  }
}

function faceColors(bind: Float32Array, L: Level) {
  const colors = new Float32Array(bodyCount * 3)
  colors.fill(1)
  let lipZ = -Infinity
  for (let i = 0; i < bodyCount; i += 1) {
    if (region[i] !== HEAD) continue
    if (Math.abs(bind[i * 3]) > 1.15 * L.s) continue
    if (Math.abs(bind[i * 3 + 1] - L.mouthY) > 0.55 * L.s) continue
    lipZ = Math.max(lipZ, bind[i * 3 + 2])
  }
  for (let i = 0; i < bodyCount; i += 1) {
    if (region[i] !== HEAD) continue
    const x = bind[i * 3]
    const y = bind[i * 3 + 1]
    const z = bind[i * 3 + 2]
    const ax = Math.abs(x)
    if (ax < 1.05 * L.s && Math.abs(y - L.mouthY) < 0.38 * L.s && z > lipZ - 0.42 * L.s) {
      colors[i * 3 + 1] = 0.58
      colors[i * 3 + 2] = 0.6
    } else if (ax > 0.45 * L.s && ax < 1.45 * L.s && y < L.eyeY - 0.15 * L.s && y > L.mouthY && z > lipZ - 1.2 * L.s) {
      colors[i * 3 + 1] = 0.93
      colors[i * 3 + 2] = 0.9
    }
  }
  const full = new Float32Array((rest.length / 3) * 3)
  full.fill(1)
  full.set(colors)
  return full
}

function eyeDetails(pos: Float32Array, indices: Uint32Array, side: 'l' | 'r') {
  let cx = 0
  let cy = 0
  let cz = 0
  const seen = new Set<number>()
  for (const index of indices) seen.add(index)
  for (const index of seen) {
    cx += pos[index * 3]
    cy += pos[index * 3 + 1]
    cz += pos[index * 3 + 2]
  }
  const n = seen.size || 1
  cx /= n
  cy /= n
  cz /= n
  let radius = 0.35
  let fx = cx
  let fy = cy
  let fz = cz
  let best = -Infinity
  for (const index of seen) {
    const x = pos[index * 3] - cx
    const y = pos[index * 3 + 1] - cy
    const z = pos[index * 3 + 2] - cz
    radius = Math.max(radius, Math.hypot(x, y, z))
    if (pos[index * 3 + 2] > best) {
      best = pos[index * 3 + 2]
      fx = pos[index * 3]
      fy = pos[index * 3 + 1]
      fz = pos[index * 3 + 2]
    }
  }
  const dx = fx - cx
  const dy = fy - cy
  const dz = fz - cz
  const len = Math.hypot(dx, dy, dz) || 1
  const irisAt = radius * 0.9
  const ix = cx + (dx / len) * irisAt
  const iy = cy + (dy / len) * irisAt
  const iz = cz + (dz / len) * irisAt
  const pupilAt = radius * 0.96
  return [
    sphereMesh(ix, iy, iz, radius * 0.32, 'iris', `iris-${side}`, 12, 8),
    sphereMesh(cx + (dx / len) * pupilAt, cy + (dy / len) * pupilAt, cz + (dz / len) * pupilAt, radius * 0.14, 'pupil', `pupil-${side}`, 10, 6),
    sphereMesh(ix + radius * 0.12, iy + radius * 0.14, iz + radius * 0.08, radius * 0.07, 'sclera', `catch-${side}`, 6, 4),
  ]
}

function buildHair(pos: Float32Array, normals: Float32Array, p: Params, L: Level): Shell[] {
  const style = hairStyles(p.hairStyle, L.s)
  const positions: number[] = []
  const indices: number[] = []
  const bins = 42
  const chosen = new Array<number>(bins).fill(-1)
  const score = new Array<number>(bins).fill(-Infinity)
  for (let i = 0; i < bodyCount; i += 1) {
    if (region[i] !== HEAD) continue
    const x = pos[i * 3]
    const y = pos[i * 3 + 1]
    const z = pos[i * 3 + 2]
    const ny = normals[i * 3 + 1]
    const nz = normals[i * 3 + 2]
    if (nz > 0.68 && y < L.eyeY + 0.15 * L.s) continue
    if (ny < -0.15 && y < L.mouthY) continue
    const ang = Math.atan2(x, z)
    const bin = Math.floor(((ang + Math.PI) / TAU) * bins) % bins
    const rank = y + ny * 2
    if (rank > score[bin]) {
      score[bin] = rank
      chosen[bin] = i
    }
  }
  const profile = radiusProfile(pos, L.totalH)
  for (const index of chosen) {
    if (index < 0) continue
    const x = pos[index * 3]
    const y = pos[index * 3 + 1]
    const z = pos[index * 3 + 2]
    const nx = normals[index * 3]
    const ny = normals[index * 3 + 1]
    const nz = normals[index * 3 + 2]
    const ang = Math.atan2(x, z)
    const front = Math.cos(ang)
    const bangs = front > 0.5 && y > L.eyeY + 0.9 * L.s
    const length = bangs ? Math.min(style.bangs, 2.4 * L.s) : style.len
    growRibbon(positions, indices, x + nx * 0.28, y + ny * 0.28, z + nz * 0.28, nx, nz, ang, length, bangs, style.wave, 0.85 * L.s, profile, L)
  }
  if (style.tail > 0) {
    const root = backOfHead(pos, L)
    for (let i = 0; i < 6; i += 1) {
      const spread = (i - 2.5) * 0.28 * L.s
      growRibbon(positions, indices, root[0] + spread, root[1], root[2] - 0.3, 0, -1, 0, style.tail, false, style.wave, 0.38 * L.s, profile, L)
    }
  }
  const cap = scalpCap(pos, normals, L)
  const strands: Shell = {
    id: 'hair',
    bone: 'head',
    material: 'hair',
    roughness: 0.58,
    sheen: 0.9,
    positions: Float32Array.from(positions),
    normals: new Float32Array(Math.max(3, positions.length)),
    indices: Uint32Array.from(indices),
  }
  const shells: Shell[] = []
  if (cap) shells.push(cap)
  if (positions.length === 0) return shells
  shells.push(strands)
  if (style.bun) {
    const root = backOfHead(pos, L)
    const bun = sphereMesh(root[0], root[1] + 0.15 * L.s, root[2] - 1.15 * L.s, 1.55 * L.s, 'hair', 'bun', 16, 12)
    shells.push(bun)
  }
  return shells
}

function radiusProfile(pos: Float32Array, height: number) {
  const bins = 36
  const maxR = new Float32Array(bins)
  for (let i = 0; i < bodyCount; i += 1) {
    const r = region[i]
    if (r === ARM_U || r === ARM_F || r === HAND || r === FOOT) continue
    const b = clamp(Math.round((pos[i * 3 + 1] / height) * (bins - 1)), 0, bins - 1)
    maxR[b] = Math.max(maxR[b], Math.hypot(pos[i * 3], pos[i * 3 + 2]))
  }
  return (y: number) => {
    const t = clamp(y / height, 0, 1) * (bins - 1)
    const i = Math.floor(t)
    const f = t - i
    return lerp(maxR[i] ?? 0, maxR[Math.min(bins - 1, i + 1)] ?? 0, f)
  }
}

function growRibbon(
  positions: number[],
  indices: number[],
  x: number,
  y: number,
  z: number,
  nx: number,
  nz: number,
  ang: number,
  length: number,
  bangs: boolean,
  wave: number,
  width: number,
  profile: (y: number) => number,
  L: Level,
) {
  const steps = clamp(Math.round(length / 2.1), 3, 12)
  const start = positions.length / 3
  let px = x
  let py = y
  let pz = z
  for (let s = 0; s <= steps; s += 1) {
    if (s > 0) {
      const t = s / steps
      const ripple = Math.sin(t * Math.PI * 2 + ang * 2) * wave * t
      let dx = nx * (1 - t) * 0.25 + ripple
      let dy = -1
      let dz = nz * (1 - t) * 0.15 + (bangs ? 0.65 : -0.38) * t
      const len = Math.hypot(dx, dy, dz) || 1
      const step = length / steps
      px += (dx / len) * step
      py += (dy / len) * step
      pz += (dz / len) * step
      if (bangs && py < L.eyeY + 0.85 * L.s) py = L.eyeY + 0.85 * L.s
      const limit = profile(py) + 0.3
      const h = Math.hypot(px, pz) || 1
      if (h < limit && py < L.shoulderY + 1) {
        px = (px / h) * limit
        pz = (pz / h) * limit
      }
    }
    const side = Math.hypot(pz, px) > 0.001 ? Math.hypot(pz, px) : 1
    const sx = -pz / side
    const sz = px / side
    const w = width * (1 - (s / steps) * 0.4)
    positions.push(px + sx * w, py, pz + sz * w, px - sx * w, py, pz - sz * w)
  }
  for (let s = 0; s < steps; s += 1) {
    const a = start + s * 2
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
  }
}

function backOfHead(pos: Float32Array, L: Level) {
  let x = 0
  let y = 0
  let z = 0
  let n = 0
  for (let i = 0; i < bodyCount; i += 1) {
    if (region[i] !== HEAD) continue
    if (pos[i * 3 + 1] < L.eyeY) continue
    if (pos[i * 3 + 2] > 0.4 * L.s) continue
    x += pos[i * 3]
    y += pos[i * 3 + 1]
    z += pos[i * 3 + 2]
    n += 1
  }
  if (n === 0) return [0, L.headY, L.backZ]
  return [x / n, y / n, z / n]
}

function tidyHem(positions: number[], indices: number[]) {
  const uses = new Map<string, number>()
  const key = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`)
  const add = (a: number, b: number) => uses.set(key(a, b), (uses.get(key(a, b)) ?? 0) + 1)
  for (let i = 0; i < indices.length; i += 3) {
    add(indices[i], indices[i + 1])
    add(indices[i + 1], indices[i + 2])
    add(indices[i + 2], indices[i])
  }
  const adj = new Map<number, number[]>()
  const link = (a: number, b: number) => {
    const list = adj.get(a)
    if (list) list.push(b)
    else adj.set(a, [b])
  }
  for (const [k, n] of uses) {
    if (n !== 1) continue
    const [a, b] = k.split(':').map(Number)
    link(a, b)
    link(b, a)
  }
  const seen = new Set<number>()
  for (const start of adj.keys()) {
    if (seen.has(start)) continue
    const loop: number[] = []
    let cur = start
    let prev = -1
    for (let guard = 0; guard < 6000; guard += 1) {
      loop.push(cur)
      seen.add(cur)
      const nexts = adj.get(cur) ?? []
      const nxt = nexts.find((v) => v !== prev && !seen.has(v)) ?? nexts.find((v) => v !== prev)
      if (nxt === undefined || nxt === start) break
      prev = cur
      cur = nxt
    }
    if (loop.length < 12) continue
    for (let pass = 0; pass < 6; pass += 1) {
      const snap = new Map<number, [number, number, number]>()
      for (let i = 0; i < loop.length; i += 1) {
        const v = loop[i]
        const a = loop[(i + loop.length - 1) % loop.length]
        const b = loop[(i + 1) % loop.length]
        snap.set(v, [
          (positions[a * 3] + positions[b * 3]) / 2,
          (positions[a * 3 + 1] + positions[b * 3 + 1]) / 2,
          (positions[a * 3 + 2] + positions[b * 3 + 2]) / 2,
        ])
      }
      for (const [v, target] of snap) {
        positions[v * 3] = positions[v * 3] * 0.35 + target[0] * 0.65
        positions[v * 3 + 1] = positions[v * 3 + 1] * 0.35 + target[1] * 0.65
        positions[v * 3 + 2] = positions[v * 3 + 2] * 0.35 + target[2] * 0.65
      }
    }
  }
}

function scalpCap(pos: Float32Array, normals: Float32Array, L: Level): Shell | null {
  return extrude(pos, normals, L, 'hair-cap', 'hair', (i) => {
    if (region[i] !== HEAD) return false
    const y = pos[i * 3 + 1]
    const nz = normals[i * 3 + 2]
    const ny = normals[i * 3 + 1]
    if (nz > 0.48 && y < L.eyeY + 0.15 * L.s) return false
    return ny > 0.08 || nz < 0.2
  }, 0.6, 0, 0.16)
}

function seatFor(pos: Float32Array): Part {
  let minX = Infinity
  let maxX = -Infinity
  let minZ = Infinity
  let maxZ = -Infinity
  let butt = Infinity
  for (let i = 0; i < bodyCount; i += 1) {
    if (region[i] !== PELVIS) continue
    const x = pos[i * 3]
    const y = pos[i * 3 + 1]
    const z = pos[i * 3 + 2]
    minX = Math.min(minX, x)
    maxX = Math.max(maxX, x)
    minZ = Math.min(minZ, z)
    maxZ = Math.max(maxZ, z)
    butt = Math.min(butt, y)
  }
  const top = clamp(butt - 0.15, 6, 20)
  const width = Math.max(16, maxX - minX + 2)
  const depth = Math.max(12, Math.min(18, maxZ - minZ + 3))
  const cz = (minZ + maxZ) / 2
  const positions: number[] = []
  const indices: number[] = []
  const x0 = -width / 2
  const x1 = width / 2
  const y0 = 0
  const y1 = top
  const z0 = cz - depth / 2
  const z1 = cz + depth / 2
  const corners = [
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
    [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0],
    [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0],
  ]
  const faces = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [8, 9, 10, 11],
  ]
  for (const face of faces) {
    const base = positions.length / 3
    for (const corner of face) positions.push(...corners[corner])
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  const out = Float32Array.from(positions)
  const idx = Uint32Array.from(indices)
  return {
    id: 'seat',
    bone: 'hips',
    material: 'seat',
    roughness: 0.86,
    sheen: 0,
    positions: out,
    normals: computeNormals(out, idx, out.length / 3),
    indices: idx,
  }
}
