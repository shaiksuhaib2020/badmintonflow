import { redirect } from 'next/navigation'
import { readAcademyAccess } from '@/lib/supabase/auth-context'
import { createClient } from '@/lib/supabase/server'

export default async function AcademyAccessPage() {
  const { user, session } = await readAcademyAccess()
  if (!user) redirect('/login')
  if (session) redirect('/dashboard')

  async function signOut() {
    'use server'
    const supabase = await createClient()
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) throw new Error('Could not sign out', { cause: error })
    redirect('/login')
  }

  return (
    <main className="min-h-screen bg-so-bg flex items-center justify-center px-4">
      <section className="w-full max-w-md rounded-2xl border border-so-border bg-so-card p-8">
        <h1 className="text-lg font-semibold text-so-text">Academy access pending</h1>
        <p className="mt-3 text-sm text-so-muted">
          You’re signed in as {user.email || user.phone || 'a staff user'}. Ask your administrator
          to activate your academy membership, then check again.
        </p>
        <div className="mt-6 flex items-center gap-5 text-sm">
          <a href="/academy-access" className="font-semibold text-so-accent">Check again</a>
          <form action={signOut}><button type="submit">Sign out</button></form>
        </div>
      </section>
    </main>
  )
}
