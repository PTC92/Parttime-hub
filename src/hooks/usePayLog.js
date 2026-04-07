import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'

export function usePayLog() {
  const [payLog, setPayLog] = useState([])

  useEffect(() => {
    supabase
      .from('pay_log')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setPayLog(data)
      })

    const channel = supabase
      .channel('paylog-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pay_log' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setPayLog(prev => [payload.new, ...prev])
        } else if (payload.eventType === 'DELETE') {
          setPayLog(prev => prev.filter(p => p.id !== payload.old.id))
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  return payLog
}
