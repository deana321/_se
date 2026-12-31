import { defaults, type Session, type Settings } from './rhythm'

let database: Promise<IDBDatabase> | undefined
function open() {
  return database ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('beatbloom', 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('sessions', { autoIncrement: true })
      req.result.createObjectStore('settings')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run<T>(store: string, mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(store, mode)
    const request = action(tx.objectStore(store))
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = () => reject(tx.error)
  })
}
export async function load() {
  const [sessions, settings] = await Promise.all([
    run<Session[]>('sessions', 'readonly', s => s.getAll()),
    run<Settings>('settings', 'readonly', s => s.get('current')),
  ])
  return { list: sessions.reverse(), settings: { ...defaults, ...settings } }
}
export const saveSettings = (value: Settings) => run('settings', 'readwrite', s => s.put(value, 'current'))
export const addSession = (value: Session) => run('sessions', 'readwrite', s => s.add(value))
