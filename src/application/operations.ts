import { HoldExpired, Order, OrderLine, PrepBatch, type Choice, type Status } from '../domain/orders'
import type { Ingredient } from '../domain/stock'
import { DomainError, InvalidValue, Money } from '../domain/values'
import { StandardPrice, type PricingPolicy } from '../domain/menu'
import type { Clock, Repository } from './ports'
import type { MenuService, StockService } from './kitchen'

export interface IdGenerator { next(): string }
export interface Changes {
  orders: readonly Order[]
  stock?: readonly Ingredient[]
  batch?: PrepBatch
}
export interface Journal {
  orders: Pick<Repository<Order, string>, 'findAll' | 'findById'>
  batches: Pick<Repository<PrepBatch, string>, 'findAll' | 'findById'>
  commit(changes: Changes): void
}

export class Operations {
  constructor(private readonly menu: MenuService, private readonly stock: StockService,
    private readonly journal: Journal, private readonly clock: Clock, private readonly ids: IdGenerator) {}

  private now() { return this.clock.now().toISOString() }
  private nextId() {
    const id = this.ids.next()
    if (this.journal.orders.findById(id) || this.journal.batches.findById(id)) throw new InvalidValue('Duplicate number. Try again.')
    return id
  }

  quote(cart: readonly Choice[], policy: PricingPolicy) {
    const lines = cart.map(c => {
      const { item, price } = this.menu.details(c.id, policy, c.size)
      return new OrderLine(c, item.info.name, price, item.ingredients(c.size))
    })
    return { lines, total: lines.reduce((sum, line) => sum.plus(line.total), new Money(0)) }
  }

  private movements(order: Order, release: boolean) {
    return Object.entries(order.needs).map(([id, qty]) => {
      const ingredient = this.stock.find(id)
      if (ingredient.stock.unit !== qty.unit) throw new InvalidValue('Wrong unit for ' + ingredient.name)
      try {
        return ingredient.record(release ? 'Restock' : 'Use', qty.amount, order.history.at(-1)!.at,
          order.status + ' · ' + order.id)
      } catch (error) {
        if (error instanceof DomainError) error.message = ingredient.name + ' — ' + error.message
        throw error
      }
    })
  }

  place(cart: readonly Choice[], policy: PricingPolicy) {
    const { lines } = this.quote(cart, policy)
    const order = new Order(this.nextId(), policy.name, lines, [{ status: 'Placed', at: this.now() }])
    const stock = this.movements(order, false)
    this.journal.commit({ orders: [order], stock })
    return order
  }

  change(id: string, next: Status) {
    const current = this.journal.orders.findById(id)
    if (!current) throw new InvalidValue('Order not found.')
    const at = this.now()
    const expired = current.overdue(at)
    const order = current.transition(expired ? 'Expired' : next, at)
    const stock = expired || next === 'Cancelled' ? this.movements(order, true) : []
    this.journal.commit({ orders: [order], stock })
    if (expired && next !== 'Expired') throw new HoldExpired('Hold expired. Stock was returned and the action was declined.')
    return order
  }

  prepare(ids: readonly string[]) {
    const batch = new PrepBatch(this.nextId(), this.now(), ids)
    const orders = batch.start(this.journal.orders.findAll())
    this.journal.commit({ orders, batch })
    return batch
  }

  tickets() {
    const at = this.now()
    return [...this.journal.orders.findAll()].reverse().map(order => ({ order, actions: order.actions(at) }))
  }
  batches() { return [...this.journal.batches.findAll()].reverse() }
  overview() {
    const tickets = this.tickets()
    const completed = tickets.filter(t => t.order.status === 'Completed')
    const ingredients = this.stock.list()
    const menu = this.menu.search({ query: '', category: 'All', vegetarian: false, available: false },
      new StandardPrice())
    return {
      menu: menu.length, available: menu.filter(i => i.available).length,
      low: ingredients.filter(i => i.low), ingredients: ingredients.length,
      batches: this.batches().length, completed: completed.length,
      active: tickets.filter(t => t.actions.length && !t.actions.includes('Expired')).length,
      expiredHolds: tickets.filter(t => t.actions.includes('Expired')).length,
      revenue: completed.reduce((sum, t) => sum.plus(t.order.total), new Money(0)),
      movements: ingredients.reduce((n, i) => n + i.history.length, 0),
    }
  }
}
