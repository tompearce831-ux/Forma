import { sanitizeParams, type Params } from './params.ts'

const CURRENT = 'forma.current.v1'
const LIBRARY = 'forma.library.v1'

export type SavedDesign = {
  id: string
  name: string
  params: Params
  savedAt: number
}

export function loadCurrent(): Params {
  try {
    const raw = localStorage.getItem(CURRENT)
    if (!raw) return sanitizeParams(null)
    return sanitizeParams(JSON.parse(raw))
  } catch {
    return sanitizeParams(null)
  }
}

export function saveCurrent(params: Params) {
  localStorage.setItem(CURRENT, JSON.stringify(params))
}

export function loadLibrary(): SavedDesign[] {
  try {
    const raw = localStorage.getItem(LIBRARY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((entry) => {
      if (!entry || typeof entry !== 'object') return []
      const row = entry as Partial<SavedDesign>
      if (typeof row.id !== 'string' || typeof row.name !== 'string') return []
      return [{
        id: row.id,
        name: row.name.slice(0, 48),
        params: sanitizeParams(row.params),
        savedAt: typeof row.savedAt === 'number' ? row.savedAt : Date.now(),
      }]
    })
  } catch {
    return []
  }
}

export function writeLibrary(designs: SavedDesign[]) {
  localStorage.setItem(LIBRARY, JSON.stringify(designs))
}
