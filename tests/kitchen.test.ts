import { describe, expect, it } from 'vitest'
import { StockService } from '../src/application/kitchen'
import { type MenuItem, StandardPrice } from '../src/domain/menu'
import { Ingredient } from '../src/domain/stock'
import { DomainError, InsufficientStock, InvalidValue, Quantity } from '../src/domain/values'
import { createKitchen, seed } from '../src/infrastructure/kitchen'
import { stockCodec } from '../src/infrastructure/codecs'
import { BrowserRepository, MemoryRepository } from '../src/infrastructure/repository'

class StorageDouble {
  rows = new Map<string, string>()
  getItem(key: string) { return this.rows.get(key) ?? null }
  setItem(key: string, value: string) { this.rows.set(key, value) }
}
const time = '2026-12-13T12:30:00.000Z'
const clock = { now: () => new Date(time) }
const stockRepos = {
  memory: () => new MemoryRepository<Ingredient>(),
  browser: () => new BrowserRepository(new StorageDouble(), 'stock', stockCodec),
}

for (const [name, repo] of Object.entries(stockRepos)) {
  describe(name + ' stock', () => {
    const prepare = () => {
      const records = repo()
      records.save(new Ingredient('milk', 'Milk', new Quantity(100, 'ml'), 25))
      return { service: new StockService(records, clock), records }
    }

    it('saves by id, replaces, lists and deletes', () => {
      const { service, records } = prepare()
      service.record('milk', 'Restock', 40, '  delivery ')
      expect(service.list()).toHaveLength(1)
      expect(service.find('milk').history).toEqual([{ kind: 'Restock', amount: 40, balance: 140, at: time, note: 'delivery' }])
      records.delete('milk')
      expect(service.list()).toEqual([])
      expect(() => service.find('milk')).toThrow(DomainError)
    })

    it('signals the exact threshold, accepts zero balance and clears the alert after replenishment', () => {
      const { service } = prepare()
      expect(service.record('milk', 'Use', 74).low).toBe(false)
      expect(service.record('milk', 'Use', 1).low).toBe(true)
      expect(service.record('milk', 'Waste', 25).stock.amount).toBe(0)
      expect(service.record('milk', 'Restock', 26).low).toBe(false)
      expect(service.find('milk').history.map(entry => entry.balance)).toEqual([26, 25, 0, 26])
    })

    it.each(['Use', 'Waste'] as const)('rejects excess %s with no change to stock or history', kind => {
      const { service } = prepare()
      service.record('milk', 'Restock', 1)
      const prior = structuredClone(service.find('milk'))
      expect(() => service.record('milk', kind, 102)).toThrow(InsufficientStock)
      expect(service.find('milk')).toEqual(prior)
    })

    it('rejects zero, negative, fractional and unsafe values and excessively long notes', () => {
      const { service } = prepare()
      for (const n of [0, -1, 0.5, Infinity, NaN, Number.MAX_SAFE_INTEGER]) {
        expect(() => service.record('milk', 'Restock', n)).toThrow(InvalidValue)
      }
      expect(() => service.record('milk', 'Use', 1, 'x'.repeat(121))).toThrow(InvalidValue)
      expect(service.find('milk').history).toEqual([])
      expect(service.find('milk').stock.amount).toBe(100)
    })
  })
}

const all = { query: '', category: 'All', vegetarian: false, available: false } as const
const standard = new StandardPrice()
it('filters the menu by ingredient, category, diet and available stock, including no hits', () => {
  const { menu } = createKitchen(new StorageDouble())
  const drinks = menu.search({ ...all, query: '  MiLk ', category: 'Drinks' }, standard)
  expect(drinks.map(row => row.item.id)).toEqual(['coffee'])
  expect(menu.search({ ...all, query: 'no such dish' }, standard)).toEqual([])
  expect(menu.search({ ...all, vegetarian: true, available: true }, standard)
    .map(row => row.item.id)).toEqual(['salad', 'pasta', 'coffee', 'lemonade', 'fries'])
  expect(() => menu.details('missing', standard)).toThrow(DomainError)
})

it('hydrates real objects and keeps stock history without duplicating seed data on two reloads', () => {
  const store = new StorageDouble()
  const kitchen = createKitchen(store, clock)
  expect(kitchen.menu.details('coffee', standard, 'Large').available).toBe(false)
  kitchen.inventory.record('milk', 'Restock', 60)
  for (let i = 0; i < 2; i++) {
    const { inventory, menu } = createKitchen(store, clock)
    expect(inventory.list()).toHaveLength(15)
    expect(menu.search(all, standard)).toHaveLength(8)
    expect(inventory.find('milk').history).toHaveLength(1)
    expect(inventory.find('milk').stock.times(2).amount).toBe(720)
    expect(menu.details('coffee', standard, 'Large').available).toBe(true)
    expect(menu.details('combo', standard).price.kurus).toBe(44100)
  }
})

it('recovers an interrupted seed without overwriting existing data', () => {
  const menu = new MemoryRepository<MenuItem>()
  const stock = new MemoryRepository<Ingredient>()
  seed(menu, stock)
  new StockService(stock, clock).record('milk', 'Use', 300)
  stock.delete('beef')
  seed(menu, stock)
  expect(stock.findById('milk')?.stock.amount).toBe(0)
  expect(stock.findById('beef')?.stock.amount).toBe(18)
  expect(menu.findAll()).toHaveLength(8)
})

it('preserves stored data on write failure', () => {
  const storage = new StorageDouble()
  const { inventory } = createKitchen(storage)
  storage.setItem = () => { throw new Error('Storage full') }
  expect(() => inventory.record('milk', 'Waste', 10)).toThrow('Storage full')
  expect(inventory.find('milk').stock.amount).toBe(300)
  expect(inventory.find('milk').history).toHaveLength(0)
})
