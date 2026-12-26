import { useState } from 'react'
import { IonButton } from '@ionic/react'
import type { Operations } from '../application/operations'
import type { PricingPolicy } from '../domain/menu'
import { holdMinutes, type Choice, type Status } from '../domain/orders'
import { DomainError } from '../domain/values'
import { price } from './Menu'

type Props = { operations: Operations, changed: () => void }
const time = (at: string | number) => new Date(at).toLocaleString('en-GB', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit', second:'2-digit' })
const verbs: Partial<Record<Status,string>> = {
  Preparing: 'Start prep', Ready: 'Mark ready', Completed: 'Complete', Cancelled: 'Cancel order', Expired: 'Release expired hold',
}

function useAction(changed: () => void) {
  const [note, set] = useState({ error: false, text: '' })
  function run(work: () => string) {
    try { set({ error: false, text: work() }) }
    catch (error) {
      set({ error: true, text: error instanceof DomainError ? error.message : 'Save failed. Check device storage and retry.' })
    }
    changed()
  }
  const feedback = note.text && <div role="status" className={'notice feedback' + (note.error ? ' error' : '')}>{note.text}</div>
  return { run, feedback, clear: () => set({ error: false, text: '' }) }
}

export function Orders({ operations, changed, cart, edit, policy, browse }: Props & {
  cart: Choice[], edit: (lines: Choice[]) => void, policy: PricingPolicy, browse: () => void
}) {
  const { run, feedback, clear } = useAction(changed)
  const quote = operations.quote(cart, policy)
  const tickets = operations.tickets()
  function adjust(index: number, delta: number) {
    clear()
    edit(cart.map((line, i) => i === index ? {...line, count: line.count + delta} : line).filter(l => l.count > 0))
  }
  return <>
    {feedback}
    <div className="workbench">
      <section className="panel">
        <div className="row"><h2>New order</h2><button className="link" onClick={browse}>+ Menu</button></div>
        {!cart.length && <p>Choose a dish or drink from the menu to start.</p>}
        {quote.lines.map(({ choice, total, label }, i) => <div className="ticketline" key={i}>
          <div><b>{label}</b><small>{choice.size} · {price(total.kurus)}</small></div>
          <div className="stepper">
            <button aria-label={'Remove one ' + label} onClick={() => adjust(i,-1)}>−</button>
            <b>{choice.count}</b><button aria-label={'Add one ' + label} onClick={() => adjust(i,1)}>+</button>
          </div>
        </div>)}
        {!!cart.length && <>
          <div className="row bill"><b>Total</b><strong>{price(quote.total.kurus)}</strong></div>
          <IonButton expand="block" onClick={() => run(() => {
            const order = operations.place(cart, policy)
            edit([])
            return order.id + ' placed · ' + price(order.total.kurus)
          })}>Place order</IonButton>
        </>}
        <p>Stock is held for {holdMinutes} minutes. Start preparation or cancel before the hold expires. Release overdue holds here to return stock.</p>
      </section>
      <section className="stack">
        <h2>Tickets · {tickets.length}</h2>
        {!tickets.length && <div className="panel"><p>Placed orders and their status changes will appear here.</p></div>}
        {tickets.map(({order, actions}) => <article key={order.id} className="panel">
          <div className="row"><b>{order.id}</b><span className={'badge' + (actions.includes('Expired') ? ' warn' : '')}>
            {actions.includes('Expired') ? 'Hold overdue' : order.status}</span></div>
          {order.lines.map((l,i) => <div key={i} className="row line"><span>{l.choice.count} × {l.label} · {l.choice.size}</span>
            <b>{price(l.total.kurus)}</b></div>)}
          <div className="row bill"><small>{order.pricing}</small><strong>{price(order.total.kurus)}</strong></div>
          {order.status === 'Placed' && <small>Hold until {time(order.deadline)}</small>}
          <details><summary>History ({order.history.length})</summary>
            {order.history.map(e => <div key={e.status} className="row"><small>{e.status}</small><small>{time(e.at)}</small></div>)}
          </details>
          <div className="actions">{actions.map(next => <IonButton key={next} fill={next === 'Cancelled' ? 'outline' : 'solid'}
            onClick={() => run(() => {
              const updated = operations.change(order.id, next)
              return updated.id + ' · ' + updated.status
            })}>{verbs[next]}</IonButton>)}</div>
        </article>)}
      </section>
    </div>
  </>
}

export function Prep({operations, changed}: Props) {
  const {run, feedback, clear} = useAction(changed)
  const [selected, pick] = useState<string[]>([])
  const tickets = operations.tickets()
  const waiting = tickets.filter(t => t.order.status === 'Placed')
  const batches = operations.batches()
  return <>
    {feedback}
    <div className="workbench">
      <section className="panel"><h2>Start together</h2>
        <p>Choose at least two placed orders. If any ticket fails, the entire batch stays unchanged.</p>
        {!waiting.length && <p>No orders waiting for prep.</p>}
        {waiting.map(({order,actions}) => <label className="batchpick" key={order.id}>
          <input type="checkbox" checked={selected.includes(order.id)}
            onChange={e => {
              clear()
              pick(e.target.checked ? [...selected, order.id] : selected.filter(id => id !== order.id))
            }} />
          <span><b>{order.id}</b><small>{order.lines.map(l => l.choice.count + ' × ' + l.label + ' · ' + l.choice.size).join(', ')}</small>
            <small>{actions.includes('Expired') ? 'Overdue · release in Orders' : 'Hold until ' + time(order.deadline)}</small></span>
        </label>)}
        <IonButton expand="block" onClick={() => run(() => {
          const saved = operations.prepare(selected)
          pick([])
          return 'Batch ' + saved.id + ' started · ' + saved.tickets.length + ' orders'
        })}>Start batch ({selected.length})</IonButton>
      </section>
      <section className="stack"><h2>Batch history</h2>
        {!batches.length && <div className="panel"><p>No batches yet. Individual orders can also be started from Orders.</p></div>}
        {batches.map(b => <article className="panel" key={b.id}>
          <div className="row"><b>{b.id}</b><span className="badge">{b.tickets.length} orders</span></div>
          <p>{time(b.at)}</p>
          {b.tickets.map(id => <div className="row line" key={id}><b>{id}</b>
            <small>{tickets.find(t => t.order.id === id)?.order.status}</small></div>)}
        </article>)}
      </section>
    </div>
  </>
}

export function Overview({operations,stock}: Pick<Props,'operations'> & {stock: () => void}) {
  const data = operations.overview()
  return <>
    <section className="totals">
      <div><small>Completed sales · all time</small><h2>{price(data.revenue.kurus)}</h2></div>
      <div><small>Completed</small><strong>{data.completed}</strong></div>
      <div><small>Active orders</small><strong>{data.active}</strong></div>
      <div><small>Prep batches</small><strong>{data.batches}</strong></div>
    </section>
    {data.expiredHolds > 0 && <p className="feedback error">Release {data.expiredHolds} overdue hold(s) in Orders.</p>}
    <div className="workbench">
      <section className="panel"><h2>Kitchen activity</h2>
        <div className="ticketline">Menu available <b>{data.available} / {data.menu}</b></div>
        <div className="ticketline">Ingredients <b>{data.ingredients}</b></div>
        <div className="ticketline">Stock movements <b>{data.movements}</b></div>
      </section>
      <section className="panel"><div className="row"><h2>Low stock · {data.low.length}</h2>
        <button className="link" onClick={stock}>View stock</button></div>
        {!data.low.length && <p>All ingredients are above their thresholds.</p>}
        {data.low.map(i => <div className="ticketline" key={i.id}><b>{i.name}</b>
          <span className="badge warn">{i.stock.amount} {i.stock.unit}</span></div>)}
      </section>
    </div>
  </>
}
