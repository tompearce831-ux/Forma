type SliderProps = {
  id: string
  label: string
  hint?: string
  min: number
  max: number
  step: number
  value: number
  text: string
  track?: string
  onChange: (value: number) => void
}

export function Slider({ id, label, hint, min, max, step, value, text, track, onChange }: SliderProps) {
  const span = max - min || 1
  const percent = ((value - min) / span) * 100
  return (
    <label className={`slider ${track ?? ''}`} htmlFor={id}>
      <span className="slider-top">
        <span>{label}</span>
        <span className="slider-value">{text}</span>
      </span>
      {hint ? <span className="slider-hint">{hint}</span> : null}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ['--p' as string]: `${percent}%` }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: Array<{ id: T; label: string }>
  onChange: (id: T) => void
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.id} id={`${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${option.id}`} type="button" aria-pressed={option.id === value} onClick={() => onChange(option.id)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="color-field">
      <span>{label}</span>
      <span className="color-swatch" style={{ background: value }} />
      <input type="color" value={value} aria-label={label} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}
