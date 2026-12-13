import { InvalidValue, Money, Quantity } from './values'

export interface PricingPolicy {
  readonly name: string
  apply(price: Money): Money
}

export class StandardPrice implements PricingPolicy {
  readonly name = 'Standard'
  apply(price: Money) { return price }
}

export class StaffPrice implements PricingPolicy {
  readonly name = 'Staff −20%'
  apply(price: Money) { return price.scale(80) }
}

export class StudentPrice implements PricingPolicy {
  readonly name = 'Student −10%'
  apply(price: Money) { return price.scale(90) }
}

export type Category = 'Meals' | 'Drinks' | 'Combos'
export type Recipe = Readonly<Record<string, Quantity>>
export type Size = 'Regular' | 'Large'
export interface MenuInfo {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly image: string
  readonly vegetarian: boolean
}

export abstract class MenuItem {
  abstract readonly category: Category
  readonly sizes: readonly Size[] = ['Regular']
  readonly info: MenuInfo

  constructor(info: MenuInfo) {
    this.info = Object.freeze({ ...info })
  }

  get id() { return this.info.id }
  abstract price(size?: Size): Money
  abstract ingredients(size?: Size): Recipe

  protected checkSize(size: Size) {
    if (!this.sizes.includes(size)) throw new InvalidValue('This size is unavailable.')
  }
}

export class Dish extends MenuItem {
  readonly category = 'Meals'
  private readonly recipe: Recipe
  constructor(info: MenuInfo, private readonly base: Money, recipe: Recipe) {
    super(info)
    this.recipe = Object.freeze({ ...recipe })
  }
  price(size: Size = 'Regular') {
    this.checkSize(size)
    return this.base
  }
  ingredients(size: Size = 'Regular') {
    this.checkSize(size)
    return this.recipe
  }
}

export class Beverage extends MenuItem {
  readonly category = 'Drinks'
  override readonly sizes = ['Regular', 'Large'] as const
  private readonly recipe: Recipe
  constructor(info: MenuInfo, private readonly base: Money, recipe: Recipe) {
    super(info)
    this.recipe = Object.freeze({ ...recipe })
  }
  price(size: Size = 'Regular') {
    this.checkSize(size)
    return size === 'Large' ? this.base.scale(150) : this.base
  }
  ingredients(size: Size = 'Regular'): Recipe {
    this.checkSize(size)
    if (size === 'Regular') return this.recipe
    return Object.fromEntries(Object.entries(this.recipe).map(([id, qty]) => [id, qty.times(2)]))
  }
}

export class Combo extends MenuItem {
  readonly category = 'Combos'
  readonly parts: readonly MenuItem[]
  constructor(info: MenuInfo, parts: readonly MenuItem[]) {
    super(info)
    if (parts.length < 2) throw new InvalidValue('A combo needs at least two items.')
    this.parts = Object.freeze([...parts])
  }
  price(size: Size = 'Regular') {
    this.checkSize(size)
    const subtotal = this.parts.reduce((sum, item) => sum.plus(item.price()), new Money(0))
    return subtotal.scale(90)
  }
  ingredients(size: Size = 'Regular'): Recipe {
    this.checkSize(size)
    const total: Record<string, Quantity> = {}
    for (const part of this.parts) {
      for (const [id, qty] of Object.entries(part.ingredients())) {
        total[id] = total[id]?.plus(qty) ?? qty
      }
    }
    return total
  }
}
