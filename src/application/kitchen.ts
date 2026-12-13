import { type Category, type MenuItem, type PricingPolicy, type Size } from '../domain/menu'
import { type Ingredient, type Movement } from '../domain/stock'
import { DomainError } from '../domain/values'
import type { Clock, Repository } from './ports'

export class StockService {
  constructor(private readonly stock: Repository<Ingredient, string>, private readonly clock: Clock) {}

  list() { return this.stock.findAll() }

  find(id: string) {
    const ingredient = this.stock.findById(id)
    if (!ingredient) throw new DomainError('Ingredient not found.')
    return ingredient
  }

  record(id: string, kind: Movement, amount: number, note = '') {
    const updated = this.find(id).record(kind, amount, this.clock.now().toISOString(), note)
    this.stock.save(updated)
    return updated
  }
}

export interface Filters {
  query: string
  category: Category | 'All'
  vegetarian: boolean
  available: boolean
}

export class MenuService {
  constructor(
    private readonly menu: Repository<MenuItem, string>,
    private readonly stock: StockService,
  ) {}

  details(id: string, policy: PricingPolicy, size: Size = 'Regular') {
    const item = this.menu.findById(id)
    if (!item) throw new DomainError('Menu item not found.')
    return this.describe(item, policy, size)
  }

  search(filters: Filters, policy: PricingPolicy) {
    const term = filters.query.trim().toLowerCase()
    return this.menu.findAll()
      .filter(item => filters.category === 'All' || filters.category === item.category)
      .filter(item => !filters.vegetarian || item.info.vegetarian)
      .map(item => this.describe(item, policy, 'Regular'))
      .filter(result => !filters.available || result.available)
      .filter(({ item, recipe }) => {
        const fields = [item.info.name, item.info.description, ...recipe.map(line => line.ingredient.name)]
        return fields.some(text => text.toLowerCase().includes(term))
      })
  }

  private describe(item: MenuItem, policy: PricingPolicy, size: Size) {
    const recipe = Object.entries(item.ingredients(size)).map(([id, required]) => {
      const ingredient = this.stock.find(id)
      return { ingredient, required, enough: ingredient.stock.unit === required.unit && ingredient.stock.amount >= required.amount }
    })
    return { item, recipe, price: policy.apply(item.price(size)), available: recipe.every(line => line.enough) }
  }
}
