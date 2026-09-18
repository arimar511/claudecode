import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { StudyWorkspace } from '@/components/study/StudyWorkspace'

export default async function StudySetPage({ params }: { params: { setId: string } }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  return <StudyWorkspace userId={user.id} setId={params.setId} />
}
