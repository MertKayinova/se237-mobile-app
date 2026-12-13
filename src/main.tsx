import { createRoot } from 'react-dom/client'
import { IonApp, IonContent, IonPage, setupIonicReact } from '@ionic/react'
import '@ionic/react/css/core.css'
import '@ionic/react/css/normalize.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'

setupIonicReact({ mode: 'ios' })
createRoot(document.getElementById('root')!).render(
  <IonApp>
    <IonPage><IonContent className="ion-padding"><h1>Bahçe Kitchen</h1></IonContent></IonPage>
  </IonApp>
)
