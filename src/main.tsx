import { createRoot } from 'react-dom/client'
import { IonApp, setupIonicReact } from '@ionic/react'
import '@ionic/react/css/core.css'
import '@ionic/react/css/normalize.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'
import { KitchenApp } from './ui/KitchenApp'
import { createKitchen } from './infrastructure/kitchen'
import './ui/style.css'

setupIonicReact({ mode: 'ios' })

function launch() {
  try {
    const kitchen = createKitchen(window.localStorage)
    kitchen.operations.overview()
    kitchen.operations.batches()
    kitchen.menu.search({ query: '', category: 'All', vegetarian: false, available: false }, kitchen.policies[0]!)
    return <KitchenApp {...kitchen} />
  } catch {
    return <section className="fallback"><h1>Kitchen unavailable</h1>
      <p>Check that browser storage is enabled and the saved data is readable. No reset was attempted.</p>
      <button onClick={() => location.reload()}>Try again</button></section>
  }
}
createRoot(document.getElementById('root')!).render(<IonApp>{launch()}</IonApp>)
