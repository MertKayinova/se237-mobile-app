import type { Recipe, Size } from './menu'
import { DomainError, InvalidValue, Money, Quantity } from './values'

export class InvalidTransition extends DomainError {}
export class HoldExpired extends DomainError {}
export type Status = 'Placed' | 'Preparing' | 'Ready' | 'Completed' | 'Cancelled' | 'Expired'
export type Event = Readonly<{ status: Status, at: string }>
export type Choice = Readonly<{ id: string, size: Size, count: number }>
export const holdMinutes = 15

export class OrderLine {
  readonly choice: Choice
  readonly recipe: Recipe
  readonly total: Money
  constructor(choice: Choice, readonly label: string, readonly unitPrice: Money, recipe: Recipe) {
    if (!Number.isSafeInteger(choice.count) || choice.count < 1) throw new InvalidValue('Choose a positive whole portion count.')
    this.choice = Object.freeze({ ...choice })
    this.recipe = Object.freeze({ ...recipe })
    this.total = new Money(unitPrice.kurus * choice.count)
    Object.freeze(this)
  }
}

export abstract class Lifecycle {
  readonly history: readonly Event[]
  protected constructor(readonly id: string, events: readonly Event[]) {
    if (!id || !events.length) throw new InvalidValue('Missing ticket or history.')
    this.history = Object.freeze(events.map(e => Object.freeze({ ...e })))
  }
  get status() { return this.history.at(-1)!.status }
  protected append(status: Status, at: string): readonly Event[] {
    if (!(Date.parse(at) >= Date.parse(this.history.at(-1)!.at))) throw new InvalidTransition('Check the device clock.')
    return [...this.history, { status, at }]
  }
  abstract transition(next: Status, at: string): Lifecycle
}

const routes: Record<Status, readonly Status[]> = {
  Placed: Object.freeze(['Preparing', 'Cancelled'] as const), Preparing: Object.freeze(['Ready'] as const), Ready: Object.freeze(['Completed'] as const),
  Completed: [], Cancelled: [], Expired: [],
}

export class Order extends Lifecycle {
  readonly lines: readonly OrderLine[]
  readonly total: Money
  readonly needs: Recipe
  constructor(id: string, readonly pricing: string, lines: readonly OrderLine[], events: readonly Event[]) {
    super(id, events)
    if (!lines.length) throw new InvalidValue('Add at least one item to place an order.')
    if (events[0]!.status !== 'Placed' || !Number.isFinite(Date.parse(events[0]!.at))) throw new InvalidValue('Invalid order start.')
    this.lines = Object.freeze([...lines])
    this.total = lines.reduce((sum, line) => sum.plus(line.total), new Money(0))
    const needs: Record<string, Quantity> = {}
    for (const line of lines) for (const [key, amount] of Object.entries(line.recipe)) {
      const required = amount.times(line.choice.count)
      needs[key] = needs[key]?.plus(required) ?? required
    }
    this.needs = Object.freeze(needs)
    Object.freeze(this)
  }
  get deadline() { return Date.parse(this.history[0]!.at) + holdMinutes * 60000 }
  overdue(at: string) { return this.status === 'Placed' && Date.parse(at) > this.deadline }
  actions(at: string): readonly Status[] { return this.overdue(at) ? ['Expired'] : [...routes[this.status]] }

  transition(next: Status, at: string): Order {
    if (!this.actions(at).includes(next)) throw new InvalidTransition('Cannot move from ' + this.status + ' to ' + next + '.')
    return new Order(this.id, this.pricing, this.lines, this.append(next, at))
  }
}

export class PrepBatch {
  readonly tickets: readonly string[]
  constructor(readonly id: string, readonly at: string, tickets: readonly string[]) {
    if (tickets.length < 2 || new Set(tickets).size !== tickets.length) {
      throw new InvalidValue('Choose at least two different orders for a batch.')
    }
    this.tickets = Object.freeze([...tickets])
    Object.freeze(this)
  }
  start(orders: readonly Order[]) {
    return this.tickets.map(id => {
      const order = orders.find(o => o.id === id)
      if (!order) throw new InvalidValue('Order ' + id + ' was not found.')
      if (order.overdue(this.at)) throw new HoldExpired('Release the expired hold on ' + id + ' before batching.')
      return order.transition('Preparing', this.at)
    })
  }
}
