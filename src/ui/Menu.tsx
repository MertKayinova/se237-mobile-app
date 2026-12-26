import { useState } from 'react'
import { IonButton, IonIcon } from '@ionic/react'
import { arrowForward, checkmark, leafOutline } from 'ionicons/icons'
import type { MenuService, Filters } from '../application/kitchen'
import type { PricingPolicy, Size } from '../domain/menu'
import { Empty, Search, Sheet } from './Common'

const initial: Filters = { category: 'All', query: '', vegetarian: false, available: false }
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'TRY', currencyDisplay: 'narrowSymbol',
  minimumFractionDigits: 0, maximumFractionDigits: 2 })
export const price = (kurus: number) => currency.format(kurus / 100)

export function Menu({ menu, policy, add }: {menu: MenuService, policy: PricingPolicy, add: (id: string, size: Size) => void}) {
  const [filters, set] = useState(initial)
  const [id, select] = useState('')
  const [size, choose] = useState<Size>('Regular')
  const results = menu.search(filters, policy)
  const detail = id ? menu.details(id, policy, size) : null

  return <>
    <div className="controls">
      <Search value={filters.query} placeholder="Search dishes or ingredients" change={query => set({ ...filters, query })} />
      <div className="checks">
        <button aria-pressed={filters.vegetarian} onClick={() => set({ ...filters, vegetarian: !filters.vegetarian })}>
          <IonIcon icon={leafOutline} />Vegetarian</button>
        <button aria-pressed={filters.available} onClick={() => set({ ...filters, available: !filters.available })}>
          <IonIcon icon={checkmark} />In stock</button>
      </div>
    </div>
    <div className="bar">
      <div className="chips">
        {(['All', 'Meals', 'Drinks', 'Combos'] as const).map(category =>
          <button key={category} aria-pressed={filters.category === category}
            onClick={() => set({ ...filters, category })}>{category}</button>)}
      </div>
      <small aria-live="polite">{results.length} {results.length === 1 ? 'item' : 'items'}</small>
    </div>
    <div className="grid">
      {results.map(({ item, available, price: total }) => <button className="card" key={item.id}
        onClick={() => { choose('Regular'); select(item.id) }}>
        <div className="photo"><img src={item.info.image} alt="" />
          {!available && <span className="out">Unavailable</span>}</div>
        <div className="caption">
          <h2>{item.info.name}</h2>
          <p>{item.info.description}</p>
          <div className="row"><strong>{price(total.kurus)}</strong><IonIcon icon={arrowForward} /></div>
        </div>
      </button>)}
    </div>
    {!results.length && <Empty clear={() => set(initial)} />}
    {detail && <Sheet title={detail.item.info.name} dismiss={() => select('')}>
      <img className="hero" src={detail.item.info.image} alt="" />
      <div className="pad">
        <div className="row"><small>{detail.item.category} · {policy.name}</small>
          <span className={'badge' + (detail.available ? '' : ' warn')}>{detail.available ? 'In stock' : 'Unavailable'}</span></div>
        <div className="row"><h2>{detail.item.info.name}</h2><strong>{price(detail.price.kurus)}</strong></div>
        <p>{detail.item.info.description}</p>
        {detail.item.sizes.length > 1 && <div className="segments">
          {detail.item.sizes.map(s => <button key={s} aria-pressed={size === s} onClick={() => choose(s)}>{s}</button>)}
        </div>}
        <h3>Ingredients</h3>
        <div className="recipe legend"><span>Ingredient</span><span>Needed</span><span>In stock</span></div>
        {detail.recipe.map(({ ingredient, required, enough }) =>
          <div className="recipe" key={ingredient.id}><span>{ingredient.name}</span>
            <span>{required.amount} {required.unit}</span>
            <span className={enough ? '' : 'negative'}>{ingredient.stock.amount} {ingredient.stock.unit}</span></div>)}
        {!detail.available && <div className="feedback error">Not enough {detail.recipe.filter(r => !r.enough)
          .map(r => r.ingredient.name.toLowerCase()).join(', ')} for this serving.</div>}
        <IonButton expand="block" disabled={!detail.available} onClick={() => { select(''); add(id, size) }}>
          Add to order · {price(detail.price.kurus)}
        </IonButton>
      </div>
    </Sheet>}
  </>
}
