import { useMemo, useState } from 'react'
import { Html } from '@react-three/drei'
import { getSchemeOrDefault } from '@/data/schemes'
import { resolveGrade } from '@/engine/grading'
import { applySimulation } from '@/engine/scenarioDiff'
import { useAcademicStore } from '@/store/useAcademicStore'

export function SubjectSimulator3D() {
  const {
    profile,
    simulation,
    activeSemesterNumber,
    selectedCourseId,
    selectCourse,
  } = useAcademicStore()
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const scheme = getSchemeOrDefault(profile.schemeId)
  const simProfile = useMemo(
    () => applySimulation(profile, simulation, scheme),
    [profile, simulation, scheme]
  )

  const activeSem =
    simProfile.semesters.find((s) => s.semesterNumber === activeSemesterNumber) ??
    simProfile.semesters[0]

  const courses = activeSem?.courses ?? []
  const radius = Math.max(3.8, courses.length * 0.75)

  return (
    <group>
      <gridHelper args={[24, 24, '#2b2b34', '#18181f']} position={[0, 0, 0]} />

      {courses.map((course, idx) => {
        const angle =
          courses.length === 1
            ? 0
            : ((idx / (courses.length - 1)) - 0.5) * Math.PI * 0.85
        const x = Math.sin(angle) * radius
        const z = -Math.cos(angle) * (radius * 0.55) + 1.5

        const grade = resolveGrade(course, scheme)
        const height = Math.max(0.35, (grade.effectiveTotal / 100) * 6.5)
        const isSelected = course.id === selectedCourseId
        const isHovered = course.id === hoveredId
        const isNearBoundary =
          grade.isPass &&
          grade.marksToNextGrade !== null &&
          grade.marksToNextGrade <= 3

        const color = !grade.isPass
          ? '#fb7185'
          : isNearBoundary
          ? '#f59e0b'
          : grade.gradePoints >= 9
          ? '#22c55e'
          : '#f6d400'

        return (
          <group key={course.id} position={[x, 0, z]}>
            <mesh
              position={[0, height / 2, 0]}
              castShadow
              receiveShadow
              onPointerOver={(e) => {
                e.stopPropagation()
                setHoveredId(course.id)
                document.body.style.cursor = 'pointer'
              }}
              onPointerOut={() => {
                setHoveredId(null)
                document.body.style.cursor = 'auto'
              }}
              onClick={(e) => {
                e.stopPropagation()
                selectCourse(course.id)
              }}
            >
              <boxGeometry args={[1.15, height, 1.15]} />
              <meshStandardMaterial
                color={color}
                emissive={isSelected || isHovered || isNearBoundary ? color : '#000000'}
                emissiveIntensity={
                  isSelected ? 0.45 : isNearBoundary ? 0.25 : isHovered ? 0.2 : 0
                }
                roughness={0.25}
                metalness={0.2}
              />
            </mesh>

            {/* Near-boundary amber halo ring */}
            {isNearBoundary && (
              <mesh position={[0, height + 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.78, 0.045, 12, 32]} />
                <meshBasicMaterial color="#f59e0b" />
              </mesh>
            )}

            <Html position={[0, height + 0.55, 0]} center distanceFactor={13}>
              <button
                type="button"
                onClick={() => selectCourse(course.id)}
                className={`whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold transition ${
                  isSelected
                    ? 'bg-[#f6d400] text-[#0d0d0d] shadow-lg'
                    : 'border border-white/15 bg-[#0d0d0d]/90 text-white/90'
                }`}
              >
                {course.subjectCode} · {grade.gradeLetter} ({grade.effectiveTotal})
                {isNearBoundary && (
                  <span className="ml-1 text-amber-300">
                    +{grade.marksToNextGrade}→{grade.nextGradeLetter}
                  </span>
                )}
              </button>
            </Html>
          </group>
        )
      })}
    </group>
  )
}
