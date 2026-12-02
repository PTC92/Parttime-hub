import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export function useRegistrations() {
  const [registrations, setRegistrations] = useState([])

  useEffect(() => {
    supabase
      .from('registrations')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setRegistrations(data)
      })

    function refetch() {
      supabase
        .from('registrations')
        .select('*')
        .order('created_at', { ascending: false })
        .then(({ data }) => { if (data) setRegistrations(data) })
    }

    const channel = supabase
      .channel('registrations-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setRegistrations(prev => [payload.new, ...prev])
        } else if (payload.eventType === 'UPDATE') {
          setRegistrations(prev => prev.map(r => r.id === payload.new.id ? payload.new : r))
        } else if (payload.eventType === 'DELETE') {
          // Full refetch on delete — more reliable than relying on payload.old
          refetch()
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  return registrations
}
