import { useState, type FormEvent } from 'react'
import { IonButton, IonIcon } from '@ionic/react'
import { chevronForward, alertCircleOutline } from 'ionicons/icons'
import type { StockService } from '../application/kitchen'
import { movements, type Movement, type Ingredient } from '../domain/stock'
import { DomainError } from '../domain/values'
import { Empty, Search, Sheet } from './Common'

interface Props { inventory: StockService, changed: () => void }
function Status({ item }: {item: Ingredient}) {
  return <span className={'badge' + (item.low ? ' warn' : '')}>{item.low ? 'Low stock' : 'In stock'}</span>
}

export function Stock({ inventory, changed }: Props) {
  const [query, search] = useState('')
  const [low, filter] = useState(false)
  const [id, select] = useState('')
  const rows = inventory.list()
  const visible = rows.filter(item => (!low || item.low) && item.name.toLowerCase().includes(query.toLowerCase().trim()))
  return <>
    <div className="controls">
      <Search value={query} change={search} placeholder="Search ingredients" />
      <div className="checks"><button aria-pressed={low} onClick={() => filter(!low)}>
        <IonIcon icon={alertCircleOutline} />Low stock ({rows.filter(i => i.low).length})</button></div>
    </div>
    <div className="bar"><p>Select an ingredient to record a change or review its history.</p>
      <small>{visible.length} of {rows.length}</small></div>
    {visible.length ? <div className="table">
      <div className="stockrow legend"><span>Ingredient</span><span>On hand</span><span className="threshold">Low at</span><span>Status</span></div>
      {visible.map(item => <button key={item.id} className="stockrow" onClick={() => select(item.id)}>
        <b>{item.name}</b><span>{item.stock.amount} {item.stock.unit}</span>
        <span className="threshold">{item.threshold} {item.stock.unit}</span><Status item={item} /><IonIcon icon={chevronForward} />
      </button>)}
    </div> : <Empty clear={() => { search(''); filter(false) }} />}
    {id && <Ledger inventory={inventory} changed={changed} id={id} close={() => select('')} />}
  </>
}

function Ledger({ inventory, changed, id, close }: Props & {id: string, close: () => void}) {
  const [kind, pick] = useState<Movement>('Restock')
  const [amount, edit] = useState('')
  const [note, write] = useState('')
  const [feedback, notify] = useState<{ error: boolean, text: string }>()
  const item = inventory.find(id)
  const unit = item.stock.unit
  function submit(event: FormEvent) {
    event.preventDefault()
    try {
      const updated = inventory.record(id, kind, Number(amount), note)
      notify({ error: false, text: kind + ' saved. New balance: ' + updated.stock.amount + ' ' + unit + '.' })
      edit('')
      write('')
      changed()
    } catch (error) {
      notify({ error: true, text: error instanceof DomainError ? error.message : 'Could not save. Check browser storage.' })
    }
  }
  return <Sheet title={item.name} dismiss={close}>
    <div className="pad ledger">
      <small>Kitchen stock</small>
      <h2>{item.name}</h2>
      <div className="balance row"><div><strong>{item.stock.amount} {unit}</strong>
        <p>Low at {item.threshold} {unit} or less</p></div><Status item={item} /></div>
      <form onSubmit={submit} noValidate>
        <h3>Record a change</h3>
        <div className="segments">{movements.map(m => <button type="button" key={m} aria-pressed={kind === m}
          onClick={() => { pick(m); notify(undefined) }}>{m}</button>)}</div>
        <label>Amount ({unit})
          <input type="number" inputMode="numeric" min="1" step="1" value={amount} placeholder="Enter amount"
            onChange={event => { edit(event.target.value); notify(undefined) }} /></label>
        <label>Note (optional)
          <input maxLength={120} placeholder="Reason for change" value={note}
            onChange={event => write(event.target.value)} /></label>
        <IonButton expand="block" type="submit">Save {kind.toLowerCase()}</IonButton>
        {feedback && <div role="status" className={'feedback' + (feedback.error ? ' error' : '')}>{feedback.text}</div>}
      </form>
      <h3>History ({item.history.length})</h3>
      {!item.history.length && <p>No changes recorded yet.</p>}
      {[...item.history].reverse().map((entry, i) => <div className="entry" key={item.history.length - i}>
        <div className="row"><b>{entry.kind}</b>
          <b className={entry.kind === 'Restock' ? '' : 'negative'}>{entry.kind === 'Restock' ? '+' : '−'}{entry.amount} {unit}</b></div>
        <div className="row"><small>{new Date(entry.at).toLocaleString('en-GB')}</small><small>Balance {entry.balance} {unit}</small></div>
        {entry.note && <p>{entry.note}</p>}
      </div>)}
    </div>
  </Sheet>
}
