import { useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { ANIMAL_STATUSES, ANIMAL_TYPES, BREED_SUGGESTIONS } from '../constants'
import { repo, todayISO, formatDate, formatMoney } from '../db'
import { ageFromDob, animalState, minusDays } from '../lib/animalState'
import {
  Carousel,
  Field,
  FormGroup,
  MoreDetails,
  Segmented,
  Spinner,
  YesNo,
} from '../components/UI'
import { ExpenseIcon, MilkIcon } from '../components/icons'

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
  expectedCalvingDate: '',
  lactationNo: '',
})

/** Route wrapper: loads the animal, then hands off to the editor. */
export default function AnimalForm() {
  const { t } = useApp()
  const { id } = useParams()
  const { rows: animals, loading } = useCollection('animals')

  if (!id) return <AnimalEditor animal={null} allAnimals={animals} />

  if (loading && !animals.length) return <Spinner />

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
          expectedCalvingDate: animal.expectedCalvingDate ?? '',
          lactationNo: animal.lactationNo ?? '',
        }
      : {}),
  }))
  const [busy, setBusy] = useState(false)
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
      breed: form.breed.trim(),
      lactating: Boolean(form.lactating),
      pregnant: Boolean(form.pregnant),
      lactationNo: form.lactationNo === '' ? '' : Number(form.lactationNo),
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

  const remove = async () => {
    const label = form.name || `#${form.tagNo}`
    if (!window.confirm(t('confirmDeleteAnimal', { name: label }))) return
    await repo.remove('animals', id)
    nav('/animals')
  }

  const totalMilk = milkRows.reduce((a, r) => a + (Number(r.litres) || 0), 0)
  const ownExpense = expenseRows.reduce((a, r) => a + (Number(r.amount) || 0), 0)
  const state = animalState(form, today)
  const age = ageFromDob(form.dob, today)
  const dryOffDate = form.expectedCalvingDate
    ? minusDays(form.expectedCalvingDate, 60)
    : ''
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
  // and stays stacked. An existing animal is three swipeable slides, and the
  // same groups are dropped into them - building them here keeps the two
  // layouts from drifting apart field by field.

  const identityGroup = (
    <FormGroup
      icon={<span className="emoji-glyph emoji-glyph-sm">🐄</span>}
      title={t('groupAnimal')}
    >
      <Field label={t('animalType')}>
        <Segmented
          value={form.type}
          options={ANIMAL_TYPES.map((ty) => ({ value: ty.value, label: t(ty.labelKey) }))}
          onChange={(v) => setForm((f) => ({ ...f, type: v }))}
          label={t('animalType')}
        />
      </Field>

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
  const calvingGroup = (
    <MoreDetails
      key={form.pregnant ? 'pregnant' : 'open'}
      title={t('calvingDetails')}
      defaultOpen={form.pregnant}
      hint={form.pregnant ? undefined : t('optional')}
    >
      {form.pregnant && (
        <Field
          label={t('expectedCalving')}
          hint={dryOffDate ? `${t('dueForDryOff')}: ${formatDate(dryOffDate, lang)}` : t('optional')}
        >
          <input
            type="date"
            value={form.expectedCalvingDate}
            onChange={(e) => set('expectedCalvingDate', e.target.value)}
          />
        </Field>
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

        <div style={{ marginTop: 14 }}>{saveButton}</div>
      </div>
    )
  }

  return (
    <div className="screen is-fitted">
      {/* The title lives here once. For a new animal the form heading is the
          title instead, so this row only appears when editing. */}
      <div className="section-title">
        <h2>{form.name || `#${form.tagNo}`}</h2>
      </div>

      {/* Stated once, above every slide: a rejected write belongs to the record,
          not to whichever slide happened to trigger it. */}
      {saveError && <div className="form-error">{saveError}</div>}

      {/*
        The whole record, split into slides rather than stacked into one long
        scroll: identity and status first, then milk and breeding, then the
        optional details. Swiping is the gesture the phone already uses, and the
        fields stay the same editable controls - each slide is a page of the
        same form, not a read-only card with an edit mode behind it.

        Both slides stay mounted (see Carousel), so nothing typed on one slide
        is lost by swiping to another, and Save below applies to all of them.

        `fit` is what keeps Save on screen. The carousel takes the height the
        page has left over and each slide scrolls inside it, so a long form
        never pushes the Save button past the bottom of the phone.
      */}
      <Carousel
        fit
        label={t('editAnimal')}
        slides={[
          {
            key: 'basic',
            label: t('groupAnimal'),
            node: (
              <>
                {/* Name and tag first and thin: they are the two the farmer
                    reads at a glance, and everything below is one scroll
                    lower. */}
                <div className="animal-head-fields">
                  <div className="field-row">
                    <Field label={t('animalName')}>
                      <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('optional')} />
                    </Field>
                    <Field label={t('tagNo')}>
                      <input value={form.tagNo} onChange={(e) => set('tagNo', e.target.value)} inputMode="numeric" placeholder="12" />
                    </Field>
                  </div>
                </div>

                {/* The animal at a glance: health, milk state, pregnancy and
                    breed as tinted tiles. They are a read-out, not controls -
                    each one is changed in the fields below, so nothing here
                    competes with the editable form for a tap. */}
                <div className="animal-status-strip">
                  <div className={`status-tile is-${form.status || 'healthy'}`}>
                    <span className="status-tile-label">{t('status')}</span>
                    <strong className="status-tile-value">{t(statusLabelKey(form.status))}</strong>
                  </div>

                  <div className={`status-tile ${form.lactating ? 'is-milk' : 'is-dry'}`}>
                    <span className="status-tile-label">{t('milkState')}</span>
                    <strong className="status-tile-value">
                      {form.lactating ? t('lactating') : t('notLactating')}
                    </strong>
                  </div>

                  <div className={`status-tile ${form.pregnant ? 'is-pregnant' : 'is-open'}`}>
                    <span className="status-tile-label">{t('breedingState')}</span>
                    <strong className="status-tile-value">
                      {form.pregnant ? t('pregnant') : t('notPregnant')}
                    </strong>
                  </div>

                  <div className="status-tile is-breed">
                    <span className="status-tile-label">{t('breed')}</span>
                    <strong className="status-tile-value">{form.breed || '—'}</strong>
                  </div>
                </div>

                <FormGroup title={t('groupAnimal')}>
                  <div className="field-row">
                    <Field label={t('breed')}>
                      <select value={form.breed} onChange={(e) => set('breed', e.target.value)}>
                        <option value="">{t('optional')}</option>
                        {breedOptions.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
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

                  <div className="field-row">
                    <Field label={t('dob')} hint={age ? t('ageYearsMonths', { y: age.years, m: age.months }) : undefined}>
                      <input type="date" value={form.dob} onChange={(e) => set('dob', e.target.value)} max={today} />
                    </Field>
                    <Field
                      label={t('expectedCalving')}
                      hint={dryOffDate ? `${t('dueForDryOff')}: ${formatDate(dryOffDate, lang)}` : t('optional')}
                    >
                      <input
                        type="date"
                        value={form.expectedCalvingDate}
                        onChange={(e) => set('expectedCalvingDate', e.target.value)}
                      />
                    </Field>
                  </div>
                </FormGroup>
              </>
            ),
          },
          {
            key: 'milk',
            label: t('groupMilk'),
            node: (
              <>
                {state.pregnant && state.daysToCalving != null && state.daysToCalving >= 0 && (
                  <div className="card" style={{ background: 'var(--green-50)', borderColor: '#bbf7d0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="muted">{t('expectedCalving')}</span>
                      <strong className="num">{formatDate(form.expectedCalvingDate, lang)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                      <span className="muted" />
                      <strong className="num" style={{ color: 'var(--green-700)', fontSize: '0.85rem' }}>
                        {state.daysToCalving} {t('daysToCalving')}
                      </strong>
                    </div>
                  </div>
                )}

                <FormGroup icon={<MilkIcon size={16} />} title={t('groupMilk')}>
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
                </FormGroup>

                <div className="stat-grid" style={{ marginTop: 12 }}>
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
              </>
            ),
          },
          {
            key: 'more',
            label: t('moreInfo'),
            node: (
              <>
                <FormGroup title={t('moreInfo')}>
                  <Field label={t('animalType')}>
                    <Segmented
                      value={form.type}
                      options={ANIMAL_TYPES.map((ty) => ({ value: ty.value, label: t(ty.labelKey) }))}
                      onChange={(v) => setForm((f) => ({ ...f, type: v }))}
                      label={t('animalType')}
                    />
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
                  {statusNoteField}
                </FormGroup>

                <MoreDetails title={t('purchaseInfo')} hint={t('countsInProfit')}>
                  {purchaseFields}
                </MoreDetails>

                {/* The destructive action closes the record rather than
                    sitting next to Save: it is the last thing on the last
                    slide, so neither a mis-tap nor a habit reaches it, and it
                    costs the slides above no height. */}
                <div className="danger-zone" style={{ marginTop: 20 }}>
                  <button type="button" className="btn danger" style={{ width: '100%' }} onClick={remove}>
                    {t('deleteAnimal')}
                  </button>
                  <p className="muted" style={{ marginTop: 8, fontSize: '0.76rem', lineHeight: 1.5 }}>
                    {t('deleteAnimalNote')}
                  </p>
                </div>
              </>
            ),
          },
        ]}
      />

      <div className="screen-actions">{saveButton}</div>
    </div>
  )
}
