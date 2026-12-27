import { expect, it } from 'vitest'
import { MenuService, StockService } from '../src/application/kitchen'
import { Operations } from '../src/application/operations'
import { type MenuItem, StandardPrice, StudentPrice, StaffPrice } from '../src/domain/menu'
import { HoldExpired, InvalidTransition, type Choice } from '../src/domain/orders'
import { InsufficientStock, InvalidValue } from '../src/domain/values'
import { createKitchen, seed } from '../src/infrastructure/kitchen'
import { MemoryJournal } from '../src/infrastructure/journal'
import { MemoryRepository } from '../src/infrastructure/repository'

class Store {
  rows = new Map<string,string>()
  getItem(k: string) { return this.rows.get(k) ?? null }
  setItem(k: string, v: string) { this.rows.set(k, v) }
}
function setup(browser: boolean) {
  const store = new Store()
  let elapsed = 0, seq = 0
  const clock = { now: () => new Date(Date.UTC(2026, 11, 26, 12) + elapsed) }
  const ids = { next: () => '#' + ++seq }
  const journal = new MemoryJournal()
  const menu = new MemoryRepository<MenuItem>()
  seed(menu, journal.stock)
  const inventory = new StockService(journal.stock, clock)
  const operations = new Operations(new MenuService(menu, inventory), inventory, journal, clock, ids)
  const reload = () => browser ? createKitchen(store, clock, ids) : { operations, inventory }
  return { ...reload(), reload, store, advance: (ms: number) => { elapsed += ms } }
}
const choose = (id: string, count = 1): Choice => ({ id, size: 'Regular', count })
const standard = new StandardPrice()
const cart = [choose('burger'), choose('combo')]
for (const browser of [false, true]) {
  const mode = browser ? 'JSON • ' : 'memory • '
  it(mode + 'merges shared recipes, snapshots prices and reconstructs behaviour', () => {
    const { operations, inventory, reload } = setup(browser)
    const placed = operations.place(cart, new StudentPrice())
    expect(placed.total.kurus).toBe(66240)
    expect(inventory.find('beef').stock.amount).toBe(16)
    expect(inventory.find('beef').history).toHaveLength(1)
    expect(inventory.find('beef').history[0]?.amount).toBe(2)
    const restored = reload().operations.tickets()[0]!.order
    expect(restored.total.kurus).toBe(66240)
    expect(restored.needs.cheese?.times(2).amount).toBe(140)
    expect(restored.status).toBe('Placed')
  })
  it(mode + 'rejects shared shortages even when each line fits separately', () => {
    const { operations, inventory } = setup(browser)
    const before = inventory.list()
    expect(() => operations.place([choose('coffee'), choose('coffee')], standard)).toThrow(InsufficientStock)
    expect(inventory.list()).toEqual(before)
    expect(operations.tickets()).toHaveLength(0)
  })
  it(mode + 'rejects empty orders, bad counts, sizes and missing items', () => {
    const { operations, inventory } = setup(browser)
    const before = inventory.list()
    for (const lines of [[], [choose('fries', 0)], [choose('fries', 1.5)], [choose('toast', -1)]]) {
      expect(() => operations.place(lines, standard)).toThrow(InvalidValue)
    }
    expect(() => operations.place([{ ...choose('burger'), size: 'Large' }], standard)).toThrow(InvalidValue)
    expect(() => operations.place([choose('unknown')], standard)).toThrow('not found')
    expect(inventory.list()).toEqual(before)
    expect(operations.tickets()).toEqual([])
  })
  it(mode + 'records cancellation exactly once and protects rejected state', () => {
    const { operations, inventory, reload } = setup(browser)
    inventory.record('avocado', 'Restock', 30)
    const { id } = operations.place([...cart, choose('toast')], standard)
    expect(inventory.find('avocado').stock.amount).toBe(0)
    expect(() => operations.change(id, 'Completed')).toThrow(InvalidTransition)
    expect(operations.tickets()[0]!.order.history).toHaveLength(1)
    operations.change(id, 'Cancelled')
    const before = inventory.list()
    expect(inventory.find('beef').stock.amount).toBe(18)
    expect(inventory.find('beef').history.map(e => e.balance)).toEqual([16,18])
    const reopened = reload()
    const ticket = reopened.operations.tickets()[0]!
    expect(ticket.order.id).toBe(id)
    expect(ticket.actions).toEqual([])
    expect(() => reopened.operations.change(id, 'Cancelled')).toThrow(InvalidTransition)
    const after = reload()
    expect(after.inventory.list()).toEqual(before)
    const avocado = after.inventory.find('avocado')
    expect(avocado.stock.amount).toBe(90)
    expect(avocado.history.map(e => e.balance)).toEqual([90, 0, 90])
    expect(avocado.history.filter(e => e.note === 'Cancelled · ' + id)).toEqual([
      expect.objectContaining({ kind: 'Restock', amount: 90, balance: 90 }),
    ])
    expect(after.operations.tickets()[0]!.order.history.map(e => e.status)).toEqual(['Placed', 'Cancelled'])
    expect(after.operations.overview().revenue.kurus).toBe(0)
  })
  it(mode + 'admits the deadline, completes and counts only completed revenue', () => {
    const { operations, advance, reload } = setup(browser)
    const { id } = operations.place(cart, new StaffPrice())
    advance(900000)
    operations.change(id, 'Preparing')
    expect(() => operations.change(id, 'Cancelled')).toThrow(InvalidTransition)
    operations.change(id, 'Ready')
    expect(operations.overview().revenue.kurus).toBe(0)
    const result = operations.change(id, 'Completed')
    expect(result.history.map(e => e.status)).toEqual(['Placed','Preparing','Ready','Completed'])
    expect(result.history[1]?.at).toBe('2026-12-26T12:15:00.000Z')
    expect(reload().operations.overview()).toMatchObject({ active: 0, completed: 1, revenue: { kurus: 58880 } })
    expect(() => operations.change(id, 'Ready')).toThrow(InvalidTransition)
    expect(operations.tickets()[0]!.order).toEqual(result)
  })
  it(mode + 'rejects one second late and commits expiry and stock release', () => {
    const { operations, advance, inventory } = setup(browser)
    const { id } = operations.place([choose('coffee')], standard)
    advance(901000)
    expect(operations.overview().expiredHolds).toBe(1)
    expect(() => operations.change(id, 'Preparing')).toThrow(HoldExpired)
    expect(operations.tickets()[0]!.order.status).toBe('Expired')
    expect(inventory.find('milk').stock.amount).toBe(300)
    expect(() => operations.change(id, 'Expired')).toThrow(InvalidTransition)
    expect(inventory.find('milk').history).toHaveLength(2)
  })
  it(mode + 'rolls back the first valid ticket when the second fails', () => {
    const { operations, inventory } = setup(browser)
    const a = operations.place(cart, standard), b = operations.place(cart, standard)
    operations.change(b.id, 'Cancelled')
    const tickets = operations.tickets(), stock = inventory.list()
    expect(() => operations.prepare([a.id,b.id])).toThrow(InvalidTransition)
    expect(() => operations.prepare([a.id,a.id])).toThrow(InvalidValue)
    expect(() => operations.prepare([a.id])).toThrow(InvalidValue)
    expect(() => operations.prepare([a.id,'missing'])).toThrow(InvalidValue)
    expect(operations.tickets()).toEqual(tickets)
    expect(inventory.list()).toEqual(stock)
    expect(operations.batches()).toEqual([])
  })
  it(mode + 'rejects an overdue second ticket without modifying the first', () => {
    const { operations, advance } = setup(browser)
    const a = operations.place(cart, standard)
    advance(901000)
    const b = operations.place(cart, standard)
    const before = operations.tickets()
    expect(() => operations.prepare([b.id, a.id])).toThrow(HoldExpired)
    expect(operations.tickets()).toEqual(before)
    expect(operations.batches()).toEqual([])
  })
  it(mode + 'starts both orders once, retaining the dashboard across two reloads', () => {
    const { operations, inventory, reload } = setup(browser)
    const a = operations.place(cart, standard), b = operations.place([choose('coffee')], standard)
    const before = inventory.list()
    const batch = operations.prepare([a.id,b.id])
    for (const run of [reload(), reload()]) {
      expect(run.operations.tickets().map(t => t.order.status)).toEqual(['Preparing','Preparing'])
      expect(run.operations.batches()).toEqual([batch])
      expect(run.inventory.list()).toEqual(before)
      expect(run.operations.overview()).toMatchObject({active: 2, batches: 1, menu: 8, ingredients: 15, available: 6})
    }
  })
}
it('failed storage write leaves no partial order, movement or batch', () => {
  const { operations, inventory, store } = setup(true)
  const a = operations.place(cart, standard), b = operations.place(cart, standard)
  const stock = inventory.list(), before = operations.tickets()
  store.setItem = () => { throw new Error('Storage full') }
  expect(() => operations.place(cart, standard)).toThrow('Storage full')
  expect(() => operations.prepare([a.id,b.id])).toThrow('Storage full')
  expect(operations.tickets()).toEqual(before)
  expect(operations.batches()).toEqual([])
  expect(inventory.list()).toEqual(stock)
})
