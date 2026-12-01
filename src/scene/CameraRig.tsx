import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { CameraViewMode } from '@/types/academic'

interface CameraRigProps {
  mode: CameraViewMode
  reducedMotion: boolean
}

const PRESETS: Record<
  CameraViewMode,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  OVERVIEW: { pos: [0, 7.5, 15.5], target: [0, 3.2, 0] },
  SIMULATOR: { pos: [0, 5.2, 11.5], target: [0, 2.8, 0] },
  CUTOFFS: { pos: [8.5, 6.2, 11.5], target: [0, 4.2, 0] },
}

export function CameraRig({ mode, reducedMotion }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const { camera } = useThree()
  const targetPos = useRef(new THREE.Vector3(...PRESETS.OVERVIEW.pos))
  const targetLook = useRef(new THREE.Vector3(...PRESETS.OVERVIEW.target))
  const lastMode = useRef<CameraViewMode>(mode)

  if (lastMode.current !== mode) {
    lastMode.current = mode
    targetPos.current.set(...PRESETS[mode].pos)
    targetLook.current.set(...PRESETS[mode].target)
    if (reducedMotion) {
      camera.position.copy(targetPos.current)
      controlsRef.current?.target.copy(targetLook.current)
      controlsRef.current?.update()
    }
  }

  useFrame((_, delta) => {
    if (reducedMotion) return
    const t = Math.min(1, delta * 3.5)
    // Gently nudge toward preset only while mode recently changed
    if (camera.position.distanceTo(targetPos.current) > 0.08 && controlsRef.current) {
      camera.position.lerp(targetPos.current, t * 0.35)
      controlsRef.current.target.lerp(targetLook.current, t * 0.45)
      controlsRef.current.update()
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!reducedMotion}
      dampingFactor={0.06}
      minDistance={5}
      maxDistance={28}
      maxPolarAngle={Math.PI / 2 - 0.04}
      target={PRESETS[mode].target}
    />
  )
}
