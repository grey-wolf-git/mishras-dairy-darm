// Shared enums. `key` is what goes in Firestore; the label comes from i18n.

// Animal types. Bull was deliberately removed - the farm has no bull.
export const ANIMAL_TYPES = [
  { value: 'cow', labelKey: 'cow' },
  { value: 'buffalo', labelKey: 'buffalo' },
  { value: 'calf', labelKey: 'calf' },
]

// Health / lifecycle state. Kept separate from the breeding flags below:
// "status" answers "how is this animal doing right now", while `lactating`
// and `pregnant` are its own attributes that can be true in several statuses.
export const ANIMAL_STATUSES = [
  { value: 'healthy', labelKey: 'statusHealthy' },
  { value: 'ill', labelKey: 'statusIll' },
  { value: 'needs_care', labelKey: 'statusNeedsCare' },
  { value: 'sold', labelKey: 'statusSold' },
  { value: 'died', labelKey: 'statusDied' },
]

// Sold and died animals keep their history but leave the working list.
export const INACTIVE_STATUSES = ['sold', 'died']

// Suggested breeds per type. Free text is allowed - these are just hints.
export const BREED_SUGGESTIONS = {
  cow: ['HF', 'Jersey', 'Gir', 'Sahiwal', 'Red Sindhi', 'Tharparkar', 'Rathi', 'Crossbred'],
  buffalo: ['Murrah', 'Jaffarabadi', 'Mehsana', 'Surti', 'Nagpuri', 'Bhadawari'],
  calf: [],
}

// A cow/buffalo is usually dried off about 60 days before calving.
export const DRY_OFF_DAYS_BEFORE_CALVING = 60
// Flag animals that are this close to calving on the dashboard.
export const CALVING_SOON_DAYS = 21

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
