import { IonButton, IonIcon, IonModal } from '@ionic/react'
import { close, searchOutline } from 'ionicons/icons'
import type { ReactNode } from 'react'

export function Search({ value, placeholder, change }: {value: string, placeholder: string, change: (value: string) => void}) {
  return <label className="search">
    <IonIcon icon={searchOutline} />
    <input type="search" aria-label={placeholder} placeholder={placeholder}
      value={value} onChange={e => change(e.target.value)} />
  </label>
}

export function Empty({ clear }: {clear: () => void}) {
  return <div className="empty" role="status">
    <IonIcon icon={searchOutline} />
    <h2>No matches</h2><p>Try a different name or clear the filters.</p>
    <IonButton onClick={clear}>Clear filters</IonButton>
  </div>
}

export function Sheet({ title, dismiss, children }: {title: string, dismiss: () => void, children: ReactNode}) {
  return <IonModal isOpen onDidDismiss={dismiss} aria-label={title}>
    <div className="sheet">
      <button aria-label="Close" className="close" onClick={dismiss}><IonIcon icon={close} /></button>
      {children}
    </div>
  </IonModal>
}
