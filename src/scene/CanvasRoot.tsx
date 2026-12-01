import { Component, Suspense, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { useAcademicStore } from '@/store/useAcademicStore'
import { CameraRig } from './CameraRig'
import { SemesterLandscape3D } from './SemesterLandscape3D'
import { SubjectSimulator3D } from './SubjectSimulator3D'
import { CutoffAndDelta3D } from './CutoffAndDelta3D'

interface ErrorBoundaryState {
  hasError: boolean
}

class WebGLErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) return this.props.fallback
    return this.props.children
  }
}

export function CanvasRoot({ fallback }: { fallback: ReactNode }) {
  const { cameraMode, reducedMotion } = useAcademicStore()

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <Canvas
        dpr={[1, 1.5]}
        shadows
        camera={{ position: [0, 7.5, 15.5], fov: 45 }}
        className="h-full w-full touch-none"
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={['#0b0c10']} />
        <fog attach="fog" args={['#0b0c10', 22, 42]} />

        <ambientLight intensity={0.55} />
        <directionalLight
          position={[8, 14, 10]}
          intensity={1.35}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-8, 6, -6]} intensity={0.45} color="#f6d400" />

        <Suspense fallback={null}>
          {cameraMode === 'OVERVIEW' && <SemesterLandscape3D />}
          {cameraMode === 'SIMULATOR' && <SubjectSimulator3D />}
          {cameraMode === 'CUTOFFS' && <CutoffAndDelta3D />}
          <CameraRig mode={cameraMode} reducedMotion={reducedMotion} />
        </Suspense>
      </Canvas>
    </WebGLErrorBoundary>
  )
}
