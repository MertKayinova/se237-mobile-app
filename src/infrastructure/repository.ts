import type { Repository } from '../application/ports'

type Identified = { readonly id: string }

export class MemoryRepository<T extends Identified> implements Repository<T, string> {
  private readonly rows = new Map<string, T>()
  findById(id: string) { return this.rows.get(id) }
  findAll() { return Array.from(this.rows.values()) }
  save(value: T) { this.rows.set(value.id, value) }
  delete(id: string) { this.rows.delete(id) }
}

export interface Codec<T, Data> {
  encode(value: T): Data
  decode(data: Data): T
}

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

export class BrowserRepository<T extends Identified, Data> implements Repository<T, string> {
  constructor(
    private readonly storage: KeyValueStore,
    private readonly key: string,
    private readonly codec: Codec<T, Data>,
  ) {}

  private read(): Record<string, Data> {
    const raw = this.storage.getItem(this.key)
    if (raw === null) return {}
    const rows = JSON.parse(raw)
    if (!rows || Array.isArray(rows) || typeof rows !== 'object') throw new Error('Invalid saved data.')
    return rows
  }

  findById(id: string) {
    const rows = this.read()
    return Object.hasOwn(rows, id) ? this.codec.decode(rows[id]!) : undefined
  }

  findAll() { return Object.values(this.read()).map(row => this.codec.decode(row)) }

  save(value: T) {
    this.storage.setItem(this.key, JSON.stringify({ ...this.read(), [value.id]: this.codec.encode(value) }))
  }

  delete(id: string) {
    const rows = this.read()
    delete rows[id]
    this.storage.setItem(this.key, JSON.stringify(rows))
  }
}
