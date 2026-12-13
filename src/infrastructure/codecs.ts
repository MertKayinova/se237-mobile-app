import { Ingredient, type StockEntry } from '../domain/stock'
import { Beverage, Combo, Dish, type MenuInfo, type MenuItem } from '../domain/menu'
import { Money, Quantity, type Unit } from '../domain/values'
import type { Codec } from './repository'

type Measure = { amount: number, unit: Unit }
type StockData = { id: string, name: string, stock: Measure, threshold: number, history: readonly StockEntry[] }

export const stockCodec: Codec<Ingredient, StockData> = {
  encode: item => ({
    id: item.id, name: item.name, stock: item.stock, threshold: item.threshold, history: item.history,
  }),
  decode: row => new Ingredient(row.id, row.name, new Quantity(row.stock.amount, row.stock.unit), row.threshold, row.history),
}

type MenuData =
  | { kind: 'Combos', info: MenuInfo, parts: MenuData[] }
  | { kind: 'Meals' | 'Drinks', info: MenuInfo, price: number, recipe: Record<string, Measure> }

export const menuCodec: Codec<MenuItem, MenuData> = {
  encode(item) {
    if (item instanceof Combo) return { kind: 'Combos', info: item.info, parts: item.parts.map(menuCodec.encode) }
    return {
      kind: item instanceof Beverage ? 'Drinks' : 'Meals',
      info: item.info, price: item.price().kurus, recipe: item.ingredients(),
    }
  },
  decode(row) {
    if (row.kind === 'Combos') return new Combo(row.info, row.parts.map(menuCodec.decode))
    const recipe = Object.fromEntries(
      Object.entries(row.recipe).map(([id, qty]) => [id, new Quantity(qty.amount, qty.unit)]),
    )
    const Item = row.kind === 'Meals' ? Dish : Beverage
    return new Item(row.info, new Money(row.price), recipe)
  },
}
