'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Enquiry, EnquiryStatus } from '@/lib/types/enquiries'
import { getTodayIST, formatDate } from '@/lib/utils'
import { Search, Plus, MoreVertical, ClipboardList, X, Loader2 } from 'lucide-react'
import AddEnquiryModal from '@/app/(management)/enquiries/_components/AddEnquiryModal'
import EditEnquiryModal from '@/app/(management)/enquiries/_components/EditEnquiryModal'
import EnquiryDetailsModal from '@/app/(management)/enquiries/_components/EnquiryDetailsModal'
import AddStudentModal from '@/components/students/AddStudentModal'
import { advanceEnquiryStatus, deleteEnquiry } from '@/app/(management)/enquiries/actions'
import styles from './enquiry-popovers.module.css'

interface EnquiryListProps {
  enquiries: Enquiry[]
}

const trialStatuses = {
  'not-scheduled': { label: 'Not Scheduled', action: 'Schedule a trial', color: 'bg-so-yellow-subtle text-so-yellow border-so-yellow/25' },
  scheduled: { label: 'Scheduled', action: 'Mark trial as completed', color: 'bg-so-accent/10 text-so-accent border-so-accent/25' },
  completed: { label: 'Completed', action: 'Reset trial to Not Scheduled', color: 'bg-so-emerald-subtle text-so-emerald border-so-emerald/25' },
}

export default function EnquiryList({ enquiries }: EnquiryListProps) {
  const router = useRouter()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | 'all'>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name-az'>('newest')

  const [showAddModal, setShowAddModal] = useState(false)
  const [editingEnquiry, setEditingEnquiry] = useState<Enquiry | null>(null)
  const [detailsEnquiry, setDetailsEnquiry] = useState<Enquiry | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Submitting states for server actions
  const [isDeleting, setIsDeleting] = useState(false)
  const [isAdvancing, setIsAdvancing] = useState(false)
  const [actionError, setActionError] = useState('')

  // For Enroll action — opens AddStudentModal with prefill
  const [enrollingEnquiry, setEnrollingEnquiry] = useState<Enquiry | null>(null)

  const filtered = enquiries
    .filter(e => statusFilter === 'all' || e.status === statusFilter)
    .filter(e =>
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.phone.includes(search) ||
      e.guardianName.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'newest') return b.createdAt.localeCompare(a.createdAt)
      if (sortBy === 'oldest') return a.createdAt.localeCompare(b.createdAt)
      if (sortBy === 'name-az') return a.name.localeCompare(b.name)
      return 0
    })

  const handleDelete = async () => {
    if (!deletingId) return
    setActionError('')
    setIsDeleting(true)
    try {
      await deleteEnquiry(deletingId)
      setDeletingId(null)
      router.refresh()
    } catch (err) {
      console.error('Failed to delete enquiry', err)
      setActionError('Could not delete the enquiry. Please try again.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleAdvance = async (enquiry: Enquiry, form?: HTMLFormElement) => {
    if (isAdvancing) return
    const date = form ? String(new FormData(form).get('trialDate') ?? '') : undefined
    setActionError('')
    setIsAdvancing(true)
    try {
      await advanceEnquiryStatus(enquiry.id, enquiry.status, date)
      form?.hidePopover()
      router.refresh()
    } catch (err) {
      console.error('Failed to update trial status', err)
      setActionError('Could not update the trial status. Please try again.')
      router.refresh()
    } finally {
      setIsAdvancing(false)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300 pb-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-so-text">Enquiries</h1>
          <p className="text-so-muted text-sm mt-0.5">
            {filtered.length} {filtered.length === 1 ? 'enquiry' : 'enquiries'}
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-so-accent text-white rounded-lg text-sm font-semibold hover:bg-so-accent/90 transition-colors shadow-sm w-fit"
        >
          <Plus className="w-4 h-4" /> Add Enquiry
        </button>
      </div>

      {actionError && <p role="alert" className="rounded-xl border border-so-red/20 bg-so-red-subtle px-4 py-3 text-sm text-so-red">{actionError}</p>}

      {/* Inline Delete Confirmation */}
      {deletingId && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center justify-between shadow-sm relative z-20">
          <span className="text-sm font-semibold">Delete this enquiry? This cannot be undone.</span>
          <div className="flex items-center gap-2">
            <button 
              disabled={isDeleting}
              onClick={() => setDeletingId(null)} 
              className="text-xs px-3 py-1.5 text-red-700 hover:bg-red-100 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button 
              disabled={isDeleting}
              onClick={handleDelete} 
              className="text-xs px-3 py-1.5 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition-colors shadow-sm inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isDeleting ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </div>
      )}

      {/* Search + Filter + Sort bar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-4 bg-so-card border border-so-border rounded-xl p-3 shadow-sm relative z-20">
        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-so-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, phone or guardian..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-so-surface border border-so-border rounded-lg pl-9 pr-4 py-2 text-sm text-so-text focus:outline-none focus:border-so-accent transition-colors"
          />
        </div>

        <div className="flex-1 flex flex-wrap gap-2">
          {(['all', 'not-scheduled', 'scheduled', 'completed'] as const).map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                statusFilter === status
                  ? 'bg-so-accent text-white shadow-sm'
                  : 'bg-so-surface text-so-muted border border-so-border hover:border-so-accent hover:text-so-text'
              }`}
            >
              {status.replace('-', ' ')}
            </button>
          ))}
        </div>

        <div className="w-full lg:w-48 shrink-0">
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="w-full bg-so-surface border border-so-border rounded-lg px-3 py-2 text-sm text-so-text font-medium focus:outline-none focus:border-so-accent"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name-az">Name A–Z</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-so-card border border-so-border rounded-xl overflow-visible shadow-sm">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <ClipboardList className="w-10 h-10 text-so-muted mb-4 opacity-50" strokeWidth={1.5} />
            <h3 className="text-base font-semibold text-so-text mb-1">No enquiries found</h3>
            <p className="text-sm text-so-muted mb-6 max-w-sm">
              {search || statusFilter !== 'all' 
                ? 'Try adjusting your search or filter criteria to find what you are looking for.' 
                : 'Add your first enquiry to start tracking leads and scheduling trials.'}
            </p>
            {!search && statusFilter === 'all' && (
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2 border border-so-border rounded-lg text-sm font-semibold text-so-text hover:border-so-accent hover:text-so-accent transition-colors"
              >
                <Plus className="w-4 h-4" /> Add Enquiry
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-so-border bg-so-surface/30">
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-so-muted w-[25%]">Name</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-so-muted w-[18%]">Phone</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-so-muted w-[20%]">Guardian</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-so-muted w-[22%]">Trial</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-so-muted w-[15%] text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-so-border-subtle">
                {filtered.map(enquiry => {
                  const trial = trialStatuses[enquiry.status]
                  const scheduleId = `schedule-trial-${enquiry.id}`
                  const actionId = `enquiry-actions-${enquiry.id}`
                  return (
                    <tr key={enquiry.id} className="border-b border-so-border-subtle hover:bg-so-surface/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-so-text truncate">{enquiry.name}</div>
                        <div className="text-[11px] text-so-muted mt-0.5">Added {formatDate(enquiry.createdAt)}</div>
                      </td>
                      <td className="px-4 py-3 text-so-muted font-medium">{enquiry.phone}</td>
                      <td className="px-4 py-3 text-so-muted truncate">{enquiry.guardianName}</td>

                      {/* Trial Column */}
                      <td className="px-4 py-3">
                        <button type="button" disabled={isAdvancing} title={trial.action} aria-label={`${trial.label}. ${trial.action}`}
                          popoverTarget={enquiry.status === 'not-scheduled' ? scheduleId : undefined}
                          onClick={enquiry.status === 'not-scheduled' ? undefined : () => handleAdvance(enquiry)}
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold transition-opacity hover:opacity-75 disabled:opacity-50 ${trial.color}`}>
                          <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
                          {trial.label}
                        </button>
                        {enquiry.trialDate && (
                          <p className="mt-0.5 pl-0.5 text-[11px] font-medium text-so-muted">{formatDate(enquiry.trialDate)}</p>
                        )}
                        {enquiry.status === 'not-scheduled' && (
                          <form id={scheduleId} popover="auto" aria-label="Schedule trial"
                            onSubmit={event => { event.preventDefault(); void handleAdvance(enquiry, event.currentTarget) }}
                            className={`${styles.schedule} max-w-[calc(100vw_-_1rem)] rounded-xl border border-so-border bg-so-card p-3 text-so-text shadow-lg`}>
                            <div className="flex flex-wrap items-center gap-2">
                              <input type="date" name="trialDate" aria-label="Trial date" required min={getTodayIST()}
                                className="rounded-lg border border-so-border bg-so-surface px-3 py-2 text-sm focus:border-so-accent focus:outline-none" />
                              <button type="submit" disabled={isAdvancing}
                                className="inline-flex items-center gap-1 rounded-lg bg-so-accent px-3 py-2 text-xs font-semibold text-so-accent-text shadow-sm disabled:opacity-50">
                                {isAdvancing && <Loader2 className="h-3 w-3 animate-spin" />}
                                Confirm
                              </button>
                              <button type="button" aria-label="Close trial scheduler" popoverTarget={scheduleId} popoverTargetAction="hide"
                                className="p-1 text-so-muted hover:text-so-text">
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          </form>
                        )}
                      </td>

                      {/* Action Column */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button type="button" onClick={() => setEnrollingEnquiry(enquiry)}
                            className="rounded-lg bg-so-accent px-3 py-1.5 text-xs font-semibold text-so-accent-text shadow-sm transition-opacity hover:opacity-90">
                            Enroll
                          </button>
                          <button type="button" popoverTarget={actionId} aria-label={`Actions for ${enquiry.name}`}
                            className="rounded-lg p-1.5 text-so-muted transition-colors hover:bg-so-surface">
                            <MoreVertical className="h-4 w-4" strokeWidth={1.75} />
                          </button>
                          <div id={actionId} popover="auto" className={`${styles.actions} w-36 rounded-xl border border-so-border bg-so-card py-1 shadow-lg`}>
                            <button type="button" onClick={() => setDetailsEnquiry(enquiry)} popoverTarget={actionId} popoverTargetAction="hide"
                              className="w-full px-4 py-2 text-left text-sm font-medium text-so-text hover:bg-so-surface">
                              Details
                            </button>
                            <button type="button" onClick={() => setEditingEnquiry(enquiry)} popoverTarget={actionId} popoverTargetAction="hide"
                              className="w-full px-4 py-2 text-left text-sm font-medium text-so-text hover:bg-so-surface">
                              Edit
                            </button>
                            <button type="button" onClick={() => setDeletingId(enquiry.id)} popoverTarget={actionId} popoverTargetAction="hide"
                              className="w-full border-t border-so-border/60 px-4 py-2 text-left text-sm font-medium text-so-red hover:bg-so-red-subtle">
                              Delete
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {showAddModal && (
        <AddEnquiryModal 
          onClose={() => setShowAddModal(false)} 
          onSuccess={() => { router.refresh(); setShowAddModal(false) }} 
        />
      )}
      
      {editingEnquiry && (
        <EditEnquiryModal 
          enquiry={editingEnquiry} 
          onClose={() => setEditingEnquiry(null)} 
          onSave={() => { router.refresh(); setEditingEnquiry(null) }} 
        />
      )}
      
      {detailsEnquiry && (
        <EnquiryDetailsModal 
          enquiry={detailsEnquiry} 
          onClose={() => setDetailsEnquiry(null)} 
        />
      )}
      
      {enrollingEnquiry && (
        <AddStudentModal
          onClose={() => setEnrollingEnquiry(null)}
          onSuccess={() => setEnrollingEnquiry(null)}
          enquiryId={enrollingEnquiry.id}
          prefillName={enrollingEnquiry.name}
          prefillPhone={enrollingEnquiry.phone}
          prefillGuardianName={enrollingEnquiry.guardianName}
        />
      )}
    </div>
  )
}
