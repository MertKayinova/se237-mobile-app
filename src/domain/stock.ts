import { InsufficientStock, InvalidValue, Quantity } from './values'

export const movements = ['Restock', 'Use', 'Waste'] as const
export type Movement = typeof movements[number]
export interface StockEntry {
  readonly kind: Movement
  readonly amount: number
  readonly balance: number
  readonly at: string
  readonly note: string
}

export class Ingredient {
  readonly history: readonly StockEntry[]

  constructor(
    readonly id: string,
    readonly name: string,
    readonly stock: Quantity,
    readonly threshold: number,
    history: readonly StockEntry[] = [],
  ) {
    if (!Number.isSafeInteger(threshold) || threshold < 0) throw new InvalidValue('Invalid stock threshold.')
    this.history = Object.freeze(history.map(entry => Object.freeze({ ...entry })))
  }

  get low() { return this.stock.amount <= this.threshold }

  record(kind: Movement, amount: number, at: string, note = ''): Ingredient {
    if (!movements.includes(kind)) throw new InvalidValue('Choose a stock movement.')
    if (!Number.isSafeInteger(amount) || amount <= 0) throw new InvalidValue('Enter a positive whole amount.')
    if (note.trim().length > 120) throw new InvalidValue('The note can contain up to 120 characters.')
    const balance = this.stock.amount + (kind === 'Restock' ? amount : -amount)
    if (balance < 0) {
      throw new InsufficientStock('Only ' + this.stock.amount + ' ' + this.stock.unit + ' available. Reduce the amount.')
    }
    const updated = new Quantity(balance, this.stock.unit)
    const entry = { kind, amount, balance, at, note: note.trim() }
    return new Ingredient(this.id, this.name, updated, this.threshold, [...this.history, entry])
  }
}
