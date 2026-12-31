import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import {
  ANIMAL_GENDERS,
  ANIMAL_STATUSES,
  ANIMAL_TYPES,
  BREED_SUGGESTIONS,
  genderLabelKey,
  typeEmoji,
} from '../constants'
import { repo, todayISO, formatDate, formatMoney } from '../db'
import {
  ageFromDob,
  animalState,
  minusDays,
  nextDewormDate,
  nextHeatDate,
  predictCalvingDate,
} from '../lib/animalState'
import { photoFromCropped } from '../lib/photo'
import PhotoCrop from '../components/PhotoCrop'
import {
  BackButton,
  Carousel,
  Field,
  FormGroup,
  MoreDetails,
  Segmented,
  SkeletonForm,
  Spinner,
  StateFlagBadges,
  YesNo,
  useToast,
} from '../components/UI'
import { ChevronRightIcon, ExpenseIcon, HealthIcon, MilkIcon } from '../components/icons'

/**
 * Breed field: a text input with its own suggestion menu, so a breed can be
 * picked from the list or typed when it is not there. The text is the value
 * either way - typing keeps whatever was typed; picking fills it in.
 *
 * A <datalist> does both but looks like a plain text box and on mobile is
 * an unpredictable native popup. This is the same idea with an explicit
 * arrow: the list opens only on the arrow (or when the field is focused and
 * the list hasn't been dismissed), and filtering keeps it short.
 */
function BreedField({
  value,
  options,
  placeholder,
  open,
  onOpen,
  onChange,
  onPick,
}) {
  const { t } = useApp()
  const boxRef = useRef(null)

  // Close the menu on any tap outside the field. Pointerdown rather than
  // click, so tapping a suggestion does not first blur the input and close
  // the list before the pick lands.
  useEffect(() => {
    if (!open) return undefined
    const onDoc = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) onOpen(false)
    }
    document.addEventListener('pointerdown', onDoc)
    return () => document.removeEventListener('pointerdown', onDoc)
  }, [open, onOpen])

  const q = String(value || '').trim().toLowerCase()
  const shown = q
    ? options.filter((b) => b.toLowerCase().includes(q) && b.toLowerCase() !== q)
    : options

  return (
    <div className="breed-field" ref={boxRef}>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={t('breed')}
        autoComplete="off"
        onFocus={() => onOpen(true)}
      />
      <button
        type="button"
        className="breed-field-toggle"
        aria-label={t('breed')}
        aria-expanded={open}
        onClick={() => onOpen(!open)}
      >
        <span aria-hidden="true" className="breed-field-caret" />
      </button>
      {open && shown.length > 0 && (
        <ul className="breed-field-menu" role="listbox" aria-label={t('breed')}>
          {shown.map((b) => (
            <li key={b}>
              <button
                type="button"
                role="option"
                aria-selected={b === value}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onPick(b)}
              >
                {b}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** A read-only list of label/value facts on the overview slide. */
function FactList({ facts }) {
  return (
    <dl className="fact-list">
      {facts.map((f) => (
        <div className="fact-row" key={f.label}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Label key for a stored status value, tolerating old 'pregnant'/'dry' rows. */
function statusLabelKey(status) {
  const map = {
    healthy: 'statusHealthy',
    ill: 'statusIll',
    needs_care: 'statusNeedsCare',
    sold: 'statusSold',
    died: 'statusDied',
    pregnant: 'statusPregnant',
    dry: 'statusDry',
  }
  return map[status] ?? 'statusHealthy'
}

const blankAnimal = () => ({
  tagNo: '',
  name: '',
  type: 'cow',
  gender: 'female',
  breed: '',
  dob: '',
  status: 'healthy',
  statusNote: '',
  parentId: '',
  // What the animal cost to buy. Informational only - it is never counted as
  // an expense, so it does not affect monthly profit.
  purchasePrice: '',
  purchaseDate: '',
  // 'bought' = money spent to acquire it; 'born' = born on the farm (no cost).
  source: 'bought',
  lactating: true,
  pregnant: false,
  lastCalvingDate: '',
  // The date the animal was bred / confirmed pregnant. The expected calving
  // date is predicted from it and the animal's type (cow 283 days, buffalo
  // 310), so only this one date is asked for.
  pregnantSince: '',
  expectedCalvingDate: '',
  lactationNo: '',
  // AI / breeding record, last heat and deworming date, all optional. The
  // next-heat and next-deworming dates are derived from these two.
  aiDate: '',
  aiCount: '',
  aiBull: '',
  lastHeatDate: '',
  lastDewormDate: '',
  // Small JPEG data URL (see lib/photo.js), not a URL to a file server.
  photo: '',
})

/** Route wrapper: loads the animal, then hands off to the editor. */
export default function AnimalForm() {
  const { t } = useApp()
  const { id } = useParams()
  const { rows: animals, loading } = useCollection('animals')

  if (!id) return <AnimalEditor animal={null} allAnimals={animals} />

  if (loading && !animals.length) {
    return (
      <div className="screen">
        <SkeletonForm groups={2} fields={3} />
      </div>
    )
  }

  const animal = animals.find((a) => a.id === id)
  if (!animal && !loading) {
    return (
      <div className="screen">
        <div className="card center muted" style={{ padding: 28 }}>
          {t('noData')}
        </div>
      </div>
    )
  }
  if (!animal) return <Spinner />

  // key forces a fresh editor (and fresh local state) if the animal changes.
  return <AnimalEditor key={animal.id} animal={animal} allAnimals={animals} />
}

/**
 * The editor. Seeded directly from the animal prop - remounting is the reset,
 * so there is no "hydrate from effect" step.
 */
function AnimalEditor({ animal, allAnimals }) {
  const { t, lang } = useApp()
  const { show } = useToast()
  const nav = useNavigate()
  const id = animal?.id
  const isEdit = Boolean(id)
  const today = todayISO()

  const [form, setForm] = useState(() => ({
    ...blankAnimal(),
    ...(animal
      ? {
          tagNo: animal.tagNo ?? '',
          name: animal.name ?? '',
          type: animal.type === 'buffalo' ? 'buffalo' : 'cow',
          gender: genderLabelKey(animal),
          breed: animal.breed ?? '',
          dob: animal.dob ?? '',
          status: animal.status ?? 'healthy',
          statusNote: animal.statusNote ?? '',
          parentId: animal.parentId ?? '',
          purchasePrice: animal.purchasePrice ?? '',
          purchaseDate: animal.purchaseDate ?? '',
          source: animal.source === 'born' ? 'born' : 'bought',
          // These two MUST be loaded from the stored animal. They were missing,
          // so the page always showed the defaults (milking = yes, pregnant =
          // no) no matter what was saved - and pressing Save then overwrote the
          // real values with those defaults.
          lactating: animal.lactating === true,
          pregnant: animal.pregnant === true,
          lastCalvingDate: animal.lastCalvingDate ?? '',
          pregnantSince: animal.pregnantSince ?? '',
          expectedCalvingDate: animal.expectedCalvingDate ?? '',
          lactationNo: animal.lactationNo ?? '',
          aiDate: animal.aiDate ?? '',
          aiCount: animal.aiCount ?? '',
          aiBull: animal.aiBull ?? '',
          lastHeatDate: animal.lastHeatDate ?? '',
          lastDewormDate: animal.lastDewormDate ?? '',
          photo: animal.photo ?? '',
        }
      : {}),
  }))
  const [busy, setBusy] = useState(false)
  const [breedOpen, setBreedOpen] = useState(false)
  // Which slide of the record is showing. Slide 0 is the read-only overview;
  // slides 1 and 2 are the editable form. Save only makes sense on the edit
  // slides, so its row is tied to this.
  const [slide, setSlide] = useState(0)
  const savingRef = useRef(false)

  const scope = [['animalId', '==', id ?? '__new__']]
  // Milk is still read, but only to total this animal's lifetime litres for the
  // stat on the milk slide - the page no longer lists the individual records.
  const { rows: milkRows } = useCollection('milk', { where: scope })
  const { rows: expenseRows } = useCollection('expenses', { where: scope })

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const canSave = Boolean(form.tagNo.trim() || form.name.trim())

  const save = async () => {
    if (!canSave || savingRef.current) return
    savingRef.current = true
    setBusy(true)
    const data = {
      ...form,
      tagNo: form.tagNo.trim(),
      name: form.name.trim(),
      gender: form.gender === 'male' ? 'male' : 'female',
      breed: form.breed.trim(),
      lactating: Boolean(form.lactating),
      pregnant: Boolean(form.pregnant),
      lactationNo: form.lactationNo === '' ? '' : Number(form.lactationNo),
      aiCount: form.aiCount === '' ? '' : Number(form.aiCount),
      aiBull: String(form.aiBull || '').trim(),
      aiDate: form.aiDate || '',
      lastHeatDate: form.lastHeatDate || '',
      lastDewormDate: form.lastDewormDate || '',
      photo: form.photo || '',
      // Informational only. Deliberately NOT written to `expenses`, so buying an
      // animal never shows up as a monthly loss.
      purchasePrice: form.purchasePrice === '' ? '' : Number(form.purchasePrice),
      purchaseDate: form.purchaseDate || '',
      source: form.source === 'born' ? 'born' : 'bought',
      statusUpdatedAt: today,
    }
    try {
      if (isEdit) await repo.update('animals', id, data)
      else await repo.add('animals', data)
      show(t('animalSaved'))
      nav('/animals')
    } finally {
      savingRef.current = false
      setBusy(false)
    }
  }

  /** Save a field immediately from a chip/badge control (detail view only). */
  const quickUpdate = async (patch) => {
    const before = { ...form }
    setForm((f) => ({ ...f, ...patch }))
    try {
      await repo.update('animals', id, patch)
    } catch (err) {
      // Roll the UI back and SAY so. Before this, a rejected write (e.g. the
      // security rules refusing a worker's edit) changed the chip on screen and
      // then silently reverted on reload - which looked like "not saving".
      console.error('[animal] update failed', err)
      setForm(before)
      setSaveError(t('saveFailed'))
    }
  }

  const [saveError, setSaveError] = useState('')

  // ---- photo ----
  // The picture is downscaled to a small JPEG data URL (see lib/photo.js) and
  // written onto the animal straight away, the same way the status chips save
  // on tap - there is nothing to wait for on Save.
  const photoInputRef = useRef(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [cropSrc, setCropSrc] = useState('')
  const onPickPhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.type && !file.type.startsWith('image/')) return
    if (file.size > 12 * 1024 * 1024) return
    setCropSrc(URL.createObjectURL(file))
  }
  const onCropCancel = () => {
    if (cropSrc && cropSrc.startsWith('blob:')) URL.revokeObjectURL(cropSrc)
    setCropSrc('')
  }
  const onCropDone = async (dataUrl) => {
    const src = cropSrc
    setCropSrc('')
    if (src && src.startsWith('blob:')) URL.revokeObjectURL(src)
    setPhotoBusy(true)
    try {
      const finalUrl = await photoFromCropped(dataUrl)
      setForm((f) => ({ ...f, photo: finalUrl }))
      if (isEdit) await repo.update('animals', id, { photo: finalUrl })
    } catch (err) {
      console.error('[animal] photo failed', err)
    } finally {
      setPhotoBusy(false)
    }
  }
  const removePhoto = async () => {
    setForm((f) => ({ ...f, photo: '' }))
    if (isEdit) await repo.update('animals', id, { photo: '' })
  }

  const remove = async () => {
    const label = form.name || `#${form.tagNo}`
    if (!window.confirm(t('confirmDeleteAnimal', { name: label }))) return
    await repo.remove('animals', id)
    show(t('animalDeleted'))
    nav('/animals')
  }

  const totalMilk = milkRows.reduce((a, r) => a + (Number(r.litres) || 0), 0)
  const ownExpense = expenseRows.reduce((a, r) => a + (Number(r.amount) || 0), 0)
  const state = animalState(form, today)
  const age = ageFromDob(form.dob, today)
  // Predict the delivery date from the pregnancy date + animal type. Falls
  // back to a manually stored expectedCalvingDate for older records that
  // have no pregnancy date.
  const predictedCalvingDate = form.pregnantSince
    ? predictCalvingDate(form.pregnantSince, form.type)
    : ''
  const effectiveCalvingDate = predictedCalvingDate || form.expectedCalvingDate || ''
  const dryOffDate = effectiveCalvingDate
    ? minusDays(effectiveCalvingDate, 60)
    : ''
  // Derived from the last recorded dates - see lib/animalState.js.
  const nextHeat = nextHeatDate(form.lastHeatDate)
  const nextDeworming = nextDewormDate(form.lastDewormDate)
  // Keep the stored expected date in step with the prediction so the list,
  // dashboard and milk pickers all agree without a separate Save tap.
  const setPregnantSince = (date) => {
    const predicted = date ? predictCalvingDate(date, form.type) : ''
    setForm((f) => ({ ...f, pregnantSince: date, expectedCalvingDate: predicted }))
    if (isEdit) repo.update('animals', id, { pregnantSince: date, expectedCalvingDate: predicted })
  }
  const setType = (type) => {
    const predicted = form.pregnantSince ? predictCalvingDate(form.pregnantSince, type) : ''
    setForm((f) => ({ ...f, type, expectedCalvingDate: predicted || f.expectedCalvingDate }))
    if (isEdit && predicted) repo.update('animals', id, { type, expectedCalvingDate: predicted })
  }
  const breeds = BREED_SUGGESTIONS[form.type] ?? []

  const breedOptions = Array.from(
    new Set([...breeds, ...(form.breed ? [form.breed] : [])]),
  )

  // The detail view shows status as one dropdown that saves straight away.
  // A new animal has no record yet, so it keeps the plain form field.
  const statusQuickSelect = (
    <Field label={t('status')}>
      <select
        value={form.status}
        onChange={(e) => quickUpdate({ status: e.target.value, statusUpdatedAt: today })}
      >
        {ANIMAL_STATUSES.map((st) => (
          <option key={st.value} value={st.value}>
            {t(st.labelKey)}
          </option>
        ))}
      </select>
    </Field>
  )

  // Parent can be any other animal on the farm (usually the mother).
  const possibleParents = (allAnimals || [])
    .filter((a) => a.id !== id)
    .sort((x, y) => String(x.name || x.tagNo).localeCompare(String(y.name || y.tagNo)))

  // ---------- the field groups, built once ----------
  //
  // The fields themselves are the same whether this is a new animal or an
  // existing one; only the arrangement differs. A new animal is one short form
  // and stays stacked. An existing animal is three swipeable slides (overview,
  // then the editable form split in two), and the same groups are dropped into
  // them - building them here keeps the two layouts from drifting apart field
  // by field.

  const identityGroup = (
    <FormGroup
      icon={<span className="emoji-glyph emoji-glyph-sm">🐄</span>}
      title={t('groupAnimal')}
    >
      <div className="field-row">
        <Field label={t('animalType')}>
          <Segmented
            value={form.type}
            options={ANIMAL_TYPES.map((ty) => ({ value: ty.value, label: t(ty.labelKey) }))}
            onChange={setType}
            label={t('animalType')}
          />
        </Field>
        <Field label={t('gender')}>
          <Segmented
            value={form.gender}
            options={ANIMAL_GENDERS.map((g) => ({ value: g.value, label: t(g.labelKey) }))}
            onChange={(v) => set('gender', v)}
            label={t('gender')}
          />
        </Field>
      </div>

      <div className="field-row">
        <Field label={t('tagNo')}>
          <input value={form.tagNo} onChange={(e) => set('tagNo', e.target.value)} inputMode="numeric" placeholder="12" />
        </Field>
        <Field label={t('animalName')}>
          <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('optional')} />
        </Field>
      </div>

      <Field label={t('dob')} hint={age ? t('ageYearsMonths', { y: age.years, m: age.months }) : undefined}>
        <input type="date" value={form.dob} onChange={(e) => set('dob', e.target.value)} max={today} />
      </Field>
    </FormGroup>
  )

  const breedAndParentFields = (
    <>
      <Field label={t('breed')} hint={t('breedHint')}>
        <input
          value={form.breed}
          onChange={(e) => set('breed', e.target.value)}
          list="breed-suggestions"
          placeholder={breeds[0] ?? ''}
        />
        <datalist id="breed-suggestions">
          {breeds.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
      </Field>

      <Field label={t('parent')} hint={t('parentHint')}>
        <select value={form.parentId} onChange={(e) => set('parentId', e.target.value)}>
          <option value="">{t('noParent')}</option>
          {(possibleParents || []).map((a) => (
            <option key={a.id} value={a.id}>
              {a.name ? `${a.name} (#${a.tagNo})` : `#${a.tagNo || '—'}`}
            </option>
          ))}
        </select>
      </Field>
    </>
  )

  // Status itself is chosen with the one-tap chips, so only the note lives in
  // the form. Two controls for the same field on the same slide - a chip row
  // that saves instantly and a select that waits for Save - read as a bug.
  // A new animal has no chips yet, so it gets the select instead.
  const statusSelectField = (
    <Field label={t('status')}>
      <select value={form.status} onChange={(e) => set('status', e.target.value)}>
        {ANIMAL_STATUSES.map((st) => (
          <option key={st.value} value={st.value}>
            {t(st.labelKey)}
          </option>
        ))}
      </select>
    </Field>
  )

  const statusNoteField = (
    <Field label={t('statusNote')} hint={t('optional')}>
      <input value={form.statusNote} onChange={(e) => set('statusNote', e.target.value)} />
    </Field>
  )

  const purchaseFields = (
    <>
      <Field label={t('acquiredHow')}>
        <Segmented
          value={form.source}
          options={[
            { value: 'bought', label: t('acquiredBought') },
            { value: 'born', label: t('acquiredBorn') },
          ]}
          onChange={(v) => set('source', v)}
          label={t('acquiredHow')}
        />
      </Field>
      {form.source === 'bought' && (
        <div className="field-row">
          <Field label={t('purchasePrice')} hint={t('optional')}>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              value={form.purchasePrice}
              onChange={(e) => set('purchasePrice', e.target.value)}
              onBlur={(e) => {
                if (!isEdit) return
                const v = e.target.value === '' ? '' : Number(e.target.value)
                repo.update('animals', id, { purchasePrice: v })
              }}
              placeholder="0"
            />
          </Field>
          <Field label={t('purchaseDate')} hint={t('optional')}>
            <input
              type="date"
              value={form.purchaseDate}
              onChange={(e) => set('purchaseDate', e.target.value)}
              onBlur={(e) => {
                if (!isEdit) return
                repo.update('animals', id, { purchaseDate: e.target.value || '' })
              }}
              max={today}
            />
          </Field>
        </div>
      )}
    </>
  )

  // Milking state is the one thing checked daily, so it stays open.
  const milkGroup = (
    <FormGroup icon={<MilkIcon size={16} />} title={t('groupMilk')}>
      <div className="field-row">
        <Field label={t('lactating')}>
          <YesNo
            value={form.lactating}
            onChange={(v) => {
              set('lactating', v)
              // Save straight away when editing, so the badges on the list,
              // dashboard and milk pickers change together.
              if (isEdit) repo.update('animals', id, { lactating: v })
            }}
            label={t('lactating')}
          />
        </Field>

        <Field label={t('pregnant')}>
          <YesNo
            value={form.pregnant}
            onChange={(v) => {
              set('pregnant', v)
              if (isEdit) repo.update('animals', id, { pregnant: v })
            }}
            label={t('pregnant')}
          />
        </Field>
      </div>
    </FormGroup>
  )

  // One block for both states. Expected calving only exists once the animal is
  // marked pregnant; keying it means flipping "pregnant" to yes re-opens the
  // block on the field that just appeared, instead of leaving it shut.
  const predictedCalvingReadout = (
    <div className="calving-prediction" aria-live="polite">
      <span className="calving-prediction-label">{t('predictedCalving')}</span>
      <strong className="calving-prediction-value">
        {effectiveCalvingDate ? formatDate(effectiveCalvingDate, lang) : t('optional')}
      </strong>
    </div>
  )

  const calvingGroup = (
    <MoreDetails
      key={form.pregnant ? 'pregnant' : 'open'}
      title={t('calvingDetails')}
      defaultOpen={form.pregnant}
      hint={form.pregnant ? undefined : t('optional')}
    >
      {form.pregnant && (
        <>
          <Field
            label={t('pregnantSince')}
            hint={
              dryOffDate
                ? `${t('dueForDryOff')}: ${formatDate(dryOffDate, lang)}`
                : t('optional')
            }
          >
            <input
              type="date"
              value={form.pregnantSince}
              onChange={(e) => setPregnantSince(e.target.value)}
              max={today}
            />
          </Field>
          {predictedCalvingReadout}
        </>
      )}
      <div className="field-row">
        <Field label={t('lastCalving')} hint={t('optional')}>
          <input type="date" value={form.lastCalvingDate} onChange={(e) => set('lastCalvingDate', e.target.value)} max={today} />
        </Field>
        <Field label={t('lactationNo')} hint={t('optional')}>
          <input
            type="number"
            inputMode="numeric"
            min="1"
            value={form.lactationNo}
            onChange={(e) => set('lactationNo', e.target.value)}
          />
        </Field>
      </div>
    </MoreDetails>
  )

  const saveButton = (
    <button type="button" className="btn primary" disabled={busy || !canSave} onClick={save}>
      {busy ? t('saving') : t('save')}
    </button>
  )

  // A new animal is one short form - no slides to swipe through.
  if (!isEdit) {
    return (
      <div className="screen">
        <div className="section-title">
          <h2>
            <BackButton fallback="/animals" />
            {t('addAnimal')}
          </h2>
        </div>
        {identityGroup}

        {/* Breed and parent are useful but not needed every time. */}
        <MoreDetails title={t('breedAndParent')} hint={t('optional')}>
          {breedAndParentFields}
          {statusSelectField}
          {statusNoteField}
        </MoreDetails>

        <MoreDetails title={t('purchaseInfo')} hint={t('countsInProfit')}>
          {purchaseFields}
        </MoreDetails>

        {milkGroup}
        {calvingGroup}

        <div className="animal-save">{saveButton}</div>
        {cropSrc && <PhotoCrop src={cropSrc} onCancel={onCropCancel} onDone={onCropDone} />}
      </div>
    )
  }

  // ---------- slide 1: the record at a glance ----------
  //
  // Read-only on purpose, and every fact appears exactly once:
  //   - the screen title above the carousel carries the name;
  //   - the hero strip carries identity (type, breed, tag, age);
  //   - the four tiles carry today's state (status, milk, breeding, calving);
  //   - the two stats carry milk given and cost kept;
  //   - the details card carries the remaining dates, parent and purchase.
  // Nothing is printed in two places, and the whole page is sized to fit the
  // carousel without a vertical scroll on a phone.

  const parentAnimal = form.parentId
    ? (allAnimals || []).find((x) => x.id === form.parentId)
    : null
  const parentLabel = parentAnimal
    ? parentAnimal.name
      ? `${parentAnimal.name} (#${parentAnimal.tagNo || '—'})`
      : `#${parentAnimal.tagNo || '—'}`
    : ''
  const daysToCalving = state.daysToCalving
  const calvingDueText =
    state.pregnant && effectiveCalvingDate
      ? formatDate(effectiveCalvingDate, lang)
      : '—'

  // Only facts that are actually filled in get a row, so a simpler record
  // leaves a shorter card instead of a wall of dashes.
  const detailFacts = [
    {
      label: t('dob'),
      value: form.dob ? formatDate(form.dob, lang) : '—',
    },
    {
      label: t('gender'),
      value: t(genderLabelKey(form)),
    },
    ...(parentLabel ? [{ label: t('parent'), value: parentLabel }] : []),
    {
      label: t('acquiredHow'),
      value: form.source === 'born' ? t('acquiredBorn') : t('acquiredBought'),
    },
    ...(form.source === 'bought' && form.purchasePrice !== ''
      ? [
          {
            label: t('purchasePrice'),
            value: `₹${formatMoney(form.purchasePrice)}`,
          },
        ]
      : []),
    ...(form.source === 'bought' && form.purchaseDate
      ? [
          {
            label: t('purchaseDate'),
            value: formatDate(form.purchaseDate, lang),
          },
        ]
      : []),
    ...(state.pregnant && form.pregnantSince
      ? [
          {
            label: t('pregnantSince'),
            value: formatDate(form.pregnantSince, lang),
          },
        ]
      : []),
    ...(state.pregnant && dryOffDate
      ? [
          {
            label: t('dueForDryOff'),
            value: formatDate(dryOffDate, lang),
          },
        ]
      : []),
    ...(form.lastCalvingDate
      ? [
          {
            label: t('lastCalving'),
            value: formatDate(form.lastCalvingDate, lang),
          },
        ]
      : []),
    ...(form.lactationNo !== '' && form.lactationNo != null
      ? [{ label: t('lactationNo'), value: String(form.lactationNo) }]
      : []),
    ...(form.aiDate
      ? [{ label: t('aiDate'), value: formatDate(form.aiDate, lang) }]
      : []),
    ...(form.aiBull
      ? [{ label: t('aiBull'), value: form.aiBull }]
      : []),
    ...(Number(form.aiCount) > 1
      ? [{ label: t('aiCount'), value: String(form.aiCount) }]
      : []),
    ...(form.lastHeatDate
      ? [
          { label: t('lastHeat'), value: formatDate(form.lastHeatDate, lang) },
          ...(nextHeat
            ? [{ label: t('nextHeat'), value: formatDate(nextHeat, lang) }]
            : []),
        ]
      : []),
    ...(form.lastDewormDate
      ? [
          { label: t('dewormedOn'), value: formatDate(form.lastDewormDate, lang) },
          ...(nextDeworming
            ? [{ label: t('nextDeworm'), value: formatDate(nextDeworming, lang) }]
            : []),
        ]
      : []),
  ]

  const overviewSlide = (
    <>
      {/* Identity, and only identity: the name is the page title above the
          carousel, and the tiles below hold the state - so nothing here is
          stated twice. */}
      <div className="animal-hero">
        <span className="animal-hero-emoji">
          {form.photo ? (
            <>
              <img className="animal-hero-photo" src={form.photo} alt="" />
              <button
                type="button"
                className="animal-photo-remove"
                aria-label={t('removePhoto')}
                title={t('removePhoto')}
                onClick={removePhoto}
              >
                ✕
              </button>
            </>
          ) : (
            <span aria-hidden="true">{typeEmoji(form)}</span>
          )}
        </span>
        <div className="animal-hero-main">
          <div className="animal-hero-title">
            {[t(form.type === 'buffalo' ? 'buffalo' : 'cow'), form.breed]
              .filter(Boolean)
              .join(' · ')}
          </div>
          <div className="animal-hero-sub">
            {[
              form.tagNo ? `#${form.tagNo}` : '',
              age ? t('ageYearsMonths', { y: age.years, m: age.months }) : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        </div>
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={onPickPhoto}
        />
        <button
          type="button"
          className="animal-photo-btn"
          disabled={photoBusy}
          onClick={() => photoInputRef.current?.click()}
        >
          {form.photo ? t('changePhoto') : t('addPhoto')}
        </button>
      </div>

      {form.statusNote && (
        <div className="animal-note">
          <HealthIcon size={15} />
          <span>{form.statusNote}</span>
        </div>
      )}

      {/* Today's state: the four things checked every day, one tile each. */}
      <div className="animal-status-strip">
        <div className={`status-tile is-${form.status || 'healthy'}`}>
          <span className="status-tile-label">{t('status')}</span>
          <strong className="status-tile-value">{t(statusLabelKey(form.status))}</strong>
        </div>

        <div className={`status-tile ${state.lactating ? 'is-milk' : 'is-dry'}`}>
          <span className="status-tile-label">{t('milkState')}</span>
          <strong className="status-tile-value">
            {state.lactating ? t('lactating') : t('notLactating')}
          </strong>
        </div>

        <div className={`status-tile ${state.pregnant ? 'is-pregnant' : 'is-open'}`}>
          <span className="status-tile-label">{t('breedingState')}</span>
          <strong className="status-tile-value">
            {state.pregnant ? t('pregnant') : t('notPregnant')}
          </strong>
        </div>

        <div className={`status-tile ${state.pregnant ? 'is-pregnant' : 'is-open'}`}>
          <span className="status-tile-label">{t('predictedCalving')}</span>
          <strong className="status-tile-value">{calvingDueText}</strong>
          {state.pregnant && daysToCalving != null && daysToCalving >= 0 && (
            <span className="status-tile-sub">
              {daysToCalving} {t('daysToCalving')}
            </span>
          )}
        </div>
      </div>

      {state.flags.length > 0 && (
        <div className="overview-flags">
          <StateFlagBadges flags={state.flags} />
        </div>
      )}

      <div className="stat-grid">
        <div className="stat green">
          <div className="stat-label">
            <MilkIcon size={15} /> {t('lifetimeMilk')}
          </div>
          <div className="stat-value">
            {totalMilk.toFixed(1)} <small>{t('litresShort')}</small>
          </div>
        </div>
        <div className="stat amber">
          <div className="stat-label">
            <ExpenseIcon size={15} /> {t('costOfKeeping')}
          </div>
          <div className="stat-value">₹{formatMoney(ownExpense)}</div>
        </div>
      </div>

      <section className="card overview-card">
        <h3 className="overview-card-title">{t('moreInfo')}</h3>
        <FactList facts={detailFacts} />
      </section>

      <p className="overview-swipe-hint">
        {t('swipeToEdit')} <ChevronRightIcon size={14} />
      </p>
    </>
  )

  // ---------- slide 2: identity, milk and breeding ----------

  const editSlide = (
    <>
      <FormGroup icon={<span className="emoji-glyph emoji-glyph-sm">🐄</span>} title={t('groupAnimal')}>
        <div className="field-row">
          <Field label={t('animalName')}>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('optional')} />
          </Field>
          <Field label={t('tagNo')}>
            <input value={form.tagNo} onChange={(e) => set('tagNo', e.target.value)} inputMode="numeric" placeholder="12" />
          </Field>
        </div>

        <div className="field-row">
          <Field label={t('breed')}>
            <BreedField
              value={form.breed}
              options={breedOptions}
              placeholder={breeds[0] ?? ''}
              open={breedOpen}
              onOpen={setBreedOpen}
              onChange={(v) => set('breed', v)}
              onPick={(b) => {
                set('breed', b)
                setBreedOpen(false)
              }}
            />
          </Field>
          <Field label={t('animalType')}>
            <Segmented
              value={form.type}
              options={ANIMAL_TYPES.map((ty) => ({ value: ty.value, label: t(ty.labelKey) }))}
              onChange={setType}
              label={t('animalType')}
            />
          </Field>
        </div>

        <div className="field-row">
          <Field label={t('gender')}>
            <Segmented
              value={form.gender}
              options={ANIMAL_GENDERS.map((g) => ({ value: g.value, label: t(g.labelKey) }))}
              onChange={(v) => {
                set('gender', v)
                if (isEdit) repo.update('animals', id, { gender: v })
              }}
              label={t('gender')}
            />
          </Field>
          {statusQuickSelect}
        </div>

        <div className="field-row">
          <Field label={t('lactating')}>
            <YesNo
              value={form.lactating}
              onChange={(v) => {
                set('lactating', v)
                if (isEdit) repo.update('animals', id, { lactating: v })
              }}
              label={t('lactating')}
            />
          </Field>
          <Field label={t('pregnant')}>
            <YesNo
              value={form.pregnant}
              onChange={(v) => {
                set('pregnant', v)
                if (isEdit) repo.update('animals', id, { pregnant: v })
              }}
              label={t('pregnant')}
            />
          </Field>
        </div>
      </FormGroup>

      <FormGroup icon={<MilkIcon size={16} />} title={t('groupMilk')}>
        <div className="field-row">
          <Field label={t('lastCalving')}>
            <input type="date" value={form.lastCalvingDate} onChange={(e) => set('lastCalvingDate', e.target.value)} max={today} />
          </Field>
          <Field label={t('lactationNo')}>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              value={form.lactationNo}
              onChange={(e) => set('lactationNo', e.target.value)}
            />
          </Field>
        </div>

        {/* Last heat and deworming: the next dates are derived from these
            (about 21 days and 90 days later) and shown on the overview. */}
        <div className="field-row">
          <Field
            label={t('lastHeat')}
            hint={nextHeat ? `${t('nextHeat')}: ${formatDate(nextHeat, lang)}` : undefined}
          >
            <input type="date" value={form.lastHeatDate} onChange={(e) => set('lastHeatDate', e.target.value)} max={today} />
          </Field>
          <Field
            label={t('dewormedOn')}
            hint={nextDeworming ? `${t('nextDeworm')}: ${formatDate(nextDeworming, lang)}` : undefined}
          >
            <input type="date" value={form.lastDewormDate} onChange={(e) => set('lastDewormDate', e.target.value)} max={today} />
          </Field>
        </div>
      </FormGroup>
    </>
  )

  // ---------- slide 3: dates, parent, purchase and delete ----------

  const moreSlide = (
    <>
      <FormGroup title={t('moreInfo')}>
        <div className="field-row">
          <Field label={t('dob')}>
            <input type="date" value={form.dob} onChange={(e) => set('dob', e.target.value)} max={today} />
          </Field>
          <Field
            label={t('pregnantSince')}
            hint={dryOffDate ? `${t('dueForDryOff')}: ${formatDate(dryOffDate, lang)}` : undefined}
          >
            <input
              type="date"
              value={form.pregnantSince}
              onChange={(e) => setPregnantSince(e.target.value)}
              max={today}
            />
          </Field>
        </div>

        {form.pregnant && predictedCalvingReadout}

        <Field label={t('parent')}>
          <select value={form.parentId} onChange={(e) => set('parentId', e.target.value)}>
            <option value="">{t('noParent')}</option>
            {(possibleParents || []).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name ? `${a.name} (#${a.tagNo})` : `#${a.tagNo || '—'}`}
              </option>
            ))}
          </select>
        </Field>
        {statusNoteField}

        {/* AI / breeding record: who was used, when, and how many attempts.
            A repeat (2+) is the signal worth noticing. */}
        <div className="field-row">
          <Field label={t('aiDate')}>
            <input type="date" value={form.aiDate} onChange={(e) => set('aiDate', e.target.value)} max={today} />
          </Field>
          <Field label={t('aiCount')}>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              value={form.aiCount}
              onChange={(e) => set('aiCount', e.target.value)}
            />
          </Field>
        </div>
        <Field label={t('aiBull')}>
          <input
            value={form.aiBull}
            onChange={(e) => set('aiBull', e.target.value)}
            placeholder={t('aiBullPlaceholder')}
          />
        </Field>
      </FormGroup>

      <MoreDetails title={t('purchaseInfo')} hint={t('countsInProfit')}>
        {purchaseFields}
      </MoreDetails>

      {/* The destructive action closes the record rather than sitting next to
          Save: it is the last thing on the last slide, so neither a mis-tap nor
          a habit reaches it, and it costs the slides above no height. */}
      <div className="danger-zone">
        <button type="button" className="btn danger" style={{ width: '100%' }} onClick={remove}>
          {t('deleteAnimal')}
        </button>
        <p className="danger-note">{t('deleteAnimalNote')}</p>
      </div>
    </>
  )

  // Three slides in two carousels' worth of work: the record at a glance, then
  // the editable form split in two - identity/milk on one page, the optional
  // dates, parent, purchase and delete on the next. Each page now fits a phone
  // screen without scrolling vertically inside the carousel.

  return (
    <div className="screen is-fitted">
      {/* The title lives here once. For a new animal the form heading is the
          title instead, so this row only appears when editing. */}
      <div className="section-title">
        <h2>
          <BackButton fallback="/animals" />
          {form.name || `#${form.tagNo}`}
        </h2>
      </div>

      {/* Stated once, above every slide: a rejected write belongs to the record,
          not to whichever slide happened to trigger it. */}
      {saveError && <div className="form-error">{saveError}</div>}

      {/*
        Three slides: the record as it stands (a read-out, not a form, so the
        animal can be checked at a glance), then the editable form divided in
        two - identity and milk state on the first page, the optional dates,
        parent, purchase and delete on the second. Splitting the form keeps each
        page inside one phone screen without a vertical scroll inside the
        carousel.

        All slides stay mounted (see Carousel), so nothing typed on one slide
        is lost by swiping to another, and Save applies to all of them.

        `fit` is what keeps Save on screen. The carousel takes the height the
        page has left over and each slide scrolls only if it still overflows,
        so a long form never pushes the Save button past the bottom of the
        phone.
      */}
      <Carousel
        fit
        label={t('editAnimal')}
        onIndexChange={setSlide}
        slides={[
          { key: 'overview', label: t('animalOverview'), node: overviewSlide },
          { key: 'edit', label: t('editDetails'), node: editSlide },
          { key: 'more', label: t('moreInfo'), node: moreSlide },
        ]}
      />

      {/* Save belongs to the editable slides. Slide one is read-only, so a Save
          button there would look like it had nothing to do. */}
      {slide > 0 && <div className="screen-actions">{saveButton}</div>}
      {cropSrc && <PhotoCrop src={cropSrc} onCancel={onCropCancel} onDone={onCropDone} />}
    </div>
  )
}
