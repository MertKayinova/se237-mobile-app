import { useRef, useState } from 'react'
import { IonContent, IonHeader, IonIcon, IonPage } from '@ionic/react'
import { albumsOutline, chevronDown, leaf, restaurantOutline, storefrontOutline } from 'ionicons/icons'
import type { MenuService, StockService } from '../application/kitchen'
import type { PricingPolicy } from '../domain/menu'
import { Menu } from './Menu'
import { Stock } from './Stock'

interface Props { menu: MenuService, inventory: StockService, policies: PricingPolicy[] }

export function KitchenApp({ menu, inventory, policies }: Props) {
  const [onStock, setOnStock] = useState(false)
  const [policyIndex, setPolicyIndex] = useState(0)
  const [, refresh] = useState(0)
  const content = useRef<HTMLIonContentElement>(null)
  const low = inventory.list().filter(row => row.low).length
  function switchTab(stock: boolean) {
    setOnStock(stock)
    void content.current?.scrollToTop()
  }
  return <IonPage>
    <IonHeader className="ion-no-border">
      <div className="mast">
        <div className="brand"><span><IonIcon icon={leaf} /></span>Bahçe <em>Kitchen</em></div>
        <nav aria-label="Kitchen sections">
          <button aria-pressed={!onStock} onClick={() => switchTab(false)}>
            <IonIcon icon={restaurantOutline} />Menu</button>
          <button aria-pressed={onStock} onClick={() => switchTab(true)}>
            <IonIcon icon={albumsOutline} />Kitchen stock{low > 0 && <b aria-label={low + ' low stock'}>{low}</b>}</button>
        </nav>
        <div className="location"><IonIcon icon={storefrontOutline} />Sapanca</div>
      </div>
    </IonHeader>
    <IonContent ref={content}>
      <main>
        <div className="intro">
          <h1>{onStock ? 'Kitchen stock' : 'Our menu'}</h1>
          {!onStock && <label className="policy">Pricing
            <span><select aria-label="Pricing policy" value={policyIndex}
              onChange={event => setPolicyIndex(Number(event.target.value))}>
              {policies.map((p, i) => <option key={p.name} value={i}>{p.name}</option>)}
            </select><IonIcon icon={chevronDown} /></span>
          </label>}
        </div>
        {onStock
          ? <Stock inventory={inventory} changed={() => refresh(n => n + 1)} />
          : <Menu menu={menu} policy={policies[policyIndex]!} />}
      </main>
    </IonContent>
  </IonPage>
}
