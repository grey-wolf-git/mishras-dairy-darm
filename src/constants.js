// Shared enums. `key` is what goes in Firestore; the label comes from i18n.

// One role for now: super_owner can do everything - add and remove people,
// edit and delete any record. Other roles will be added here later; keeping it
// to a single role avoids accidentally locking someone out of their own farm.
export const ROLES = [{ value: 'super_owner', labelKey: 'roleSuperOwner' }]

// Animal types. Just two: a cow or a buffalo. A young animal is still a cow or
// a buffalo - its age tells you it is young, and `parentId` links it to its
// mother. There is no separate "calf" type and no bull (the farm has none).
export const ANIMAL_TYPES = [
  { value: 'cow', labelKey: 'cow' },
  { value: 'buffalo', labelKey: 'buffalo' },
]

/** Label key for an animal's type, tolerating older records with type 'calf'. */
export function typeLabelKey(animal) {
  const t = animal?.type
  if (t === 'buffalo') return 'buffalo'
  if (t === 'cow') return 'cow'
  // Legacy records created before the type was simplified.
  if (t === 'calf') return animal?.calfKind === 'buffalo' ? 'buffalo' : 'cow'
  return 'cow'
}

/**
 * Cow / buffalo glyph for a list row or icon slot.
 *
 * Deliberately emoji rather than one of the SVG icons in components/icons:
 * the farm prefers these two, they are instantly readable at a glance, and
 * everyone already recognises them from WhatsApp.
 */
export function typeEmoji(animal) {
  return animal?.type === 'buffalo' || animal?.calfKind === 'buffalo' ? '🐃' : '🐄'
}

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
