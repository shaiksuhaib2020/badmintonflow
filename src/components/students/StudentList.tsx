'use client'

import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import type { Student } from '@/lib/types/students'
import type { Batch } from '@/lib/types/batches'
import { ArrowDownUp, ChevronDown, Search, UserPlus, MoreVertical, CheckCircle } from 'lucide-react'
import { formatCoachingFee, formatDate } from '@/lib/utils'

import AddStudentModal from '@/components/students/AddStudentModal'
import EditStudentModal from '@/components/students/EditStudentModal'
import DropoutConfirmModal from '@/components/students/DropoutConfirmModal'
import {
  deactivateStudent,
  activateStudent,
  dropoutStudent,
  deleteStudentPermanently,
} from '@/app/(management)/students/actions'

type TabType = 'active' | 'inactive' | 'dropout'

const compareNames = (a: Student, b: Student) => a.name.localeCompare(b.name)
const studentSorts = {
  'name-asc': { label: 'Name (A–Z)', compare: compareNames },
  'name-desc': { label: 'Name (Z–A)', compare: (a: Student, b: Student) => compareNames(b, a) },
  newest: { label: 'Enrollment date (newest)', compare: (a: Student, b: Student) => b.startDate.localeCompare(a.startDate) || compareNames(a, b) },
  oldest: { label: 'Enrollment date (oldest)', compare: (a: Student, b: Student) => a.startDate.localeCompare(b.startDate) || compareNames(a, b) },
} as const
type StudentSort = keyof typeof studentSorts

interface ActionMenuState {
  student: Student
  tab: TabType
  triggerRect: {
    top: number
    bottom: number
    left: number
    right: number
  }
}

interface StudentListProps {
  students: Student[]
  batches?: Batch[]
  batchScope?: Batch
}

export default function StudentList({ students: suppliedStudents, batches = [], batchScope }: StudentListProps) {
  const students = batchScope
    ? suppliedStudents.filter(student => student.currentBatchId === batchScope.id)
    : suppliedStudents
  const router = useRouter()
  const [actionMenu, setActionMenu] = useState<ActionMenuState | null>(null)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Close menu on Escape, outside scroll (including table overflow container), and resize
  useEffect(() => {
    if (!actionMenu) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActionMenu(null)
    }

    const handleScroll = () => {
      setActionMenu(null)
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleScroll, true)
    window.addEventListener('resize', handleScroll)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', handleScroll)
    }
  }, [actionMenu])

  const [toastMessage, setToastMessage] = useState<{ type: 'error' | 'success'; message: string } | null>(null)

  const showToast = (type: 'error' | 'success', message: string) => {
    setToastMessage({ type, message })
    setTimeout(() => setToastMessage(null), 3000)
  }

  const [activeTab, setActiveTab] = useState<TabType>('active')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortByTab, setSortByTab] = useState<Record<TabType, StudentSort>>({
    active: 'name-asc', inactive: 'name-asc', dropout: 'name-asc',
  })
  const [activeBatchFilter, setActiveBatchFilter] = useState<string>('all')
  const [showAddModal, setShowAddModal] = useState(false)
  const [reEnrollPrefill, setReEnrollPrefill] = useState<Student | null>(null)
  const [editTarget, setEditTarget] = useState<Student | null>(null)
  const [dropoutTarget, setDropoutTarget] = useState<Student | null>(null)

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [deleteHasDues, setDeleteHasDues] = useState(false)

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab)
    setActiveBatchFilter('all')
    setSearchQuery('')
    setActionMenu(null)
  }

  const handleMenuClick = (
    student: Student,
    tab: TabType,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation()
    if (actionMenu?.student.id === student.id) {
      setActionMenu(null)
    } else {
      const rect = e.currentTarget.getBoundingClientRect()
      setActionMenu({
        student,
        tab,
        triggerRect: {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          right: rect.right,
        },
      })
    }
  }

  const renderActionMenuPortal = () => {
    if (!mounted || !actionMenu || typeof document === 'undefined') return null

    const { student, tab, triggerRect } = actionMenu
    const estimatedHeight = 140
    const spaceBelow = window.innerHeight - triggerRect.bottom
    const openUpward = spaceBelow < estimatedHeight

    const rightDistance = Math.max(8, window.innerWidth - triggerRect.right)
    const topPos = openUpward ? undefined : triggerRect.bottom + 4
    const bottomPos = openUpward ? window.innerHeight - triggerRect.top + 4 : undefined

    return createPortal(
      <>
        <div
          className="fixed inset-0 z-40"
          onClick={() => setActionMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault()
            setActionMenu(null)
          }}
        />
        <div
          className="fixed z-50 w-44 bg-white border border-so-border rounded-lg shadow-lg py-1 animate-in fade-in zoom-in-95 duration-100"
          style={{
            right: `${rightDistance}px`,
            top: topPos !== undefined ? `${topPos}px` : undefined,
            bottom: bottomPos !== undefined ? `${bottomPos}px` : undefined,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {tab === 'active' && (
            <>
              <button
                onClick={() => {
                  handleDeactivate(student.id)
                  setActionMenu(null)
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-so-text hover:bg-so-surface cursor-pointer"
              >
                Move to Inactive
              </button>
              <button
                onClick={() => {
                  setDropoutTarget(student)
                  setActionMenu(null)
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-so-text hover:bg-so-surface cursor-pointer"
              >
                Move to Dropout
              </button>
              <div className="border-t border-so-border my-1" />
              <button
                onClick={() => {
                  setDeleteConfirmId(student.id)
                  setActionMenu(null)
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                Delete Permanently
              </button>
            </>
          )}

          {tab === 'inactive' && (
            <>
              <button
                onClick={() => {
                  handleActivate(student.id)
                  setActionMenu(null)
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-so-text hover:bg-so-surface cursor-pointer"
              >
                Move to Active
              </button>
              <button
                onClick={() => {
                  setDropoutTarget(student)
                  setActionMenu(null)
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-so-text hover:bg-so-surface cursor-pointer"
              >
                Move to Dropout
              </button>
              <div className="border-t border-so-border my-1" />
              <button
                onClick={() => {
                  setDeleteConfirmId(student.id)
                  setActionMenu(null)
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                Delete Permanently
              </button>
            </>
          )}

          {tab === 'dropout' && (
            <>
              <button
                onClick={() => {
                  handleActivate(student.id)
                  setActionMenu(null)
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-so-text hover:bg-so-surface cursor-pointer"
              >
                Move to Active
              </button>
              <button
                onClick={() => {
                  handleDeactivate(student.id)
                  setActionMenu(null)
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-so-text hover:bg-so-surface cursor-pointer"
              >
                Move to Inactive
              </button>
              <div className="border-t border-so-border my-1" />
              <button
                onClick={() => {
                  setDeleteConfirmId(student.id)
                  setDeleteHasDues(getTotalDue(student) > 0)
                  setActionMenu(null)
                }}
                className="w-full text-left px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                Delete Permanently
              </button>
            </>
          )}
        </div>
      </>,
      document.body
    )
  }

  const getBatchName = (batchIdOrName: string) => {
    if (!batchIdOrName) return '—'
    const matched = batches.find(b => b.id === batchIdOrName || b.name.toLowerCase() === batchIdOrName.toLowerCase())
    return matched ? matched.name : batchIdOrName
  }

  const activeStudents = students
    .filter(s => s.status !== 'dropout' && s.status !== 'inactive')
    .filter(s => {
      if (activeBatchFilter === 'all') return true
      return getBatchName(s.currentBatch) === activeBatchFilter
    })
    .filter(s =>
      !searchQuery ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.phone.includes(searchQuery)
    )

  const dropoutStudents = students
    .filter(s => s.status === 'dropout')
    .filter(s =>
      !searchQuery ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.phone.includes(searchQuery)
    )

  const activeCount = students.filter(s => s.status !== 'dropout' && s.status !== 'inactive').length

  const inactiveStudents = students
    .filter(s => s.status === 'inactive')
    .filter(s => {
      if (activeBatchFilter === 'all') return true
      return getBatchName(s.currentBatch) === activeBatchFilter
    })
    .filter(s =>
      !searchQuery ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.phone.includes(searchQuery)
    )

  const inactiveCount = students.filter(s => s.status === 'inactive').length
  const dropoutCount = students.filter(s => s.status === 'dropout').length
  const visibleStudents = { active: activeStudents, inactive: inactiveStudents, dropout: dropoutStudents }[activeTab]
    .sort(studentSorts[sortByTab[activeTab]].compare)

  const getTotalDue = (s: Student) => {
    return s.pendingAmount + (s.membershipReceiptId && (s.status === 'expired' || s.status === 'due-soon') ? s.fees : 0)
  }

  const handleDeactivate = async (id: string) => {
    try {
      await deactivateStudent(id)
      showToast('success', 'Student moved to inactive')
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update student')
    }
    setActionMenu(null)
  }

  const handleActivate = async (id: string) => {
    try {
      await activateStudent(id)
      showToast('success', 'Student moved to active')
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update student')
    }
    setActionMenu(null)
  }

  const handlePermanentDelete = async (id: string) => {
    try {
      await deleteStudentPermanently(id)
      showToast('success', 'Student deleted successfully')
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to delete student')
    }
    setDeleteConfirmId(null)
    setDeleteHasDues(false)
  }

  const handleDropoutConfirm = async (reason: string) => {
    if (!dropoutTarget) return
    try {
      await dropoutStudent({ studentId: dropoutTarget.id, reason })
      showToast('success', `${dropoutTarget.name} moved to dropout`)
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Failed to update dropout status')
    }
    setDropoutTarget(null)
  }

  return (
    <div className={batchScope ? 'max-w-7xl mx-auto' : 'max-w-7xl mx-auto pb-12'}>
      {toastMessage && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-3 rounded-xl flex items-center justify-center font-medium shadow-lg transition-all ${
            toastMessage.type === 'error'
              ? 'bg-red-50 text-red-600 border border-red-200'
              : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
          }`}
        >
          {toastMessage.message}
        </div>
      )}

      <div className="space-y-0 animate-in fade-in slide-in-from-bottom-4 duration-300">
        {/* Page top bar */}
        <div className="flex items-center justify-between mb-6">
          <div>
            {!batchScope && <h1 className="text-2xl font-bold text-so-text">Students</h1>}
            <p className="text-so-muted text-sm mt-0.5">
              {activeCount} active • {dropoutCount} off-court
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-so-accent text-white rounded-lg text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            <UserPlus className="w-4 h-4" />
            Add Student
          </button>
        </div>

        {/* Tab bar */}
        <div className="flex items-center gap-2 border-b border-so-border mb-4">
          {(['active', 'inactive', 'dropout'] as TabType[]).map(tab => (
            <button
              key={tab}
              onClick={() => handleTabChange(tab)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors capitalize ${
                activeTab === tab
                  ? 'border-so-accent text-so-accent'
                  : 'border-transparent text-so-muted hover:text-so-text'
              }`}
            >
              {tab === 'active' ? 'Active' : tab === 'inactive' ? 'Inactive' : 'Dropout'}
              <span
                className={`ml-2 px-1.5 py-0.5 rounded-full text-xs ${
                  activeTab === tab ? 'bg-so-accent text-white' : 'bg-so-surface text-so-muted'
                }`}
              >
                {tab === 'active' ? activeCount : tab === 'inactive' ? inactiveCount : dropoutCount}
              </span>
            </button>
          ))}
        </div>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden="true" strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-so-muted" />
            <input
              type="text"
              aria-label="Search students by name or phone"
              placeholder="Search by name or phone..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-so-border bg-so-card py-2 pl-9 pr-4 text-sm text-so-text placeholder:text-so-muted focus:border-so-accent focus:outline-none"
            />
          </div>
          <div className="relative shrink-0">
            <ArrowDownUp aria-hidden="true" strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-so-muted" />
            <select
              aria-label="Sort students"
              value={sortByTab[activeTab]}
              onChange={e => {
                const sort = e.target.value as StudentSort
                setSortByTab(previous => ({ ...previous, [activeTab]: sort }))
              }}
              className="w-full cursor-pointer appearance-none rounded-lg border border-so-border bg-so-card py-2 pl-9 pr-8 text-sm text-so-text focus:border-so-accent focus:outline-none"
            >
              {Object.entries(studentSorts).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <ChevronDown aria-hidden="true" strokeWidth={1.75} className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-so-muted" />
          </div>
        </div>

        {/* Batch Filters & Context */}
        {activeTab === 'active' && !batchScope && (
          <div className="flex flex-col gap-3 mb-6">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-so-muted">Batch:</span>
              <button
                onClick={() => setActiveBatchFilter('all')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  activeBatchFilter === 'all'
                    ? 'bg-so-accent text-white'
                    : 'bg-white border border-so-border text-so-muted hover:border-so-accent hover:text-so-text'
                }`}
              >
                All Batches
              </button>
              {batches.map(batch => batch.name).map(batchName => (
                <button
                  key={batchName}
                  onClick={() => setActiveBatchFilter(batchName)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    activeBatchFilter === batchName
                      ? 'bg-so-accent text-white'
                      : 'bg-white border border-so-border text-so-muted hover:border-so-accent hover:text-so-text'
                  }`}
                >
                  {batchName}
                </button>
              ))}
            </div>
            <p className="text-xs text-so-muted">
              {activeStudents.length} student{activeStudents.length !== 1 ? 's' : ''}
              {activeBatchFilter !== 'all' ? ` in ${activeBatchFilter} batch` : ''}
            </p>
          </div>
        )}

        <p className="text-so-muted text-xs mb-3">
          Showing {activeTab === 'active' ? activeStudents.length : activeTab === 'inactive' ? inactiveStudents.length : dropoutStudents.length} of{' '}
          {activeTab === 'active' ? activeCount : activeTab === 'inactive' ? inactiveCount : dropoutCount} students
          {searchQuery && ` matching "${searchQuery}"`}
        </p>

        {/* Table Content */}
        <div className="bg-so-card border border-so-border rounded-xl shadow-sm overflow-hidden min-h-[400px]">
          {activeTab === 'active' && (
            <div>
              {activeStudents.length === 0 ? (
                <div className="py-20 flex flex-col items-center justify-center">
                  {searchQuery ? (
                    <>
                      <Search className="w-12 h-12 text-so-muted mb-4" strokeWidth={1.5} />
                      <p className="text-so-text font-semibold">No students match your search</p>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-12 h-12 text-so-muted mb-4" strokeWidth={1.5} />
                      <p className="text-so-text font-semibold mb-4">No active students yet. Add your first student.</p>
                      <button
                        onClick={() => setShowAddModal(true)}
                        className="px-4 py-2 bg-white border border-so-border text-so-text rounded-lg text-sm font-medium hover:border-so-accent transition-colors"
                      >
                        Add Student
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-so-surface border-b border-so-border">
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Name</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Mobile</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Batch</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Fee</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Valid Till</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Guardian</th>
                        <th className="text-right px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-so-border">
                      {visibleStudents.map(student => (
                        <tr key={student.id} className="bg-so-card hover:bg-so-surface/60 border-b border-so-border transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <button
                              onClick={() => router.push(`/students/${student.id}`)}
                              className="text-so-text font-medium hover:text-so-accent transition-colors text-left"
                            >
                              {student.name}
                            </button>
                            {student.status === 'due-soon' && (
                              <span className="ml-2 text-xs text-so-yellow">(Due Soon)</span>
                            )}
                            {student.status === 'expired' && (
                              <span className="ml-2 text-xs text-so-red">(Overdue)</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-so-muted">{student.phone}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full bg-white border border-so-border text-xs text-so-muted capitalize">
                              {getBatchName(student.currentBatch)}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-so-text font-medium">
                            {formatCoachingFee(student.fees)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap font-medium">
                            <span className={student.status === 'expired' ? 'text-so-red font-semibold' : 'text-[#5278EA]'}>
                              {student.nextDueDate ? formatDate(student.nextDueDate) : 'No receipt yet'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-so-muted">{student.guardianName || ''}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-2 relative">
                              {deleteConfirmId === student.id ? (
                                <div className="flex items-center gap-1.5 z-30 bg-white p-1 rounded-lg border border-red-200 absolute right-0">
                                  {student.pendingAmount > 0 && (
                                    <span className="text-xs text-red-500 font-medium mr-1">Dues: {formatCoachingFee(student.pendingAmount)}</span>
                                  )}
                                  <span className="text-xs text-so-muted">Delete permanently?</span>
                                  <button
                                    onClick={() => handlePermanentDelete(student.id)}
                                    className="text-xs px-2 py-1 bg-red-600 text-white rounded-md font-medium"
                                  >
                                    Yes
                                  </button>
                                  <button
                                    onClick={() => setDeleteConfirmId(null)}
                                    className="text-xs px-2 py-1 border border-so-border rounded-md text-so-muted"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={(e) => handleMenuClick(student, 'active', e)}
                                  className={`p-1.5 text-so-muted hover:text-so-text hover:bg-so-surface rounded-md transition-colors ${
                                    actionMenu?.student.id === student.id ? 'bg-so-surface text-so-text' : ''
                                  }`}
                                  title="Actions"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'inactive' && (
            <div>
              {inactiveStudents.length === 0 ? (
                <div className="py-20 flex flex-col items-center justify-center">
                  {searchQuery ? (
                    <>
                      <Search className="w-12 h-12 text-so-muted mb-4" strokeWidth={1.5} />
                      <p className="text-so-text font-semibold">No on-hold students match your search</p>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-12 h-12 text-so-emerald mb-4" strokeWidth={1.5} />
                      <p className="text-so-text font-semibold">No students currently on hold</p>
                    </>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-so-surface border-b border-so-border">
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Name</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Mobile</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Batch</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Fee</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Valid Till</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Guardian</th>
                        <th className="text-right px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-so-border">
                      {visibleStudents.map(student => (
                        <tr key={student.id} className="bg-so-card hover:bg-so-surface/60 border-b border-so-border transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <button
                              onClick={() => router.push(`/students/${student.id}`)}
                              className="text-so-text font-medium hover:text-so-accent transition-colors text-left"
                            >
                              {student.name}
                            </button>
                            <span className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                              Inactive
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-so-muted">{student.phone}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full bg-white border border-so-border text-xs text-so-muted capitalize">
                              {student.currentBatch}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-so-text font-medium">
                            {formatCoachingFee(student.fees)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap font-medium">
                            <span className={student.status === 'expired' ? 'text-so-red font-semibold' : 'text-[#5278EA]'}>
                              {student.nextDueDate ? formatDate(student.nextDueDate) : 'No receipt yet'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-so-muted">{student.guardianName || ''}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-2 relative">
                              {deleteConfirmId === student.id ? (
                                <div className="flex items-center gap-1.5 z-30 bg-white p-1 rounded-lg border border-red-200 absolute right-0">
                                  {student.pendingAmount > 0 && (
                                    <span className="text-xs text-red-500 font-medium mr-1">Dues: {formatCoachingFee(student.pendingAmount)}</span>
                                  )}
                                  <span className="text-xs text-so-muted">Delete permanently?</span>
                                  <button
                                    onClick={() => handlePermanentDelete(student.id)}
                                    className="text-xs px-2 py-1 bg-red-600 text-white rounded-md font-medium"
                                  >
                                    Yes
                                  </button>
                                  <button
                                    onClick={() => setDeleteConfirmId(null)}
                                    className="text-xs px-2 py-1 border border-so-border rounded-md text-so-muted"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setReEnrollPrefill(student)
                                    }}
                                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors"
                                  >
                                    Re-enroll
                                  </button>
                                  <button
                                    onClick={(e) => handleMenuClick(student, 'inactive', e)}
                                    className={`p-1.5 text-so-muted hover:text-so-text hover:bg-so-surface rounded-md transition-colors ${
                                      actionMenu?.student.id === student.id ? 'bg-so-surface text-so-text' : ''
                                    }`}
                                    title="Actions"
                                  >
                                    <MoreVertical className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'dropout' && (
            <div>
              {dropoutStudents.length === 0 ? (
                <div className="py-20 flex flex-col items-center justify-center">
                  {searchQuery ? (
                    <>
                      <Search className="w-12 h-12 text-so-muted mb-4" strokeWidth={1.5} />
                      <p className="text-so-text font-semibold">No off-court students match your search</p>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-12 h-12 text-so-emerald mb-4" strokeWidth={1.5} />
                      <p className="text-so-text font-semibold">No off-court students</p>
                    </>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-so-surface border-b border-so-border">
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Name</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Mobile</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Guardian</th>
                        <th className="text-left px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Last Batch</th>
                        <th className="text-right px-6 py-4 text-xs font-semibold text-so-muted uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-so-border">
                      {visibleStudents.map(student => (
                        <tr key={student.id} className="bg-so-card hover:bg-so-surface/60 border-b border-so-border transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <button
                              onClick={() => router.push(`/students/${student.id}`)}
                              className="text-so-muted font-medium hover:text-so-text transition-colors text-left"
                            >
                              {student.name}
                            </button>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-so-muted">{student.phone}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-so-muted">{student.guardianName || ''}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="text-so-muted text-xs italic capitalize">
                              {student.currentBatch} (last)
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right">
                            <div className="flex items-center justify-end gap-2 relative">
                              {deleteConfirmId === student.id ? (
                                <div className="flex items-center gap-1.5 z-30 bg-white p-1 rounded-lg border border-red-200 absolute right-0">
                                  {deleteHasDues && (
                                    <span className="text-xs text-red-500 font-medium mr-1">Dues: {formatCoachingFee(getTotalDue(student))}</span>
                                  )}
                                  <span className="text-xs text-so-muted">Delete permanently?</span>
                                  <button
                                    onClick={() => handlePermanentDelete(student.id)}
                                    className="text-xs px-2 py-1 bg-red-600 text-white rounded-md font-medium"
                                  >
                                    Yes
                                  </button>
                                  <button
                                    onClick={() => {
                                      setDeleteConfirmId(null)
                                      setDeleteHasDues(false)
                                    }}
                                    className="text-xs px-2 py-1 border border-so-border rounded-md text-so-muted"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={(e) => handleMenuClick(student, 'dropout', e)}
                                  className={`p-1.5 text-so-muted hover:text-so-text hover:bg-so-surface rounded-md transition-colors ${
                                    actionMenu?.student.id === student.id ? 'bg-so-surface text-so-text' : ''
                                  }`}
                                  title="Actions"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modals */}
        {/* Add Student Modal (also used for Re-enrollment with prefill) */}
        {(showAddModal || reEnrollPrefill) && (
          <AddStudentModal
            defaultBatch={batchScope?.id}
            batches={batches}
            prefillData={reEnrollPrefill ?? undefined}
            isReEnroll={!!reEnrollPrefill}
            onClose={() => {
              setShowAddModal(false)
              setReEnrollPrefill(null)
            }}
            onSuccess={() => {
              setShowAddModal(false)
              setReEnrollPrefill(null)
              router.refresh()
            }}
          />
        )}

        {editTarget && (
          <EditStudentModal
            student={editTarget}
            batches={batches}
            onClose={() => setEditTarget(null)}
            onSave={() => { setEditTarget(null); router.refresh() }}
          />
        )}

        {dropoutTarget && (
          <DropoutConfirmModal
            student={dropoutTarget}
            onClose={() => setDropoutTarget(null)}
            onConfirm={handleDropoutConfirm}
          />
        )}

        {/* Action Menu Portal */}
        {renderActionMenuPortal()}
      </div>
    </div>
  )
}
