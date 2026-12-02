import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { COORDINATOR_REGION_MAP } from '../constants/regions'
import { useRegistrations } from '../hooks/useRegistrations'
import { useEvents } from '../hooks/useEvents'
import { usePayLog } from '../hooks/usePayLog'
import { useUnreadMessages } from '../hooks/useUnreadMessages'
import RegistrationsTab from './tabs/RegistrationsTab'
import BenchTab from './tabs/BenchTab'
import EventsTab from './tabs/EventsTab'
import PayTrackerTab from './tabs/PayTrackerTab'
import CallScriptTab from './tabs/CallScriptTab'
import s from './HubPage.module.css'

const TABS = ['registrations', 'bench', 'events', 'script', 'pay']
const TAB_LABELS = { registrations: 'Registrations', bench: 'Bench', events: 'Events', pay: 'Pay tracker', script: '📞 Call Script' }

export default function HubPage() {
  const { signOut, session } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'registrations')
  const initialRegion = searchParams.get('region') || ''

  function switchTab(tab) {
    setActiveTab(tab)
    setSearchParams(prev => { prev.set('tab', tab); return prev }, { replace: true })
  }
  const coordEmail = session?.user?.email || ''
  const coordRegion = COORDINATOR_REGION_MAP[coordEmail] || null // null = admin, sees all
  const registrations = useRegistrations()
  const events = useEvents()
  const payLog = usePayLog()
  const { unreadByRecipient, totalUnread, markRead } = useUnreadMessages()

  const pendingCount = registrations.filter(r => r.status === 'pending').length

  // Only count unread messages from people currently on the bench
  const benchNames = new Set(
    registrations
      .filter(r => r.status === 'accepted')
      .map(r => `${r.fname} ${r.lname}`)
  )
  const benchUnread = Object.fromEntries(
    Object.entries(unreadByRecipient).filter(([name]) => benchNames.has(name))
  )
  const benchUnreadPeopleCount = Object.keys(benchUnread).length

  return (
    <div className={s.wrap} style={{ minHeight: '100vh' }}>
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
            onClick={() => switchTab(tab)}
          >
            {TAB_LABELS[tab]}
            {tab === 'registrations' && pendingCount > 0 && (
              <span className={`${s.tabCount} ${activeTab === tab ? s.tabCountActive : ''}`}>
                {pendingCount}
              </span>
            )}
            {tab === 'bench' && benchUnreadPeopleCount > 0 && (
              <span
                className={`${s.tabCount} ${activeTab === tab ? s.tabCountActive : ''}`}
                title={`${benchUnreadPeopleCount} staff member${benchUnreadPeopleCount !== 1 ? 's' : ''} with unread messages`}
                onClick={e => { e.stopPropagation(); switchTab('bench') }}
              >
                {benchUnreadPeopleCount}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === 'registrations' && (
        <RegistrationsTab registrations={registrations} coordRegion={coordRegion} />
      )}
      {activeTab === 'bench' && (
        <BenchTab registrations={registrations} events={events} unreadByRecipient={unreadByRecipient} markRead={markRead} initialRegion={initialRegion} coordRegion={coordRegion} onGoToEvents={() => switchTab('events')} />
      )}
      {activeTab === 'events' && (
        <EventsTab events={events} coordRegion={coordRegion} />
      )}
      {activeTab === 'pay' && (
        <PayTrackerTab payLog={payLog} registrations={registrations} events={events} coordRegion={coordRegion} />
      )}
      {activeTab === 'script' && (
        <CallScriptTab />
      )}
    </div>
  )
}
