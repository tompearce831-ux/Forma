import { ColorField, Segmented, Slider } from './Controls.tsx'
import { RANGE, formatFeet, formatInches, formatLeg, formatPercent, type BellyType, type BodyPose, type HairStyle, type Outfit, type Params } from '../params.ts'

type Change = <K extends keyof Params>(key: K, value: Params[K]) => void

const readouts = {
  height: (params: Params) => formatFeet(params.heightIn),
  inches: (value: number) => formatInches(value),
  leg: (params: Params) => formatLeg(params.legRatio),
  percent: (value: number) => formatPercent(value),
}

function rangeSlider(
  id: string,
  label: string,
  key: keyof typeof RANGE,
  params: Params,
  text: string,
  onChange: (value: number) => void,
  hint?: string,
  track?: string,
) {
  const [min, max] = RANGE[key]
  return (
    <Slider
      id={id}
      label={label}
      hint={hint}
      min={min}
      max={max}
      step={max <= 2 ? 0.01 : 0.5}
      value={params[key] as number}
      text={text}
      track={track}
      onChange={onChange}
    />
  )
}

const BELLY: Array<{ id: BellyType; label: string }> = [
  { id: 'flat', label: 'Flat' },
  { id: 'soft', label: 'Soft' },
  { id: 'round', label: 'Round' },
  { id: 'large', label: 'Large' },
]

const HAIR: Array<{ id: HairStyle; label: string }> = [
  { id: 'crop', label: 'Crop' },
  { id: 'bob', label: 'Bob' },
  { id: 'long', label: 'Long' },
  { id: 'ponytail', label: 'Pony' },
  { id: 'bun', label: 'Bun' },
  { id: 'waves', label: 'Waves' },
]

const OUTFITS: Array<{ id: Outfit; label: string }> = [
  { id: 'casual', label: 'Tee & jeans' },
  { id: 'dress', label: 'Dress' },
  { id: 'gym', label: 'Gym' },
  { id: 'swim', label: 'Swimsuit' },
  { id: 'skirt', label: 'Skirt & top' },
  { id: 'shorts', label: 'Shorts & tank' },
  { id: 'gown', label: 'Long gown' },
  { id: 'pajamas', label: 'Pajamas' },
]

const POSES: Array<{ id: BodyPose; label: string }> = [
  { id: 'stand', label: 'Stand' },
  { id: 'hip', label: 'Hand on hip' },
  { id: 'walk', label: 'Walk' },
  { id: 'sit', label: 'Sit' },
]

export function Panel({ params, onChange }: { params: Params; onChange: Change }) {
  return (
    <aside className="panel">
      <section className="group">
        <details open>
          <summary>Frame</summary>
          {rangeSlider('slider-height', 'Height', 'heightIn', params, readouts.height(params), (value) => onChange('heightIn', value))}
          {rangeSlider('slider-leg', 'Leg length', 'legRatio', params, readouts.leg(params), (value) => onChange('legRatio', value), 'Shorter or longer legs, with height held')}
          {rangeSlider('slider-shoulder', 'Shoulders', 'shoulderIn', params, readouts.inches(params.shoulderIn), (value) => onChange('shoulderIn', value))}
          {rangeSlider('slider-arm', 'Arm thickness', 'armIn', params, readouts.inches(params.armIn), (value) => onChange('armIn', value))}
          {rangeSlider('slider-weight', 'Weight / softness', 'weight', params, readouts.percent(params.weight), (value) => onChange('weight', value), 'Rounder blends and a softer waist')}
        </details>
      </section>
      <section className="group">
        <details open>
          <summary>Thighs</summary>
          <p className="group-note">Inner and outer thigh, upper thigh, gap, knee, and calf.</p>
          {rangeSlider('slider-upper-thigh', 'Upper thigh', 'upperThigh', params, readouts.inches(params.upperThigh), (value) => onChange('upperThigh', value), 'Size where the thigh meets the hip')}
          {rangeSlider('slider-outer-thigh', 'Outer thigh', 'outerThigh', params, readouts.inches(params.outerThigh), (value) => onChange('outerThigh', value))}
          {rangeSlider('slider-inner-thigh', 'Inner thigh', 'innerThigh', params, readouts.inches(params.innerThigh), (value) => onChange('innerThigh', value))}
          {rangeSlider('slider-thigh-gap', 'Thigh gap', 'thighGap', params, readouts.percent(params.thighGap), (value) => onChange('thighGap', value), 'Closed stance through a wide gap')}
          {rangeSlider('slider-knee', 'Knee size', 'kneeSize', params, readouts.inches(params.kneeSize), (value) => onChange('kneeSize', value))}
          {rangeSlider('slider-calf', 'Calf size', 'calfSize', params, readouts.inches(params.calfSize), (value) => onChange('calfSize', value))}
          {rangeSlider('slider-thigh', 'Overall thigh', 'thighIn', params, readouts.inches(params.thighIn), (value) => onChange('thighIn', value))}
          {rangeSlider('slider-thigh-shape', 'Thigh shape', 'thighShape', params, params.thighShape < 0.5 ? 'Tapered' : 'Column', (value) => onChange('thighShape', value))}
        </details>
      </section>
      <section className="group">
        <details open>
          <summary>Bust</summary>
          {rangeSlider('slider-bust', 'Bust / cup', 'bustIn', params, readouts.inches(params.bustIn), (value) => onChange('bustIn', value))}
          {rangeSlider('slider-bust-angle', 'Formation angle', 'bustAngle', params, readouts.percent(params.bustAngle), (value) => onChange('bustAngle', value), 'Lifted through to a lower set')}
          {rangeSlider('slider-bust-height', 'Bust height', 'bustHeight', params, readouts.percent(params.bustHeight), (value) => onChange('bustHeight', value))}
          {rangeSlider('slider-bust-spread', 'Spread', 'bustSpread', params, readouts.percent(params.bustSpread), (value) => onChange('bustSpread', value), 'Close-set through wide-set')}
          {rangeSlider('slider-bust-shape', 'Shape', 'bustShape', params, params.bustShape < 0.5 ? 'Round' : 'Teardrop', (value) => onChange('bustShape', value))}
        </details>
      </section>
      <section className="group">
        <details open>
          <summary>Waist & belly</summary>
          {rangeSlider('slider-waist', 'Waist', 'waistIn', params, readouts.inches(params.waistIn), (value) => onChange('waistIn', value))}
          <div className="field-label">Belly type</div>
          <Segmented label="Belly type" value={params.bellyType} options={BELLY} onChange={(value) => onChange('bellyType', value)} />
          {rangeSlider('slider-belly', 'Belly size', 'bellySize', params, readouts.percent(params.bellySize), (value) => onChange('bellySize', value))}
          {rangeSlider('slider-belly-sit', 'Where the belly sits', 'bellySit', params, params.bellySit < 0.35 ? 'High' : params.bellySit > 0.65 ? 'Low' : 'Mid', (value) => onChange('bellySit', value), 'High under the bust, or low over the hips')}
          {rangeSlider('slider-fupa', 'Fupa', 'fupa', params, readouts.percent(params.fupa), (value) => onChange('fupa', value), 'Lower belly pad, always under clothing')}
          {rangeSlider('slider-folds', 'Chubby folds', 'folds', params, readouts.percent(params.folds), (value) => onChange('folds', value), 'Soft rolls where volume gathers')}
        </details>
      </section>
      <section className="group">
        <details open>
          <summary>Hips & seat</summary>
          {rangeSlider('slider-hips', 'Hips', 'hipIn', params, readouts.inches(params.hipIn), (value) => onChange('hipIn', value))}
          {rangeSlider('slider-hip-angle', 'Hip curve angle', 'hipAngle', params, readouts.percent(params.hipAngle), (value) => onChange('hipAngle', value), 'A gradual slope, or a sharp shelf')}
          {rangeSlider('slider-hip-tilt', 'Hip tilt', 'hipTilt', params, readouts.percent(params.hipTilt), (value) => onChange('hipTilt', value), 'Tucked through a forward tilt')}
          {rangeSlider('slider-butt', 'Butt size', 'butt', params, readouts.percent(params.butt), (value) => onChange('butt', value))}
          {rangeSlider('slider-cheek-round', 'Cheek roundness', 'cheekRound', params, readouts.percent(params.cheekRound), (value) => onChange('cheekRound', value))}
          {rangeSlider('slider-cheek-match', 'Cheek-to-hip match', 'cheekMatch', params, readouts.percent(params.cheekMatch), (value) => onChange('cheekMatch', value), 'Cheeks inset, or filling the hip width')}
          {rangeSlider('slider-cheek-height', 'Cheek height', 'cheekHeight', params, params.cheekHeight > 0.6 ? 'High' : params.cheekHeight < 0.4 ? 'Low' : 'Mid', (value) => onChange('cheekHeight', value))}
        </details>
      </section>
      <section className="group">
        <details open>
          <summary>Skin & hair</summary>
          {rangeSlider('slider-skin', 'Skin tone', 'skin', params, readouts.percent(params.skin), (value) => onChange('skin', value), undefined, 'track-skin')}
          <div className="field-label">Hair style</div>
          <Segmented label="Hair style" value={params.hairStyle} options={HAIR} onChange={(value) => onChange('hairStyle', value)} />
          <ColorField label="Hair color" value={params.hairColor} onChange={(value) => onChange('hairColor', value)} />
        </details>
      </section>
      <section className="group">
        <details open>
          <summary>Clothing</summary>
          <div className="field-label">Pose</div>
          <Segmented label="Pose" value={params.bodyPose} options={POSES} onChange={(value) => onChange('bodyPose', value)} />
          <p className="group-note">Every outfit follows the body and stays opaque.</p>
          <div className="outfit-grid">
            {OUTFITS.map((outfit) => (
              <button
                key={outfit.id}
                id={`outfit-${outfit.id}`}
                type="button"
                className="outfit"
                aria-pressed={params.outfit === outfit.id}
                onClick={() => onChange('outfit', outfit.id)}
              >
                {outfit.label}
              </button>
            ))}
          </div>
          <div className="color-row">
            <ColorField label="Primary" value={params.clothPrimary} onChange={(value) => onChange('clothPrimary', value)} />
            <ColorField label="Secondary" value={params.clothSecondary} onChange={(value) => onChange('clothSecondary', value)} />
          </div>
        </details>
      </section>
    </aside>
  )
}
