import { useMemo } from 'react'
import { Html } from '@react-three/drei'
import { getSchemeOrDefault } from '@/data/schemes'
import { computeScenarioDiff } from '@/engine/scenarioDiff'
import { useAcademicStore } from '@/store/useAcademicStore'

export function CutoffAndDelta3D() {
  const { profile, simulation } = useAcademicStore()
  const scheme = getSchemeOrDefault(profile.schemeId)

  const diff = useMemo(
    () => computeScenarioDiff(profile, simulation, scheme),
    [profile, simulation, scheme]
  )

  const scaleY = 0.75
  const baseH = Math.max(0.3, diff.baselineCgpa * scaleY)
  const simH = Math.max(0.3, diff.simulatedCgpa * scaleY)

  return (
    <group>
      <gridHelper args={[22, 22, '#2b2b34', '#18181f']} position={[0, 0, 0]} />

      {/* Baseline CGPA Pillar (Left / Ghost) */}
      <group position={[-1.8, 0, 0]}>
        <mesh position={[0, baseH / 2, 0]} castShadow>
          <boxGeometry args={[1.6, baseH, 1.6]} />
          <meshStandardMaterial
            color="#94a3b8"
            transparent
            opacity={0.42}
            roughness={0.4}
          />
        </mesh>
        <Html position={[0, baseH + 0.55, 0]} center distanceFactor={13}>
          <div className="rounded-md border border-white/15 bg-[#0d0d0d]/90 px-2.5 py-1 font-mono text-xs text-white/80">
            BASE {diff.baselineCgpa.toFixed(2)}
          </div>
        </Html>
      </group>

      {/* Simulated CGPA Pillar (Right / Solid) */}
      <group position={[1.8, 0, 0]}>
        <mesh position={[0, simH / 2, 0]} castShadow>
          <boxGeometry args={[1.6, simH, 1.6]} />
          <meshStandardMaterial
            color={diff.simulatedBacklogs > 0 ? '#fb7185' : '#f6d400'}
            emissive={diff.cgpaDelta > 0 ? '#f6d400' : '#000000'}
            emissiveIntensity={diff.cgpaDelta > 0 ? 0.3 : 0}
            roughness={0.25}
            metalness={0.2}
          />
        </mesh>
        <Html position={[0, simH + 0.55, 0]} center distanceFactor={13}>
          <div className="rounded-md bg-[#f6d400] px-2.5 py-1 font-mono text-xs font-bold text-[#0d0d0d] shadow-lg">
            SIM {diff.simulatedCgpa.toFixed(2)}
            {diff.cgpaDelta !== 0 && (
              <span className="ml-1">
                ({diff.cgpaDelta > 0 ? '+' : ''}
                {diff.cgpaDelta.toFixed(2)})
              </span>
            )}
          </div>
        </Html>
      </group>

      {/* Translucent Horizontal Placement Cutoff Planes */}
      {diff.placementStatuses.map((status, idx) => {
        const y = status.rule.minCgpa * scaleY
        const unlocked = status.simulatedEligible
        const planeColor = unlocked ? '#22c55e' : '#fb7185'

        return (
          <group key={status.rule.id} position={[0, y, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[11, 6]} />
              <meshBasicMaterial
                color={planeColor}
                transparent
                opacity={unlocked ? 0.14 : 0.08}
                side={2}
              />
            </mesh>
            <Html position={[4.6, 0.1, idx * 0.4 - 0.6]} center distanceFactor={14}>
              <div
                className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                  unlocked
                    ? 'border-emerald-400/40 bg-emerald-950/90 text-emerald-300'
                    : 'border-rose-400/35 bg-rose-950/90 text-rose-300'
                }`}
              >
                {status.rule.minCgpa.toFixed(1)} · {status.rule.label}{' '}
                {status.flippedToUnlocked ? '· UNLOCKED' : unlocked ? '· ELIGIBLE' : '· LOCKED'}
              </div>
            </Html>
          </group>
        )
      })}
    </group>
  )
}
