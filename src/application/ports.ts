export interface Repository<T, Id> {
  findById(id: Id): T | undefined
  findAll(): readonly T[]
  save(value: T): void
  delete(id: Id): void
}

export interface Clock {
  now(): Date
}
