/**
 * Cache locale delle ROM della Retro Station (IndexedDB del browser).
 *
 * Dopo il primo avvio una ROM viene salvata sul dispositivo, così i giochi già
 * usati si riaprono con un tocco, senza ri-selezionare il file e senza usare
 * banda. Nessun contenuto protetto viene distribuito: la cache resta
 * esclusivamente nel browser dell'utente, che può rimuoverla quando vuole.
 */

const DB_NAME = 'retro-station'
const STORE = 'roms'

/** Oltre questa soglia la ROM non viene copiata in cache (es. ISO molto grandi). */
const MAX_CACHE_BYTES = 256 * 1024 * 1024

export interface CachedRom {
  id: string
  systemId: string
  name: string
  size: number
  /** Ultimo avvio: usato per ordinare i titoli più recenti in cima. */
  updatedAt: number
  blob: Blob
}

export function romId(systemId: string, file: { name: string; size: number }): string {
  return `${systemId}::${file.name}::${file.size}`
}

export function isCacheable(file: { size: number }): boolean {
  return file.size <= MAX_CACHE_BYTES
}

/** Apre (o crea) il database della cache. */
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB non disponibile'))
      return
    }
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode)
        const req = action(tx.objectStore(STORE))
        tx.oncomplete = () => {
          db.close()
          resolve(req.result as T)
        }
        tx.onerror = () => {
          db.close()
          reject(tx.error)
        }
      }),
  )
}

/** Tutte le ROM in cache, dalla più recente. */
export async function listRoms(): Promise<CachedRom[]> {
  try {
    const all = await run<CachedRom[]>('readonly', (store) => store.getAll())
    return (all ?? []).sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}

export async function getRom(id: string): Promise<CachedRom | undefined> {
  try {
    return await run<CachedRom | undefined>('readonly', (store) => store.get(id))
  } catch {
    return undefined
  }
}

export async function putRom(record: CachedRom): Promise<void> {
  await run('readwrite', (store) => store.put(record))
}

/** Salva una ROM appena avviata; restituisce il record o `null` se non memorizzabile. */
export async function saveRom(systemId: string, file: File): Promise<CachedRom | null> {
  if (!isCacheable(file)) return null
  const record: CachedRom = {
    id: romId(systemId, file),
    systemId,
    name: file.name,
    size: file.size,
    updatedAt: Date.now(),
    blob: file,
  }
  await putRom(record)
  return record
}

export async function deleteRom(id: string): Promise<void> {
  await run('readwrite', (store) => store.delete(id))
}
