import { expect, it } from 'vitest'
import { Money, Quantity, InvalidValue } from '../src/domain/values'
import { Beverage, Dish, Combo, StandardPrice, StaffPrice, StudentPrice, type MenuItem, type PricingPolicy } from '../src/domain/menu'

const info = { id: 'coffee', name: 'Coffee', description: '', image: '', vegetarian: true }
const coffee: MenuItem = new Beverage(info, new Money(7001), { milk: new Quantity(100, 'ml') })
const cake: MenuItem = new Dish({ ...info, id: 'cake' }, new Money(9000), { milk: new Quantity(40, 'ml') })

it('keeps zero as a valid price', () => expect(new Money(0).kurus).toBe(0))
it.each([-1, 0.5, NaN, Infinity])('rejects invalid kuruş %s', value => {
  expect(() => new Money(value)).toThrow(InvalidValue)
})
it('adds money without modifying the original', () => {
  const first = new Money(100)
  expect(first.plus(new Money(55)).kurus).toBe(155)
  expect(first.kurus).toBe(100)
  expect(Object.isFrozen(first)).toBe(true)
})
it('rejects negative quantities', () => expect(() => new Quantity(-1, 'g')).toThrow(InvalidValue))
it('rejects mixed units', () => {
  expect(() => new Quantity(2, 'g').plus(new Quantity(2, 'ml'))).toThrow(InvalidValue)
})
it('requires a supported size for a dish', () => expect(() => cake.price('Large')).toThrow(InvalidValue))
it('calculates a large drink via the base type and rounds half up', () => {
  expect(coffee.price('Large').kurus).toBe(10502)
  expect(coffee.ingredients('Large').milk).toEqual(new Quantity(200, 'ml'))
  expect(coffee.ingredients().milk?.amount).toBe(100)
})
it('sums repeated ingredients and discounts the combo subtotal once', () => {
  const combo: MenuItem = new Combo({ ...info, id: 'duo' }, [coffee, cake])
  expect(combo.price().kurus).toBe(14401)
  expect(combo.ingredients().milk).toEqual(new Quantity(140, 'ml'))
})
it('rejects a one-item combo', () => expect(() => new Combo(info, [cake])).toThrow(InvalidValue))
const prices: [PricingPolicy, number][] = [
  [new StandardPrice(), 7001], [new StaffPrice(), 5601], [new StudentPrice(), 6301],
]
for (const [policy, expected] of prices) {
  it('applies ' + policy.name + ' through the pricing interface', () => {
    expect(policy.apply(coffee.price()).kurus).toBe(expected)
  })
}
