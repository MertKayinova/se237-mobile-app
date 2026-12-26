import type { Changes, Journal } from '../application/operations'
import type { Repository } from '../application/ports'
import { Order, OrderLine, PrepBatch, type Event, type Choice } from '../domain/orders'
import type { Ingredient } from '../domain/stock'
import { Money, Quantity, type Unit } from '../domain/values'
import { BrowserRepository, MemoryRepository, type Codec, type KeyValueStore } from './repository'
import { stockCodec } from './codecs'

type LineRow = { choice: Choice, label: string, price: number, recipe: Record<string, { amount: number, unit: Unit }> }
type TicketRow = { id: string, pricing: string, lines: LineRow[], history: readonly Event[] }
const ticketCodec: Codec<Order, TicketRow> = {
  encode: o => ({ id: o.id, pricing: o.pricing, history: o.history,
    lines: o.lines.map(l => ({ choice: l.choice, label: l.label, price: l.unitPrice.kurus, recipe: l.recipe })) }),
  decode: o => new Order(o.id, o.pricing, o.lines.map(l => new OrderLine(l.choice, l.label, new Money(l.price),
    Object.fromEntries(Object.entries(l.recipe).map(([id, q]) => [id, new Quantity(q.amount, q.unit)])))), o.history),
}
const batchCodec: Codec<PrepBatch, Pick<PrepBatch, 'id' | 'at' | 'tickets'>> = {
  encode: b => ({ id: b.id, at: b.at, tickets: b.tickets }),
  decode: b => new PrepBatch(b.id, b.at, b.tickets),
}

// Stage all repository writes in an isolated snapshot. One setItem publishes them together.
class Snapshot implements KeyValueStore {
  private readonly key = 'bahce.journal.v1'
  private draft?: Record<string, string>
  constructor(private readonly storage: KeyValueStore) {}
  private read(): Record<string, string> {
    const data = this.storage.getItem(this.key)
    if (data === null) return { stock: this.storage.getItem('bahce.stock.v1') ?? '{}' }
    const rows = JSON.parse(data)
    if (!rows || typeof rows.stock !== 'string') throw new Error('Invalid journal.')
    return rows
  }
  getItem(key: string) { return (this.draft ?? this.read())[key] ?? null }
  setItem(key: string, value: string) {
    if (this.draft) this.draft[key] = value
    else this.storage.setItem(this.key, JSON.stringify({ ...this.read(), [key]: value }))
  }
  transact(work: () => void) {
    this.draft = this.read()
    try {
      work()
      this.storage.setItem(this.key, JSON.stringify(this.draft))
    } finally { this.draft = undefined }
  }
}

export class BrowserJournal implements Journal {
  private readonly snapshot: Snapshot
  readonly stock: Repository<Ingredient, string>
  readonly orders: Repository<Order, string>
  readonly batches: Repository<PrepBatch, string>
  constructor(storage: KeyValueStore) {
    this.snapshot = new Snapshot(storage)
    this.stock = new BrowserRepository(this.snapshot, 'stock', stockCodec)
    this.orders = new BrowserRepository(this.snapshot, 'orders', ticketCodec)
    this.batches = new BrowserRepository(this.snapshot, 'batches', batchCodec)
  }
  commit(changes: Changes) {
    this.snapshot.transact(() => {
      changes.stock?.forEach(row => this.stock.save(row))
      changes.orders.forEach(order => this.orders.save(order))
      if (changes.batch) this.batches.save(changes.batch)
    })
  }
}

export class MemoryJournal implements Journal {
  readonly stock = new MemoryRepository<Ingredient>()
  readonly orders = new MemoryRepository<Order>()
  readonly batches = new MemoryRepository<PrepBatch>()
  commit(changes: Changes) {
    changes.stock?.forEach(row => this.stock.save(row))
    changes.orders.forEach(order => this.orders.save(order))
    if (changes.batch) this.batches.save(changes.batch)
  }
}
