import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useRegistrations } from '../hooks/useRegistrations'
import { useEvents } from '../hooks/useEvents'
import { usePayLog } from '../hooks/usePayLog'
import RegistrationsTab from './tabs/RegistrationsTab'
import BenchTab from './tabs/BenchTab'
import EventsTab from './tabs/EventsTab'
import PayTrackerTab from './tabs/PayTrackerTab'
import s from './HubPage.module.css'

const TABS = ['registrations', 'bench', 'events', 'pay']
const TAB_LABELS = { registrations: 'Registrations', bench: 'Bench', events: 'Events', pay: 'Pay tracker' }

export default function HubPage() {
  const { signOut } = useAuth()
  const [activeTab, setActiveTab] = useState('registrations')
  const registrations = useRegistrations()
  const events = useEvents()
  const payLog = usePayLog()

  const pendingCount = registrations.filter(r => r.status === 'pending').length

  return (
    <div className={s.wrap} style={{ background: 'var(--hub-bg)', minHeight: '100vh' }}>
      <div className={s.logoStrip}>
        <div className={s.logo}><span className={s.logoDot} />SIDELINESWAP</div>
        <span className={s.hubBadge}>Coordinator Hub</span>
        <div className={s.liveIndicator}>
          <span className={s.liveDot} />Live
        </div>
        <button className={s.logoutBtn} onClick={signOut}>Log out</button>
      </div>

      <div className={s.tabRow}>
        {TABS.map(tab => (
          <button
            key={tab}
            className={`${s.tab} ${activeTab === tab ? s.tabActive : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {TAB_LABELS[tab]}
            {tab === 'registrations' && (
              <span className={`${s.tabCount} ${activeTab === tab ? s.tabCountActive : ''}`}>
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === 'registrations' && (
        <RegistrationsTab registrations={registrations} />
      )}
      {activeTab === 'bench' && (
        <BenchTab registrations={registrations} events={events} />
      )}
      {activeTab === 'events' && (
        <EventsTab events={events} />
      )}
      {activeTab === 'pay' && (
        <PayTrackerTab payLog={payLog} registrations={registrations} events={events} />
      )}
    </div>
  )
}
