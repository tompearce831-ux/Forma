export type BellyType = 'flat' | 'soft' | 'round' | 'large'
export type HairStyle = 'crop' | 'bob' | 'long' | 'ponytail' | 'bun' | 'waves'
export type Outfit = 'casual' | 'dress' | 'gym' | 'swim' | 'skirt' | 'shorts' | 'gown' | 'pajamas'
export type BodyPose = 'stand' | 'hip' | 'walk' | 'sit'

export type Params = {
  heightIn: number
  bustIn: number
  waistIn: number
  hipIn: number
  shoulderIn: number
  armIn: number
  thighIn: number
  thighShape: number
  upperThigh: number
  innerThigh: number
  outerThigh: number
  thighGap: number
  kneeSize: number
  calfSize: number
  bodyPose: BodyPose
  legRatio: number
  weight: number
  bellySize: number
  bellyType: BellyType
  bellySit: number
  fupa: number
  folds: number
  hipAngle: number
  hipTilt: number
  butt: number
  cheekRound: number
  cheekMatch: number
  cheekHeight: number
  bustHeight: number
  bustAngle: number
  bustSpread: number
  bustShape: number
  skin: number
  hairStyle: HairStyle
  hairColor: string
  outfit: Outfit
  clothPrimary: string
  clothSecondary: string
}

export const RANGE = {
  heightIn: [54, 90],
  bustIn: [30, 70],
  waistIn: [22, 64],
  hipIn: [32, 100],
  shoulderIn: [13, 26],
  armIn: [8, 26],
  thighIn: [16, 48],
  thighShape: [0, 1],
  upperThigh: [12, 52],
  innerThigh: [8, 42],
  outerThigh: [10, 48],
  thighGap: [0, 1],
  kneeSize: [9, 32],
  calfSize: [9, 34],
  legRatio: [0.84, 1.22],
  weight: [0, 1],
  bellySize: [0, 1],
  bellySit: [0, 1],
  fupa: [0, 1],
  folds: [0, 1],
  hipAngle: [0, 1],
  hipTilt: [0, 1],
  butt: [0, 1],
  cheekRound: [0, 1],
  cheekMatch: [0, 1],
  cheekHeight: [0, 1],
  bustHeight: [0, 1],
  bustAngle: [0, 1],
  bustSpread: [0, 1],
  bustShape: [0, 1],
  skin: [0, 1],
} as const

const BELLY: BellyType[] = ['flat', 'soft', 'round', 'large']
const HAIR: HairStyle[] = ['crop', 'bob', 'long', 'ponytail', 'bun', 'waves']
const OUTFITS: Outfit[] = ['casual', 'dress', 'gym', 'swim', 'skirt', 'shorts', 'gown', 'pajamas']
const POSES: BodyPose[] = ['stand', 'hip', 'walk', 'sit']

const SHAPE_KEYS: (keyof Params)[] = [
  'heightIn',
  'bustIn',
  'waistIn',
  'hipIn',
  'shoulderIn',
  'armIn',
  'thighIn',
  'thighShape',
  'upperThigh',
  'innerThigh',
  'outerThigh',
  'thighGap',
  'kneeSize',
  'calfSize',
  'bodyPose',
  'legRatio',
  'weight',
  'bellySize',
  'bellyType',
  'bellySit',
  'fupa',
  'folds',
  'hipAngle',
  'hipTilt',
  'butt',
  'cheekRound',
  'cheekMatch',
  'cheekHeight',
  'bustHeight',
  'bustAngle',
  'bustSpread',
  'bustShape',
  'outfit',
]

const CUPS = [
  'AA', 'A', 'B', 'C', 'D', 'DD', 'E', 'F', 'FF', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
]

const SKIN: Array<[number, number, number]> = [
  [255, 232, 222],
  [244, 206, 184],
  [224, 178, 146],
  [198, 146, 110],
  [166, 112, 78],
  [128, 82, 54],
  [92, 58, 40],
  [62, 40, 30],
  [40, 28, 22],
]

const HAIR_COLORS = ['#1c1412', '#3b2a24', '#6e442c', '#c6a15c', '#8d3a2c', '#d9d3cc', '#4a2748', '#1c2433']
const CLOTH_PAIRS: Array<[string, string]> = [
  ['#efe6dc', '#3c4d68'],
  ['#6e2f43', '#e7d3c4'],
  ['#1f8f78', '#243044'],
  ['#1d4e89', '#d5e2f0'],
  ['#2c2a28', '#c4b8a8'],
  ['#b5523a', '#243044'],
  ['#d7c4a8', '#6a3a4a'],
  ['#3e5c4a', '#e4ddcf'],
]

export function clamp(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return (min + max) / 2
  return Math.min(max, Math.max(min, value))
}

export function defaultParams(): Params {
  return {
    heightIn: 66,
    bustIn: 37,
    waistIn: 27,
    hipIn: 39,
    shoulderIn: 15,
    armIn: 11,
    thighIn: 22.5,
    thighShape: 0.35,
    upperThigh: 23.5,
    innerThigh: 20,
    outerThigh: 23,
    thighGap: 0.28,
    kneeSize: 14,
    calfSize: 14.5,
    bodyPose: 'stand',
    legRatio: 1,
    weight: 0.32,
    bellySize: 0.16,
    bellyType: 'soft',
    bellySit: 0.42,
    fupa: 0.08,
    folds: 0.06,
    hipAngle: 0.46,
    hipTilt: 0.4,
    butt: 0.42,
    cheekRound: 0.55,
    cheekMatch: 0.62,
    cheekHeight: 0.58,
    bustHeight: 0.62,
    bustAngle: 0.38,
    bustSpread: 0.4,
    bustShape: 0.32,
    skin: 0.28,
    hairStyle: 'long',
    hairColor: '#3b2a24',
    outfit: 'casual',
    clothPrimary: '#efe6dc',
    clothSecondary: '#3c4d68',
  }
}

export type Preset = { id: string; name: string; blurb: string; params: Params }

export const PRESETS: Preset[] = [
  { id: 'balanced', name: 'Balanced', blurb: 'Everyday proportions', params: defaultParams() },
  {
    id: 'petite',
    name: 'Petite',
    blurb: 'Shorter frame, gentle curves',
    params: {
      ...defaultParams(),
      heightIn: 56,
      bustIn: 33,
      waistIn: 24,
      hipIn: 35,
      shoulderIn: 13.6,
      armIn: 9.5,
      thighIn: 20,
      legRatio: 0.94,
      weight: 0.24,
      bellySize: 0.08,
      bellyType: 'flat',
      fupa: 0.04,
      folds: 0.02,
      butt: 0.36,
      hairStyle: 'bob',
      outfit: 'dress',
      clothPrimary: '#d7c4a8',
      clothSecondary: '#6a3a4a',
    },
  },
  {
    id: 'statuesque',
    name: 'Statuesque',
    blurb: 'Tall, long legs',
    params: {
      ...defaultParams(),
      heightIn: 76,
      bustIn: 38,
      waistIn: 28,
      hipIn: 42,
      shoulderIn: 16,
      legRatio: 1.14,
      thighIn: 23,
      weight: 0.28,
      hipAngle: 0.58,
      butt: 0.48,
      cheekHeight: 0.7,
      hairStyle: 'long',
      outfit: 'dress',
      clothPrimary: '#2c2a28',
      clothSecondary: '#c4b8a8',
    },
  },
  {
    id: 'athletic',
    name: 'Athletic',
    blurb: 'Broader shoulders, defined waist',
    params: {
      ...defaultParams(),
      heightIn: 70,
      bustIn: 34,
      waistIn: 28,
      hipIn: 38,
      shoulderIn: 17,
      armIn: 13.5,
      thighIn: 23.5,
      thighShape: 0.58,
      legRatio: 1.06,
      weight: 0.22,
      bellySize: 0.04,
      bellyType: 'flat',
      bellySit: 0.28,
      fupa: 0,
      folds: 0,
      hipAngle: 0.34,
      hipTilt: 0.32,
      butt: 0.46,
      cheekRound: 0.42,
      cheekMatch: 0.48,
      cheekHeight: 0.78,
      bustHeight: 0.7,
      bustAngle: 0.22,
      bustShape: 0.2,
      hairStyle: 'ponytail',
      outfit: 'gym',
      clothPrimary: '#1f8f78',
      clothSecondary: '#243044',
    },
  },
  {
    id: 'hourglass',
    name: 'Hourglass',
    blurb: 'Sharp hip curve, full seat',
    params: {
      ...defaultParams(),
      heightIn: 67,
      bustIn: 42,
      waistIn: 25,
      hipIn: 46,
      shoulderIn: 15.2,
      thighIn: 25,
      weight: 0.3,
      bellySize: 0.1,
      bellyType: 'flat',
      fupa: 0.12,
      folds: 0.12,
      hipAngle: 0.86,
      hipTilt: 0.48,
      butt: 0.74,
      cheekRound: 0.7,
      cheekMatch: 0.78,
      cheekHeight: 0.64,
      bustHeight: 0.66,
      bustAngle: 0.34,
      bustSpread: 0.36,
      bustShape: 0.4,
      hairStyle: 'waves',
      outfit: 'dress',
      clothPrimary: '#6e2f43',
      clothSecondary: '#e7d3c4',
    },
  },
  {
    id: 'soft',
    name: 'Soft folds',
    blurb: 'Low belly, pad, and rolls',
    params: {
      ...defaultParams(),
      heightIn: 64,
      bustIn: 48,
      waistIn: 38,
      hipIn: 56,
      shoulderIn: 16.5,
      armIn: 15,
      thighIn: 34,
      thighShape: 0.62,
      legRatio: 0.96,
      weight: 0.74,
      bellySize: 0.86,
      bellyType: 'large',
      bellySit: 0.84,
      fupa: 0.9,
      folds: 0.92,
      hipAngle: 0.38,
      hipTilt: 0.62,
      butt: 0.8,
      cheekRound: 0.72,
      cheekMatch: 0.84,
      cheekHeight: 0.36,
      bustHeight: 0.4,
      bustAngle: 0.7,
      bustSpread: 0.48,
      bustShape: 0.66,
      skin: 0.4,
      hairStyle: 'waves',
      hairColor: '#1c1412',
      outfit: 'casual',
      clothPrimary: '#c4654a',
      clothSecondary: '#2c3a52',
    },
  },
  {
    id: 'dramatic',
    name: 'Dramatic',
    blurb: 'Extreme height, hips, and bust',
    params: {
      ...defaultParams(),
      heightIn: 86,
      bustIn: 60,
      waistIn: 32,
      hipIn: 86,
      shoulderIn: 20,
      armIn: 17,
      thighIn: 42,
      thighShape: 0.72,
      upperThigh: 48,
      innerThigh: 34,
      outerThigh: 46,
      thighGap: 0.18,
      kneeSize: 22,
      calfSize: 24,
      legRatio: 1.12,
      weight: 0.5,
      bellySize: 0.64,
      bellyType: 'round',
      bellySit: 0.74,
      fupa: 0.58,
      folds: 0.6,
      hipAngle: 0.9,
      hipTilt: 0.56,
      butt: 0.94,
      cheekRound: 0.82,
      cheekMatch: 0.96,
      cheekHeight: 0.44,
      bustHeight: 0.34,
      bustAngle: 0.74,
      bustSpread: 0.5,
      bustShape: 0.72,
      skin: 0.34,
      hairStyle: 'long',
      hairColor: '#1c1412',
      outfit: 'dress',
      clothPrimary: '#6e2f43',
      clothSecondary: '#e7d3c4',
    },
  },
]

export function presetById(id: string): Params | null {
  const found = PRESETS.find((preset) => preset.id === id)
  return found ? { ...found.params } : null
}

export function shapeSignature(params: Params) {
  return SHAPE_KEYS.map((key) => params[key]).join('|')
}

export function bandCircumference(params: Params) {
  return clamp(params.waistIn * 0.42 + params.shoulderIn * 1.55, 26, Math.max(26, params.bustIn))
}

export function describeBust(params: Params) {
  const band = Math.round(bandCircumference(params) / 2) * 2
  const diff = params.bustIn - band
  const cup = diff >= CUPS.length ? 'Z+' : CUPS[clamp(Math.round(diff), 0, CUPS.length - 1)] ?? 'Z+'
  return { band, cup, label: `${band}${cup}` }
}

export function formatFeet(inches: number) {
  const total = Math.max(0, inches)
  let feet = Math.floor(total / 12)
  let inch = Math.round(total - feet * 12)
  if (inch === 12) {
    feet += 1
    inch = 0
  }
  return `${feet}'${inch}"`
}

export function formatInches(inches: number) {
  const shown = Math.abs(inches - Math.round(inches)) < 0.05 ? String(Math.round(inches)) : inches.toFixed(1)
  const cm = inches * 2.54
  return `${shown}" · ${cm.toFixed(0)} cm`
}

export function formatHeight(inches: number) {
  return `${formatFeet(inches)} · ${(inches * 2.54).toFixed(0)} cm`
}

export function formatPercent(value: number) {
  return `${Math.round(clamp(value, 0, 1) * 100)}%`
}

export function formatLeg(ratio: number) {
  const pct = Math.round((ratio - 1) * 100)
  if (pct === 0) return 'Default'
  return pct > 0 ? `+${pct}%` : `${pct}%`
}

function lerpChannel(a: number, b: number, t: number) {
  const al = (a / 255) ** 2
  const bl = (b / 255) ** 2
  return Math.round(Math.sqrt(al + (bl - al) * t) * 255)
}

export function skinColor(t: number) {
  const x = clamp(t, 0, 1) * (SKIN.length - 1)
  const index = Math.min(SKIN.length - 2, Math.floor(x))
  const mix = x - index
  const a = SKIN[index] ?? SKIN[0]
  const b = SKIN[index + 1] ?? a
  return `rgb(${lerpChannel(a[0], b[0], mix)}, ${lerpChannel(a[1], b[1], mix)}, ${lerpChannel(a[2], b[2], mix)})`
}

export function lipColor(t: number) {
  const base = skinColor(t).match(/\d+/g)?.map(Number) ?? [180, 100, 90]
  const rose: [number, number, number] = [168, 64, 86]
  const mix = 0.55
  return `rgb(${lerpChannel(base[0] ?? 180, rose[0], mix)}, ${lerpChannel(base[1] ?? 100, rose[1], mix)}, ${lerpChannel(base[2] ?? 90, rose[2], mix)})`
}

function isHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)
}

function pickEnum<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  return typeof value === 'string' && allowed.includes(value as T) ? (value as T) : fallback
}

export function sanitizeParams(input: unknown): Params {
  const base = defaultParams()
  if (!input || typeof input !== 'object') return base
  const raw = input as Partial<Params>
  const num = (value: unknown, fallback: number) => {
    const next = typeof value === 'number' ? value : Number(value)
    return Number.isFinite(next) ? next : fallback
  }
  const ranged = (key: keyof typeof RANGE, value: unknown, fallback: number) => {
    const span = RANGE[key]
    return clamp(num(value, fallback), span[0], span[1])
  }
  return {
    heightIn: ranged('heightIn', raw.heightIn, base.heightIn),
    bustIn: ranged('bustIn', raw.bustIn, base.bustIn),
    waistIn: ranged('waistIn', raw.waistIn, base.waistIn),
    hipIn: ranged('hipIn', raw.hipIn, base.hipIn),
    shoulderIn: ranged('shoulderIn', raw.shoulderIn, base.shoulderIn),
    armIn: ranged('armIn', raw.armIn, base.armIn),
    thighIn: ranged('thighIn', raw.thighIn, base.thighIn),
    thighShape: ranged('thighShape', raw.thighShape, base.thighShape),
    upperThigh: ranged('upperThigh', raw.upperThigh, base.upperThigh),
    innerThigh: ranged('innerThigh', raw.innerThigh, base.innerThigh),
    outerThigh: ranged('outerThigh', raw.outerThigh, base.outerThigh),
    thighGap: ranged('thighGap', raw.thighGap, base.thighGap),
    kneeSize: ranged('kneeSize', raw.kneeSize, base.kneeSize),
    calfSize: ranged('calfSize', raw.calfSize, base.calfSize),
    bodyPose: pickEnum(raw.bodyPose, POSES, base.bodyPose),
    legRatio: ranged('legRatio', raw.legRatio, base.legRatio),
    weight: ranged('weight', raw.weight, base.weight),
    bellySize: ranged('bellySize', raw.bellySize, base.bellySize),
    bellyType: pickEnum(raw.bellyType, BELLY, base.bellyType),
    bellySit: ranged('bellySit', raw.bellySit, base.bellySit),
    fupa: ranged('fupa', raw.fupa, base.fupa),
    folds: ranged('folds', raw.folds, base.folds),
    hipAngle: ranged('hipAngle', raw.hipAngle, base.hipAngle),
    hipTilt: ranged('hipTilt', raw.hipTilt, base.hipTilt),
    butt: ranged('butt', raw.butt, base.butt),
    cheekRound: ranged('cheekRound', raw.cheekRound, base.cheekRound),
    cheekMatch: ranged('cheekMatch', raw.cheekMatch, base.cheekMatch),
    cheekHeight: ranged('cheekHeight', raw.cheekHeight, base.cheekHeight),
    bustHeight: ranged('bustHeight', raw.bustHeight, base.bustHeight),
    bustAngle: ranged('bustAngle', raw.bustAngle, base.bustAngle),
    bustSpread: ranged('bustSpread', raw.bustSpread, base.bustSpread),
    bustShape: ranged('bustShape', raw.bustShape, base.bustShape),
    skin: ranged('skin', raw.skin, base.skin),
    hairStyle: pickEnum(raw.hairStyle, HAIR, base.hairStyle),
    hairColor: isHex(raw.hairColor) ? raw.hairColor : base.hairColor,
    outfit: pickEnum(raw.outfit, OUTFITS, base.outfit),
    clothPrimary: isHex(raw.clothPrimary) ? raw.clothPrimary : base.clothPrimary,
    clothSecondary: isHex(raw.clothSecondary) ? raw.clothSecondary : base.clothSecondary,
  }
}

export function randomParams(rng: () => number = Math.random): Params {
  const base = defaultParams()
  const span = (key: keyof typeof RANGE) => {
    const [min, max] = RANGE[key]
    return min + (max - min) * rng()
  }
  const pair = CLOTH_PAIRS[Math.floor(rng() * CLOTH_PAIRS.length)] ?? CLOTH_PAIRS[0]
  return sanitizeParams({
    ...base,
    heightIn: span('heightIn'),
    bustIn: span('bustIn'),
    waistIn: span('waistIn'),
    hipIn: span('hipIn'),
    shoulderIn: span('shoulderIn'),
    armIn: span('armIn'),
    thighIn: span('thighIn'),
    thighShape: span('thighShape'),
    upperThigh: span('upperThigh'),
    innerThigh: span('innerThigh'),
    outerThigh: span('outerThigh'),
    thighGap: span('thighGap'),
    kneeSize: span('kneeSize'),
    calfSize: span('calfSize'),
    bodyPose: POSES[Math.floor(rng() * POSES.length)],
    legRatio: span('legRatio'),
    weight: span('weight'),
    bellySize: span('bellySize'),
    bellyType: BELLY[Math.floor(rng() * BELLY.length)],
    bellySit: span('bellySit'),
    fupa: span('fupa'),
    folds: span('folds'),
    hipAngle: span('hipAngle'),
    hipTilt: span('hipTilt'),
    butt: span('butt'),
    cheekRound: span('cheekRound'),
    cheekMatch: span('cheekMatch'),
    cheekHeight: span('cheekHeight'),
    bustHeight: span('bustHeight'),
    bustAngle: span('bustAngle'),
    bustSpread: span('bustSpread'),
    bustShape: span('bustShape'),
    skin: span('skin'),
    hairStyle: HAIR[Math.floor(rng() * HAIR.length)],
    hairColor: HAIR_COLORS[Math.floor(rng() * HAIR_COLORS.length)],
    outfit: OUTFITS[Math.floor(rng() * OUTFITS.length)],
    clothPrimary: pair?.[0],
    clothSecondary: pair?.[1],
  })
}
