import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabaseClient'

export function useMessages(recipient) {
  const [messages, setMessages] = useState([])

  const fetchMessages = useCallback(() => {
    if (!recipient) return
    supabase
      .from('messages')
      .select('*')
      .eq('recipient', recipient)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setMessages(data)
      })
  }, [recipient])

  useEffect(() => {
    fetchMessages()

    if (!recipient) return

    const channel = supabase
      .channel(`messages-${recipient}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        if (payload.new.recipient === recipient) {
          setMessages(prev => [...prev, payload.new])
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [recipient, fetchMessages])

  return messages
}
