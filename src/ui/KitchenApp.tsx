import { useEffect, useRef, useState } from 'react'
import { IonContent, IonHeader, IonIcon, IonPage } from '@ionic/react'
import { albumsOutline, chevronDown, leaf, restaurantOutline, storefrontOutline, receiptOutline, layersOutline, gridOutline } from 'ionicons/icons'
import type { MenuService, StockService } from '../application/kitchen'
import type { Operations } from '../application/operations'
import type { PricingPolicy } from '../domain/menu'
import type { Choice } from '../domain/orders'
import { Menu } from './Menu'
import { Stock } from './Stock'
import { Orders, Prep, Overview } from './Service'

interface Props { menu: MenuService, inventory: StockService, policies: PricingPolicy[], operations: Operations }
const sections = [
  ['Menu', 'Our menu', restaurantOutline], ['Stock', 'Kitchen stock', albumsOutline],
  ['Orders', 'Orders', receiptOutline], ['Prep', 'Prep batches', layersOutline], ['Overview', 'Overview', gridOutline],
] as const
type Tab = typeof sections[number][0]

export function KitchenApp({ menu, inventory, policies, operations }: Props) {
  const [tab, setTab] = useState<Tab>('Menu')
  const [cart, edit] = useState<Choice[]>([])
  const [policyIndex, setPolicyIndex] = useState(0)
  const [, refresh] = useState(0)
  const changed = () => refresh(n => n + 1)
  const content = useRef<HTMLIonContentElement>(null)
  const low = inventory.list().filter(row => row.low).length
  const policy = policies[policyIndex]!
  useEffect(() => {
    if (tab === 'Menu' || tab === 'Stock') return
    const timer = window.setInterval(() => refresh(n => n + 1), 10000)
    return () => window.clearInterval(timer)
  }, [tab])
  function go(next: Tab) {
    setTab(next)
    void content.current?.scrollToTop()
  }
  return <IonPage>
    <IonHeader className="ion-no-border">
      <div className="mast">
        <div className="brand"><span><IonIcon icon={leaf} /></span>Bahçe <em>Kitchen</em></div>
        <nav aria-label="Kitchen sections">
          {sections.map(([label, title, icon]) => {
            const count = label === 'Stock' ? low : label === 'Orders' ? cart.reduce((n, c) => n + c.count, 0) : 0
            return <button key={label} aria-label={label === 'Stock' ? title : label}
              aria-pressed={tab === label} onClick={() => go(label)}>
              <IonIcon icon={icon} />{label}{count > 0 && <b>{count}</b>}</button>
          })}
        </nav>
        <div className="location"><IonIcon icon={storefrontOutline} />Sapanca</div>
      </div>
    </IonHeader>
    <IonContent ref={content}>
      <main>
        <div className="intro">
          <h1>{sections.find(row => row[0] === tab)![1]}</h1>
          {(tab === 'Menu' || tab === 'Orders') && <label className="policy">Pricing
            <span><select aria-label="Pricing policy" value={policyIndex}
              onChange={event => setPolicyIndex(Number(event.target.value))}>
              {policies.map((p, i) => <option key={p.name} value={i}>{p.name}</option>)}
            </select><IonIcon icon={chevronDown} /></span>
          </label>}
        </div>
        {tab === 'Stock' && <Stock inventory={inventory} changed={changed} />}
        {tab === 'Menu' && <Menu menu={menu} policy={policy} add={(id, size) => {
          const index = cart.findIndex(c => c.id === id && c.size === size)
          edit(index < 0 ? [...cart, {id, size, count: 1}] :
            cart.map((c, i) => i === index ? {...c, count: c.count + 1} : c))
          go('Orders')
        }} />}
        {tab === 'Orders' && <Orders {...{ operations, cart, edit, policy, changed }} browse={() => go('Menu')} />}
        {tab === 'Prep' && <Prep {...{ operations, changed }} />}
        {tab === 'Overview' && <Overview operations={operations} stock={() => go('Stock')} />}
      </main>
    </IonContent>
  </IonPage>
}
