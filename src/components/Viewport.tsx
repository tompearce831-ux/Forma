import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import * as THREE from 'three'
import type { FigureModel } from '../figure/build.ts'

type Frame = FigureModel['pose']
import { describeBust, formatHeight, formatInches, type Params } from '../params.ts'
import { Figure } from './Figure.tsx'

export type View = 'front' | 'three' | 'side' | 'back'

type OrbitHandle = {
  target: THREE.Vector3
  update: () => void
}

const VIEWS: Array<{ id: View; label: string }> = [
  { id: 'front', label: 'Front' },
  { id: 'three', label: '3/4' },
  { id: 'side', label: 'Side' },
  { id: 'back', label: 'Back' },
]

function useBlob() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const context = canvas.getContext('2d')
    if (!context) return null
    const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 64)
    gradient.addColorStop(0, 'rgba(0,0,0,0.45)')
    gradient.addColorStop(1, 'rgba(0,0,0,0)')
    context.fillStyle = gradient
    context.fillRect(0, 0, 128, 128)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    return map
  }, [])
  useEffect(() => () => texture?.dispose(), [texture])
  return texture
}

function Capture({ captureRef }: { captureRef: MutableRefObject<(() => string) | null> }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  useEffect(() => {
    captureRef.current = () => {
      gl.render(scene, camera)
      return gl.domElement.toDataURL('image/png')
    }
    return () => {
      captureRef.current = null
    }
  }, [captureRef, camera, gl, scene])
  return null
}

function Framer({
  pose,
  view,
  nudge,
  fitRequest,
  controlsRef,
}: {
  pose: Frame
  view: View
  nudge: number
  fitRequest: number
  controlsRef: MutableRefObject<OrbitHandle | null>
}) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera
  const seen = useRef<{ fit: number; view: View; nudge: number } | null>(null)
  useLayoutEffect(() => {
    let stop = false
    const run = () => {
      if (stop) return
      const controls = controlsRef.current
      if (!controls) {
        requestAnimationFrame(run)
        return
      }
      if (seen.current?.fit === fitRequest && seen.current.view === view && seen.current.nudge === nudge) return
      const dist = pose.height * 1.35 + Math.max(pose.span, pose.height * 0.42) * 0.95 + 30
      const y = pose.height * 0.48
      const position = {
        front: [0, y + pose.height * 0.03, dist],
        three: [dist * 0.5, y + pose.height * 0.05, dist * 0.76],
        side: [dist, y, dist * 0.06],
        back: [-dist * 0.18, y + pose.height * 0.04, -dist * 0.94],
      }[view]
      camera.position.set(position[0], position[1], position[2])
      camera.near = 0.4
      camera.far = Math.max(500, dist * 8)
      camera.updateProjectionMatrix()
      controls.target.set(0, y, 0)
      controls.update()
      seen.current = { fit: fitRequest, view, nudge }
    }
    run()
    return () => {
      stop = true
    }
  }, [camera, controlsRef, fitRequest, nudge, pose, view])
  return null
}

function Stage({ pose }: { pose: Frame }) {
  const shadow = useBlob()
  const span = Math.max(pose.span, 24)
  return (
    <>
      <color attach="background" args={['#121318']} />
      <hemisphereLight args={['#d5dcea', '#2c2623', 0.7]} />
      <ambientLight intensity={0.3} />
      <directionalLight
        position={[span * 0.2 + 18, pose.height * 0.9, 36]}
        intensity={2.6}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-radius={6}
        shadow-camera-near={1}
        shadow-camera-far={pose.height * 6}
        shadow-camera-left={-span * 1.4}
        shadow-camera-right={span * 1.4}
        shadow-camera-top={pose.height * 1.3}
        shadow-camera-bottom={-span}
      />
      <directionalLight position={[-28, pose.height * 0.7, 22]} intensity={0.55} color="#d5e2f4" />
      <directionalLight position={[10, pose.height * 0.85, -40]} intensity={1.15} color="#ffd0c2" />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={3.2} position={[0, pose.height * 0.7, 8]} scale={[10, 6, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#d5e4f8" position={[-6, pose.height * 0.5, 2]} scale={[4, 8, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#ffd8cc" position={[4, pose.height * 0.8, -6]} scale={[3, 8, 1]} />
        <Lightformer form="rect" intensity={1.1} position={[0, pose.height + 4, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 8, 1]} />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[pose.platformR, 80]} />
        <meshStandardMaterial color="#191b21" roughness={0.94} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[pose.platformR * 0.965, pose.platformR, 80]} />
        <meshBasicMaterial color="#3c352f" />
      </mesh>
      {shadow ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0.3]}>
          <planeGeometry args={[pose.platformR * 1.35, pose.platformR * 0.85]} />
          <meshBasicMaterial map={shadow} transparent depthWrite={false} />
        </mesh>
      ) : null}
    </>
  )
}

export function Viewport({
  params,
  model,
  fitRequest,
  busy,
  captureRef,
}: {
  params: Params
  model: FigureModel | null
  fitRequest: number
  busy: boolean
  captureRef: MutableRefObject<(() => string) | null>
}) {
  const controls = useRef<OrbitHandle | null>(null)
  const [view, setView] = useState<View>('three')
  const [nudge, setNudge] = useState(0)
  const bust = describeBust(params)

  function chooseView(next: View) {
    setView(next)
    setNudge((value) => value + 1)
  }

  return (
    <div className={`stage ${busy ? 'is-busy' : ''}`}>
      <Canvas
        shadows
        dpr={[1, 1.6]}
        camera={{ fov: 32, position: [36, 34, 86], near: 0.4, far: 800 }}
        gl={{ antialias: true, preserveDrawingBuffer: true, alpha: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.08
          gl.outputColorSpace = THREE.SRGBColorSpace
          gl.shadowMap.type = THREE.PCFShadowMap
        }}
      >
        {model ? <Stage pose={model.pose} /> : <color attach="background" args={['#121318']} />}
        {model ? <Figure model={model} params={params} /> : null}
        <OrbitControls
          ref={(node) => {
            controls.current = node
          }}
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={0.12}
          maxPolarAngle={Math.PI * 0.92}
          minDistance={Math.max(18, (model?.pose.height ?? 66) * 0.28)}
          maxDistance={Math.max(380, (model?.pose.span ?? 40) * 4.5, (model?.pose.height ?? 66) * 3.4)}
        />
        {model ? (
          <Framer pose={model.pose} view={view} nudge={nudge} fitRequest={fitRequest} controlsRef={controls} />
        ) : null}
        <Capture captureRef={captureRef} />
      </Canvas>
      <p className="orbit-hint">Drag to orbit · scroll to zoom</p>
      <div className="stage-hud">
        <div className="measures">
          <div>
            <span>Height</span>
            <strong id="measure-height">{formatHeight(params.heightIn)}</strong>
          </div>
          <div>
            <span>Bust</span>
            <strong id="measure-bust">{formatInches(params.bustIn)}</strong>
            <em>~{bust.label}</em>
          </div>
          <div>
            <span>Waist</span>
            <strong id="measure-waist">{formatInches(params.waistIn)}</strong>
          </div>
          <div>
            <span>Hips</span>
            <strong id="measure-hips">{formatInches(params.hipIn)}</strong>
          </div>
        </div>
        <div className="view-switch" role="group" aria-label="Camera">
          {VIEWS.map((item) => (
            <button key={item.id} id={`view-${item.id}`} type="button" aria-pressed={view === item.id} onClick={() => chooseView(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {busy ? <div className="sculpting">Sculpting</div> : null}
      {!model ? <div className="stage-empty">Shaping the figure…</div> : null}
    </div>
  )
}
