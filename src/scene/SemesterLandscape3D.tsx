import { useMemo, useState } from 'react'
import { Html, Line } from '@react-three/drei'
import { getSchemeOrDefault } from '@/data/schemes'
import { calculateCumulativeCgpa } from '@/engine/gpaCalculator'
import { applySimulation } from '@/engine/scenarioDiff'
import { useAcademicStore } from '@/store/useAcademicStore'

export function SemesterLandscape3D() {
  const {
    profile,
    simulation,
    activeSemesterNumber,
    setActiveSemester,
    setCameraMode,
  } = useAcademicStore()
  const [hoveredSem, setHoveredSem] = useState<number | null>(null)

  const scheme = getSchemeOrDefault(profile.schemeId)
  const simProfile = useMemo(
    () => applySimulation(profile, simulation, scheme),
    [profile, simulation, scheme]
  )

  const baseCalc = useMemo(
    () =>
      calculateCumulativeCgpa(profile.semesters, scheme, {
        isLateralEntry: profile.isLateralEntry,
      }),
    [profile, scheme]
  )

  const simCalc = useMemo(
    () =>
      calculateCumulativeCgpa(simProfile.semesters, scheme, {
        isLateralEntry: simProfile.isLateralEntry,
      }),
    [simProfile, scheme]
  )

  const sems = simCalc.semesterResults
  const spacing = 2.5
  const startX = -((sems.length - 1) * spacing) / 2

  const splinePoints = useMemo(() => {
    if (sems.length < 2) return []
    const pts: [number, number, number][] = []
    let runningPoints = 0
    let runningCredits = 0
    sems.forEach((s, i) => {
      runningPoints += s.totalGradePoints
      runningCredits += s.registeredCredits
      const cum = runningCredits > 0 ? runningPoints / runningCredits : 0
      pts.push([startX + i * spacing, Math.max(0.25, cum * 0.72 + 0.35), 0])
    })
    return pts
  }, [sems, startX])

  return (
    <group>
      {/* Calibrated ground reference grid */}
      <gridHelper args={[26, 26, '#2b2b34', '#18181f']} position={[0, 0, 0]} />

      {sems.map((sem, idx) => {
        const baseSem = baseCalc.semesterResults.find(
          (b) => b.semesterNumber === sem.semesterNumber
        )
        const x = startX + idx * spacing
        const height = Math.max(0.3, sem.displaySgpa * 0.72)
        const baseHeight = Math.max(0.3, (baseSem?.displaySgpa ?? sem.displaySgpa) * 0.72)
        // Credit-weighted width (12..26 credits -> 0.85..1.45)
        const width = Math.max(0.85, Math.min(1.5, sem.registeredCredits / 18))
        const isActive = sem.semesterNumber === activeSemesterNumber
        const isHovered = hoveredSem === sem.semesterNumber

        const color =
          sem.activeBacklogs > 0
            ? '#fb7185'
            : isActive
            ? '#f6d400'
            : sem.displaySgpa >= 8.0
            ? '#22c55e'
            : '#38bdf8'

        return (
          <group key={sem.semesterNumber} position={[x, 0, 0]}>
            {/* Baseline ghost pillar if simulation changed SGPA */}
            {Math.abs(height - baseHeight) > 0.05 && (
              <mesh position={[0, baseHeight / 2, 0]}>
                <boxGeometry args={[width * 1.06, baseHeight, width * 1.06]} />
                <meshBasicMaterial
                  color="#94a3b8"
                  wireframe
                  transparent
                  opacity={0.35}
                />
              </mesh>
            )}

            {/* Main SGPA pillar */}
            <mesh
              position={[0, height / 2, 0]}
              castShadow
              receiveShadow
              onPointerOver={(e) => {
                e.stopPropagation()
                setHoveredSem(sem.semesterNumber)
                document.body.style.cursor = 'pointer'
              }}
              onPointerOut={() => {
                setHoveredSem(null)
                document.body.style.cursor = 'auto'
              }}
              onClick={(e) => {
                e.stopPropagation()
                setActiveSemester(sem.semesterNumber)
                setCameraMode('SIMULATOR')
              }}
            >
              <boxGeometry args={[width, height, width]} />
              <meshStandardMaterial
                color={color}
                emissive={isActive || isHovered ? color : '#000000'}
                emissiveIntensity={isActive ? 0.35 : isHovered ? 0.22 : 0}
                roughness={0.28}
                metalness={0.18}
              />
            </mesh>

            {/* Semester floor label */}
            <Html position={[0, -0.45, width / 2 + 0.5]} center distanceFactor={14}>
              <button
                type="button"
                onClick={() => {
                  setActiveSemester(sem.semesterNumber)
                  setCameraMode('SIMULATOR')
                }}
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tracking-tight transition ${
                  isActive
                    ? 'bg-[#f6d400] text-[#0d0d0d]'
                    : 'bg-[#141417]/90 text-white/80 border border-white/15'
                }`}
              >
                S{sem.semesterNumber} · {sem.displaySgpa.toFixed(2)}
              </button>
            </Html>

            {/* Hover tooltip */}
            {isHovered && (
              <Html position={[0, height + 0.85, 0]} center distanceFactor={12}>
                <div className="pointer-events-none w-44 rounded-lg border border-white/15 bg-[#0d0d0d]/95 p-2.5 text-left shadow-xl backdrop-blur">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#f6d400]">
                      SEM {sem.semesterNumber}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-white">
                      {sem.displaySgpa.toFixed(2)} SGPA
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-white/70">
                    Credits: {sem.earnedCredits}/{sem.registeredCredits}
                    {sem.activeBacklogs > 0 && (
                      <span className="ml-2 text-rose-400">
                        · {sem.activeBacklogs} backlog
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[10px] text-white/45">
                    Click to inspect subjects
                  </div>
                </div>
              </Html>
            )}
          </group>
        )
      })}

      {/* Cumulative CGPA trajectory spline */}
      {splinePoints.length >= 2 && (
        <Line
          points={splinePoints}
          color="#f6d400"
          lineWidth={2.5}
          dashed={false}
        />
      )}
    </group>
  )
}
