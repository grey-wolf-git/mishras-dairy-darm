// Shared enums. `key` is what goes in Firestore; the label comes from i18n.

export const ANIMAL_TYPES = [
  { value: 'cow', labelKey: 'cow' },
  { value: 'buffalo', labelKey: 'buffalo' },
  { value: 'calf', labelKey: 'calf' },
  { value: 'bull', labelKey: 'bull' },
]

export const ANIMAL_STATUSES = [
  { value: 'healthy', labelKey: 'statusHealthy' },
  { value: 'ill', labelKey: 'statusIll' },
  { value: 'needs_care', labelKey: 'statusNeedsCare' },
  { value: 'pregnant', labelKey: 'statusPregnant' },
  { value: 'dry', labelKey: 'statusDry' },
  { value: 'sold', labelKey: 'statusSold' },
  { value: 'died', labelKey: 'statusDied' },
]

// Sold and died animals keep their history but leave the working list.
export const INACTIVE_STATUSES = ['sold', 'died']

export const EXPENSE_CATEGORIES = [
  { value: 'feed', labelKey: 'catFeed' },
  { value: 'fodder', labelKey: 'catFodder' },
  { value: 'medicine', labelKey: 'catMedicine' },
  { value: 'vet', labelKey: 'catVet' },
  { value: 'labour', labelKey: 'catLabour' },
  { value: 'electricity', labelKey: 'catElectricity' },
  { value: 'transport', labelKey: 'catTransport' },
  { value: 'equipment', labelKey: 'catEquipment' },
  { value: 'other', labelKey: 'catOther' },
]

export const INCOME_SOURCES = [
  { value: 'milk', labelKey: 'srcMilk' },
  { value: 'animal_sale', labelKey: 'srcAnimalSale' },
  { value: 'other', labelKey: 'srcOther' },
]

export const CARE_TYPES = [
  { value: 'vaccination', labelKey: 'careVaccination' },
  { value: 'illness', labelKey: 'careIllness' },
  { value: 'treatment', labelKey: 'careTreatment' },
  { value: 'ai', labelKey: 'careAI' },
  { value: 'pregnancy_check', labelKey: 'carePregnancyCheck' },
  { value: 'calving', labelKey: 'careCalving' },
  { value: 'dry_off', labelKey: 'careDryOff' },
]

export const SESSIONS = [
  { value: 'morning', labelKey: 'morning' },
  { value: 'evening', labelKey: 'evening' },
]

export function labelFor(list, value, t) {
  const found = list.find((x) => x.value === value)
  return found ? t(found.labelKey) : value
}
