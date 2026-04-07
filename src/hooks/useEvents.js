import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export function useEvents() {
  const [events, setEvents] = useState([])

  useEffect(() => {
    supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setEvents(data)
      })

    const channel = supabase
      .channel('events-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setEvents(prev => [...prev, payload.new])
        } else if (payload.eventType === 'UPDATE') {
          setEvents(prev => prev.map(e => e.id === payload.new.id ? payload.new : e))
        } else if (payload.eventType === 'DELETE') {
          setEvents(prev => prev.filter(e => e.id !== payload.old.id))
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  return events
}
