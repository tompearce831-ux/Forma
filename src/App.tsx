import { useEffect, useMemo, useRef, useState } from 'react'
import { Panel } from './components/Panel.tsx'
import { Viewport } from './components/Viewport.tsx'
import { buildFigure } from './figure/build.ts'
import {
  PRESETS,
  defaultParams,
  presetById,
  randomParams,
  sanitizeParams,
  type Params,
} from './params.ts'
import { loadCurrent, loadLibrary, saveCurrent, writeLibrary, type SavedDesign } from './storage.ts'

function bootParams() {
  const query = new URLSearchParams(window.location.search)
  const preset = query.get('preset')
  const fromPreset = preset ? presetById(preset) : null
  if (fromPreset && preset) return { params: fromPreset, presetId: preset }
  if (!localStorage.getItem('forma.current.v1')) return { params: defaultParams(), presetId: 'balanced' }
  return { params: loadCurrent(), presetId: 'custom' }
}

export default function App() {
  const boot = useState(bootParams)[0]
  const [params, setParams] = useState<Params>(boot.params)
  const [presetId, setPresetId] = useState(boot.presetId)
  const [fitRequest, setFitRequest] = useState(0)
  const [panelOpen, setPanelOpen] = useState(true)
  const [dialog, setDialog] = useState<null | 'save' | 'load'>(null)
  const [library, setLibrary] = useState<SavedDesign[]>(() => loadLibrary())
  const [draftName, setDraftName] = useState('Design 1')
  const [toast, setToast] = useState<string | null>(null)
  const captureRef = useRef<(() => string) | null>(null)
  const built = useMemo(() => {
    try {
      return { model: buildFigure(params), error: null as string | null }
    } catch (err) {
      return { model: null, error: err instanceof Error ? err.message : 'The sculpt failed' }
    }
  }, [params])
  const model = built.model
  const error = built.error

  useEffect(() => {
    const timer = window.setTimeout(() => saveCurrent(params), 240)
    return () => window.clearTimeout(timer)
  }, [params])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(timer)
  }, [toast])

  function update<K extends keyof Params>(key: K, value: Params[K]) {
    setPresetId('custom')
    setParams((current) => ({ ...current, [key]: value }))
  }

  function applyPreset(id: string) {
    const next = presetById(id)
    if (!next) return
    setPresetId(id)
    setParams(next)
    setFitRequest((token) => token + 1)
  }

  function randomize() {
    setPresetId('custom')
    setParams(randomParams())
    setFitRequest((token) => token + 1)
    setToast('Randomized')
  }

  function reset() {
    setPresetId('balanced')
    setParams(defaultParams())
    setFitRequest((token) => token + 1)
  }

  function openSave() {
    setDraftName(`Design ${library.length + 1}`)
    setDialog('save')
  }

  function confirmSave() {
    const design: SavedDesign = {
      id: `d-${Date.now()}`,
      name: draftName.trim() || 'Untitled',
      params: sanitizeParams(params),
      savedAt: Date.now(),
    }
    const next = [design, ...library].slice(0, 24)
    setLibrary(next)
    writeLibrary(next)
    setDialog(null)
    setToast('Saved on this device')
  }

  function applyDesign(design: SavedDesign) {
    setPresetId('custom')
    setParams(design.params)
    setFitRequest((token) => token + 1)
    setDialog(null)
    setToast(`Loaded ${design.name}`)
  }

  function removeDesign(id: string) {
    const next = library.filter((design) => design.id !== id)
    setLibrary(next)
    writeLibrary(next)
  }

  function exportPng() {
    const url = captureRef.current?.()
    if (!url) return
    const link = document.createElement('a')
    link.href = url
    link.download = 'forma-figure.png'
    link.click()
    setToast('Exported viewport PNG')
  }

  return (
    <div className={`app ${panelOpen ? '' : 'panel-collapsed'}`}>
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden="true" />
          <div>
            <strong>Forma</strong>
            <em>Figure studio</em>
          </div>
        </div>
        <div className="toolbar">
          <label className="preset">
            <span>Preset</span>
            <select id="preset-select" value={presetId} onChange={(event) => applyPreset(event.target.value)}>
              <option value="custom">Custom</option>
              {PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
          </label>
          <button id="btn-random" type="button" onClick={randomize}>Random</button>
          <button id="btn-reset" type="button" onClick={reset}>Reset</button>
          <button id="btn-save" type="button" onClick={openSave}>Save</button>
          <button id="btn-load" type="button" onClick={() => setDialog('load')}>Load</button>
          <button id="btn-export" type="button" className="primary" onClick={exportPng}>Export PNG</button>
          <button id="btn-panel" type="button" className="ghost" aria-expanded={panelOpen} onClick={() => setPanelOpen((open) => !open)}>
            {panelOpen ? 'Hide' : 'Controls'}
          </button>
        </div>
      </header>
      <div className="workspace">
        <Viewport params={params} model={model} fitRequest={fitRequest} busy={false} captureRef={captureRef} />
        {panelOpen ? <Panel params={params} onChange={update} /> : null}
      </div>
      {error ? <div className="error-banner">{error}</div> : null}
      {toast ? <div className="toast">{toast}</div> : null}
      {dialog ? (
        <div className="modal-back" role="presentation" onClick={() => setDialog(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label={dialog === 'save' ? 'Save design' : 'Load design'} onClick={(event) => event.stopPropagation()}>
            {dialog === 'save' ? (
              <>
                <h2>Save design</h2>
                <p>Stored in this browser only.</p>
                <input value={draftName} maxLength={48} onChange={(event) => setDraftName(event.target.value)} autoFocus />
                <div className="modal-actions">
                  <button type="button" onClick={() => setDialog(null)}>Cancel</button>
                  <button type="button" className="primary" onClick={confirmSave}>Save</button>
                </div>
              </>
            ) : (
              <>
                <h2>Load design</h2>
                {library.length === 0 ? <p>No saved designs yet.</p> : null}
                <ul className="library">
                  {library.map((design) => (
                    <li key={design.id}>
                      <button type="button" onClick={() => applyDesign(design)}>
                        <strong>{design.name}</strong>
                        <span>{new Date(design.savedAt).toLocaleString()}</span>
                      </button>
                      <button type="button" className="icon" aria-label={`Delete ${design.name}`} onClick={() => removeDesign(design.id)}>
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="modal-actions">
                  <button type="button" onClick={() => setDialog(null)}>Close</button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
