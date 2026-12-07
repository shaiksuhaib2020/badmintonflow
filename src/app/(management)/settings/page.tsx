import AcademySection from './_components/AcademySection'
import StaffSection from './_components/StaffSection'
import PermissionsMatrix from './_components/PermissionsMatrix'
import CommunicationsSection from './_components/CommunicationsSection'
import EventsSection from './_components/EventsSection'
import CustomCategoriesSection from './_components/CustomCategoriesSection'
import { canManageCategories } from '@/lib/categories'
import { readCustomCategories } from '@/lib/queries/categories'
import { getServerSession } from '@/lib/supabase/auth-context'

export default async function SettingsPage() {
  const session = await getServerSession()
  const categories = canManageCategories(session.role)
    ? await Promise.all([readCustomCategories(session, 'expense', true), readCustomCategories(session, 'inventory', true)])
    : null

  return (
    <div className="max-w-4xl mx-auto pb-16 space-y-10">
      <div>
        <h1 className="text-2xl font-bold text-so-text">Settings</h1>
        <p className="text-so-muted text-sm mt-1">Manage your academy, branches, staff and configuration</p>
      </div>
      <AcademySection />
      <StaffSection />
      <PermissionsMatrix />
      {categories && <>
        <CustomCategoriesSection title="Expense Custom Categories" kind="expense" categories={categories[0]} />
        <CustomCategoriesSection title="Inventory Custom Categories" kind="inventory" categories={categories[1]} />
      </>}
      <CommunicationsSection />
      <EventsSection />
    </div>
  )
}
