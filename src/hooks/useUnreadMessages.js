import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

// Returns { unreadByRecipient, totalUnread, markRead }
// unreadByRecipient: { "Jane Doe": 2, ... }
// totalUnread: total count across all staff
// markRead(name): call when opening a chat

export function useUnreadMessages() {
  const [allMessages, setAllMessages] = useState([])
  const [lastRead, setLastRead] = useState(() => {
    try { return JSON.parse(localStorage.getItem('hub_last_read') || '{}') } catch { return {} }
  })

  useEffect(() => {
    // Fetch all applicant-sent messages (from_coord = false)
    supabase
      .from('messages')
      .select('id, recipient, from_coord, created_at')
      .eq('from_coord', false)
      .order('created_at', { ascending: true })
      .then(({ data }) => { if (data) setAllMessages(data) })

    // Real-time: new applicant messages
    const channel = supabase
      .channel('unread-messages')
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
        filter: 'from_coord=eq.false',
      }, (payload) => {
        setAllMessages(prev => [...prev, payload.new])
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  function markRead(recipientName) {
    const updated = { ...lastRead, [recipientName]: new Date().toISOString() }
    setLastRead(updated)
    localStorage.setItem('hub_last_read', JSON.stringify(updated))
  }

  const unreadByRecipient = {}
  for (const msg of allMessages) {
    const lastReadTime = lastRead[msg.recipient]
    const isUnread = !lastReadTime || new Date(msg.created_at) > new Date(lastReadTime)
    if (isUnread) {
      unreadByRecipient[msg.recipient] = (unreadByRecipient[msg.recipient] || 0) + 1
    }
  }

  const totalUnread = Object.values(unreadByRecipient).reduce((a, b) => a + b, 0)

  return { unreadByRecipient, totalUnread, markRead }
}
