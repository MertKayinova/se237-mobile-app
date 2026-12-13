export class DomainError extends Error {}
export class InvalidValue extends DomainError {}
export class InsufficientStock extends DomainError {}

export class Money {
  constructor(readonly kurus: number) {
    if (!Number.isSafeInteger(kurus) || kurus < 0) {
      throw new InvalidValue('Enter a non-negative price in whole kuruş.')
    }
    Object.freeze(this)
  }

  plus(other: Money): Money {
    return new Money(this.kurus + other.kurus)
  }

  scale(percent: number): Money {
    const product = this.kurus * percent
    if (!Number.isSafeInteger(percent) || percent < 0 || !Number.isSafeInteger(product)) {
      throw new InvalidValue('Invalid price multiplier.')
    }
    return new Money(Math.round(product / 100))
  }
}

export type Unit = 'g' | 'ml' | 'pcs'

export class Quantity {
  constructor(readonly amount: number, readonly unit: Unit) {
    if (!Number.isSafeInteger(amount) || amount < 0 || !['g', 'ml', 'pcs'].includes(unit)) {
      throw new InvalidValue('Use a non-negative whole amount and a supported unit.')
    }
    Object.freeze(this)
  }

  plus(other: Quantity): Quantity {
    if (this.unit !== other.unit) throw new InvalidValue('The units must match.')
    return new Quantity(this.amount + other.amount, this.unit)
  }

  times(factor: number): Quantity {
    if (!Number.isSafeInteger(factor) || factor < 1) throw new InvalidValue('Invalid portion size.')
    return new Quantity(this.amount * factor, this.unit)
  }
}
