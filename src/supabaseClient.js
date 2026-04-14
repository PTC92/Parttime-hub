import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://ucdidknytlzuoaytkimd.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVjZGlka255dGx6dW9heXRraW1kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NjYzNzQsImV4cCI6MjA5MTE0MjM3NH0.mhYD1T9uG2lF9vTISpHkAZE4ajoZPz9Yw1zo8IDobtg'
)
