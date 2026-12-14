import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { FigureModel, Part } from '../figure/build.ts'
import { skinColor, type Params } from '../params.ts'

function useGeometry(part: Part) {
  const geometry = useMemo(() => {
    const next = new THREE.BufferGeometry()
    next.setAttribute('position', new THREE.BufferAttribute(part.positions, 3))
    next.setAttribute('normal', new THREE.BufferAttribute(part.normals, 3))
    if (part.colors) next.setAttribute('color', new THREE.BufferAttribute(part.colors, 3))
    next.setIndex(new THREE.BufferAttribute(part.indices, 1))
    return next
  }, [part])
  useEffect(() => () => geometry.dispose(), [geometry])
  return geometry
}

function mixShoe(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16)
  const channel = (shift: number, bias: number) => Math.round((((value >> shift) & 255) * 0.28) + bias)
  return `rgb(${channel(16, 28)}, ${channel(8, 22)}, ${channel(0, 18)})`
}

function PartMesh({ part, params }: { part: Part; params: Params }) {
  const geometry = useGeometry(part)
  const cloth = part.material === 'primary' || part.material === 'secondary' || part.material === 'shoe' || part.material === 'sole'
  const color = part.material === 'primary'
    ? params.clothPrimary
    : part.material === 'secondary'
      ? params.clothSecondary
      : part.material === 'shoe'
        ? mixShoe(params.clothSecondary)
        : part.material === 'sole'
          ? '#1a1614'
          : part.material === 'hair'
            ? params.hairColor
            : part.material === 'sclera'
              ? '#f6f3ef'
              : part.material === 'iris'
                ? '#4e382c'
                : part.material === 'pupil'
                  ? '#140f0d'
                  : part.material === 'lash'
                    ? '#1c1412'
                    : part.material === 'teeth'
                      ? '#f3efe8'
                      : part.material === 'seat'
                        ? '#2a2c33'
                        : skinColor(params.skin)
  const hair = part.material === 'hair'
  const skin = part.material === 'skin'
  return (
    <mesh geometry={geometry} castShadow receiveShadow renderOrder={cloth ? 2 : hair ? 3 : 0}>
      <meshPhysicalMaterial
        color={color}
        roughness={skin ? 0.44 : part.roughness}
        metalness={0}
        sheen={skin ? 0.46 : hair ? 0.85 : part.sheen}
        sheenRoughness={skin ? 0.38 : 0.45}
        sheenColor={skin ? '#f3c2b0' : color}
        clearcoat={skin ? 0.1 : part.material === 'sclera' || part.material === 'iris' ? 0.45 : cloth && part.roughness < 0.5 ? 0.16 : 0.03}
        clearcoatRoughness={0.45}
        envMapIntensity={skin ? 0.48 : 0.62}
        vertexColors={skin}
        side={THREE.DoubleSide}
        polygonOffset={cloth}
        polygonOffsetFactor={cloth ? -2 : 0}
        polygonOffsetUnits={cloth ? -2 : 0}
      />
    </mesh>
  )
}

export function Figure({ model, params }: { model: FigureModel; params: Params }) {
  return (
    <group>
      {model.parts.map((part) => <PartMesh key={part.id} part={part} params={params} />)}
    </group>
  )
}
