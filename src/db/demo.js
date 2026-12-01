// Demo backend: keeps everything in localStorage so the app is fully usable
// before Firebase exists. Same interface as the Firestore backend, so no screen
// or hook knows which one it is talking to.

const PREFIX = 'vdf:'

const listeners = new Map() // collection -> Set<fn>

function read(col) {
  try {
    const raw = localStorage.getItem(PREFIX + col)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function write(col, rows) {
  try {
    localStorage.setItem(PREFIX + col, JSON.stringify(rows))
  } catch {
    // Storage full or blocked - nothing useful to do beyond not crashing.
  }
  const set = listeners.get(col)
  if (set) for (const fn of set) fn(rows)
}

function newId() {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

function matches(row, where) {
  if (!where) return true
  return where.every(([field, op, value]) => {
    const v = row[field]
    switch (op) {
      case '==':
        return v === value
      case '!=':
        return v !== value
      case '>=':
        return v >= value
      case '<=':
        return v <= value
      case '>':
        return v > value
      case '<':
        return v < value
      case 'in':
        return Array.isArray(value) && value.includes(v)
      default:
        return true
    }
  })
}

export const demoRepo = {
  mode: 'demo',

  /**
   * Live list. Returns a subscriber function `(onRows) => unsubscribe`, matching
   * the Firestore backend's signature exactly. Emits immediately.
   */
  list(col, { where, limitN } = {}) {
    return (onRows) => {
      const emit = () => {
        let rows = read(col).filter((r) => matches(r, where))
        // Match the Firestore backend: newest date first.
        rows = rows.sort((a, b) =>
          String(b.date ?? b.createdAt ?? '').localeCompare(
            String(a.date ?? a.createdAt ?? ''),
          ),
        )
        if (limitN) rows = rows.slice(0, limitN)
        onRows(rows)
      }

      if (!listeners.has(col)) listeners.set(col, new Set())
      listeners.get(col).add(emit)

      // Emit on next tick so the caller can finish setting up first.
      queueMicrotask(emit)

      return () => {
        const set = listeners.get(col)
        if (set) set.delete(emit)
      }
    }
  },

  async add(col, data) {
    const rows = read(col)
    const doc = { ...data, id: newId(), createdAt: Date.now() }
    rows.push(doc)
    write(col, rows)
    return doc
  },

  async update(col, id, patch) {
    const rows = read(col).map((r) =>
      r.id === id ? { ...r, ...patch, updatedAt: Date.now() } : r,
    )
    write(col, rows)
  },

  async remove(col, id) {
    write(
      col,
      read(col).filter((r) => r.id !== id),
    )
  },

  /** Same interface as the Firestore backend: total of a numeric field. */
  async sumField(col, field) {
    return read(col).reduce((a, r) => a + (Number(r[field]) || 0), 0)
  },

  async sumFieldWhere(col, field, where) {
    return read(col)
      .filter((r) => matches(r, where))
      .reduce((a, r) => a + (Number(r[field]) || 0), 0)
  },

  unsubscribeAll() {
    listeners.clear()
    return demoRepo
  },
}
