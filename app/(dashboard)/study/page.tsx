import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { StudyLibrary } from '@/components/study/StudyLibrary'

export default async function StudyPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return <StudyLibrary userId={user.id} />
}
