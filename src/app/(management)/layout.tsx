import { getServerSession } from '@/lib/supabase/auth-context'
import Sidebar from '@/app/(management)/_components/Sidebar'
import TopBar from '@/app/(management)/_components/TopBar'

export default async function ManagementLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user } = await getServerSession()

  return (
    <div className="flex h-screen overflow-hidden bg-so-bg">
      <Sidebar userEmail={user.email ?? ''} />
      <main className="flex-1 overflow-y-auto bg-so-bg">
        <div className="max-w-7xl mx-auto px-8 py-8">
          <TopBar />
          {children}
        </div>
      </main>
    </div>
  )
}
