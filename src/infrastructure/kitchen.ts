import { MenuService, StockService } from '../application/kitchen'
import type { Clock, Repository } from '../application/ports'
import { Beverage, Combo, Dish, type MenuItem, StandardPrice, StudentPrice, StaffPrice } from '../domain/menu'
import { Ingredient } from '../domain/stock'
import { Money, Quantity, type Unit } from '../domain/values'
import { Operations, type IdGenerator } from '../application/operations'
import { BrowserJournal } from './journal'
import { menuCodec } from './codecs'
import { BrowserRepository, type KeyValueStore } from './repository'

const ingredients: [string, string, number, Unit, number][] = [
  ['avocado', 'Avocado', 60, 'g', 150],
  ['basil', 'Basil', 120, 'g', 30],
  ['beef', 'Beef patty', 18, 'pcs', 5],
  ['bread', 'Bread', 16, 'pcs', 4],
  ['bun', 'Brioche bun', 22, 'pcs', 5],
  ['cheese', 'Cheddar', 900, 'g', 200],
  ['coffee', 'Coffee beans', 450, 'g', 100],
  ['egg', 'Egg', 12, 'pcs', 4],
  ['lemon', 'Lemon juice', 800, 'ml', 150],
  ['lettuce', 'Lettuce', 700, 'g', 150],
  ['milk', 'Milk', 300, 'ml', 300],
  ['pasta', 'Pasta', 1500, 'g', 300],
  ['potato', 'Potatoes', 3200, 'g', 600],
  ['tomato', 'Tomatoes', 1200, 'g', 300],
  ['water', 'Water', 5000, 'ml', 500],
]
const info = (id: string, name: string, description: string, vegetarian = true) =>
  ({ id, name, description, image: '/menu/' + id + '.jpg', vegetarian })
const g = (n: number) => new Quantity(n, 'g')
const ml = (n: number) => new Quantity(n, 'ml')
const pcs = (n: number) => new Quantity(n, 'pcs')

function offerings(): MenuItem[] {
  const burger = new Dish(info('burger', 'Garden burger', 'Beef patty, melted cheddar and crisp lettuce on brioche.', false),
    new Money(29500), { beef: pcs(1), bun: pcs(1), cheese: g(35), lettuce: g(20), tomato: g(30) })
  const lemonade = new Beverage(info('lemonade', 'Fresh lemonade', 'Freshly pressed lemon juice served chilled.'),
    new Money(8500), { lemon: ml(45), water: ml(205) })
  const fries = new Dish(info('fries', 'Golden fries', 'Crisp, hand-cut potatoes with a fluffy centre.'),
    new Money(11000), { potato: g(180) })
  return [
    burger,
    new Dish(info('salad', 'Garden salad', 'Mixed greens, tomatoes and a splash of fresh lemon.'),
      new Money(18000), { lettuce: g(140), tomato: g(80), lemon: ml(15) }),
    new Dish(info('pasta', 'Basil pasta', 'Pasta tossed with fresh basil and tomatoes.'),
      new Money(24000), { pasta: g(120), basil: g(12), tomato: g(60) }),
    new Beverage(info('coffee', 'Iced latte', 'Double espresso poured over cold milk.'),
      new Money(12000), { coffee: g(18), milk: ml(180) }),
    new Dish(info('toast', 'Avocado toast', 'Avocado and eggs on toasted bread.'),
      new Money(22000), { bread: pcs(2), avocado: g(90), egg: pcs(2) }),
    lemonade, fries,
    new Combo(info('combo', 'Burger combo', 'Garden burger, golden fries and regular lemonade. Save 10%.', false),
      [burger, fries, lemonade]),
  ]
}

export function seed(menu: Repository<MenuItem, string>, stock: Repository<Ingredient, string>) {
  for (const [id, name, amount, unit, threshold] of ingredients) {
    if (!stock.findById(id)) stock.save(new Ingredient(id, name, new Quantity(amount, unit), threshold))
  }
  for (const item of offerings()) if (!menu.findById(item.id)) menu.save(item)
}

export function createKitchen(storage: KeyValueStore, clock: Clock = { now: () => new Date() },
  ids: IdGenerator = { next: () => '#' + crypto.getRandomValues(new Uint32Array(1))[0]!.toString(16).padStart(8, '0').toUpperCase() }) {
  const menu = new BrowserRepository(storage, 'bahce.menu.v1', menuCodec)
  const journal = new BrowserJournal(storage)
  const stock = journal.stock
  if (!storage.getItem('bahce.seed.v1')) {
    seed(menu, stock)
    storage.setItem('bahce.seed.v1', 'done')
  }
  const inventory = new StockService(stock, clock)
  const catalog = new MenuService(menu, inventory)
  return {
    inventory,
    menu: catalog,
    operations: new Operations(catalog, inventory, journal, clock, ids),
    policies: [new StandardPrice(), new StudentPrice(), new StaffPrice()],
  }
}
