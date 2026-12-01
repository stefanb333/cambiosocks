import { isHexColor } from '../lib/panel-color'
import type { Field } from 'payload'

/** Boja obojenog bloka sa tekstom (pored ili iznad slike); boja teksta se bira sama. */
export const panelColorField = (name: string, emptyMeans: string): Field => ({
  name,
  label: 'Boja pozadine teksta',
  type: 'text',
  validate: (value: string | null | undefined) =>
    !value || isHexColor(value) || 'Upišite heks boju, npr. #c8102e.',
  admin: {
    description: `Heks boja, npr. #c8102e (crvena), #1d5c3f (zelena), #fae800 (žuta) ili #000000 (crna). Prazno = ${emptyMeans}. Tekst je sam beo ili crn, da se dobro čita.`,
  },
})
