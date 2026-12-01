import type { VtuSchemeConfig } from '@/schemas/vtuScheme.schema'
import scheme2022 from './scheme-2022.json'
import scheme2021 from './scheme-2021.json'
import scheme2018 from './scheme-2018.json'

export const SCHEMES: Record<string, VtuSchemeConfig> = {
  '2022': scheme2022 as VtuSchemeConfig,
  '2021': scheme2021 as VtuSchemeConfig,
  '2018': scheme2018 as VtuSchemeConfig,
}

export const SCHEME_LIST: VtuSchemeConfig[] = [
  SCHEMES['2022'],
  SCHEMES['2021'],
  SCHEMES['2018'],
]

export function getSchemeOrDefault(schemeId?: string): VtuSchemeConfig {
  if (schemeId && SCHEMES[schemeId]) {
    return SCHEMES[schemeId]
  }
  return SCHEMES['2022']
}
