'use client'

import { useId, useState, useTransition } from 'react'
import { Plus, Tags } from 'lucide-react'
import { CATEGORY_NAME_LIMIT } from '@/lib/categories'
import type { CategoryKind, CategoryResult, CustomCategory } from '@/lib/categories'
import { createManagedCategory, renameManagedCategory, setManagedCategoryArchived } from '../actions'

const secondaryButton = 'rounded-lg border border-so-border px-3 py-1.5 text-sm font-medium text-so-muted hover:text-so-text disabled:opacity-50'
const primaryButton = 'rounded-lg bg-so-accent px-3 py-1.5 text-sm font-semibold text-so-accent-text hover:opacity-90 disabled:opacity-50'

export default function CustomCategoriesSection({ title, kind, categories }: {
  title: string
  kind: CategoryKind
  categories: CustomCategory[]
}) {
  const fieldId = useId()
  const [editor, setEditor] = useState<{ id?: string; name: string } | null>(null)
  const [archiveTarget, setArchiveTarget] = useState<CustomCategory | null>(null)
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)
  const [pending, startTransition] = useTransition()
  const active = categories.filter(category => !category.archivedAt)
  const archived = categories.filter(category => category.archivedAt)

  const run = (action: () => Promise<CategoryResult>, successMessage: string) => {
    setMessage(null)
    startTransition(async () => {
      try {
        const result = await action()
        if ('error' in result) {
          setMessage({ text: result.error, error: true })
          return
        }
        setEditor(null)
        setArchiveTarget(null)
        setMessage({ text: successMessage, error: false })
      } catch {
        setMessage({ text: 'Could not save the category change. Try again.', error: true })
      }
    })
  }

  return <section className="space-y-4 rounded-2xl border border-so-border bg-so-card p-6 shadow-sm">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-so-accent-subtle text-so-accent">
          <Tags className="h-4 w-4" aria-hidden="true" strokeWidth={1.75} />
        </div>
        <h2 className="text-base font-semibold text-so-text">{title}</h2>
      </div>
      <button type="button" disabled={pending} onClick={() => { setEditor({ name: '' }); setArchiveTarget(null); setMessage(null) }}
        className={`inline-flex items-center gap-2 ${primaryButton}`}>
        <Plus className="h-4 w-4 shrink-0" strokeWidth={1.75} /> Add Category
      </button>
    </header>

    {editor && <form className="space-y-2 rounded-lg border border-so-border bg-so-surface p-3" onSubmit={event => {
      event.preventDefault()
      if (pending) return
      const { id, name } = editor
      run(() => id ? renameManagedCategory(kind, id, name) : createManagedCategory(kind, name), id ? 'Category renamed.' : 'Category added.')
    }}>
      <label htmlFor={fieldId} className="block text-sm font-medium text-so-text">{editor.id ? 'Rename category' : 'Category name'}</label>
      <div className="flex flex-wrap items-center gap-2">
        <input id={fieldId} type="text" value={editor.name} maxLength={CATEGORY_NAME_LIMIT} required disabled={pending}
          onChange={event => { setEditor({ ...editor, name: event.target.value }); setMessage(null) }}
          className="min-w-36 flex-1 rounded-lg border border-so-border bg-so-card px-3 py-1.5 text-sm text-so-text focus:border-so-accent focus:outline-none" />
        <button type="submit" disabled={pending || !editor.name.trim()} className={primaryButton}>{pending ? 'Saving…' : 'Save'}</button>
        <button type="button" disabled={pending} onClick={() => { setEditor(null); setMessage(null) }} className={secondaryButton}>Cancel</button>
      </div>
      {editor.id && <p className="text-xs text-so-muted">The new name is used for future selections. Existing records keep the saved label.</p>}
    </form>}

    {archiveTarget && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-so-border bg-so-surface p-3">
      <div>
        <p className="text-sm font-semibold text-so-text">Archive {archiveTarget.name}?</p>
        <p className="text-xs text-so-muted">It leaves the category picker and can be restored here.</p>
      </div>
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => { setArchiveTarget(null); setMessage(null) }} className={secondaryButton}>Cancel</button>
        <button type="button" disabled={pending}
          onClick={() => run(() => setManagedCategoryArchived(kind, archiveTarget.id, true), 'Category archived.')} className={primaryButton}>
          {pending ? 'Archiving…' : 'Archive category'}
        </button>
      </div>
    </div>}

    {message && <p role={message.error ? 'alert' : 'status'} className={`text-sm ${message.error ? 'text-so-red' : 'text-so-emerald'}`}>{message.text}</p>}

    {active.length === 0 ? <p className="text-sm text-so-muted">No active custom categories.</p> : (
      <ul className="divide-y divide-so-border rounded-lg border border-so-border">
        {active.map(category => <li key={category.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <span className="min-w-0 break-words text-sm font-medium text-so-text">{category.name}</span>
          <div className="flex gap-2">
            <button type="button" disabled={pending} aria-label={`Edit ${category.name}`} className={secondaryButton}
              onClick={() => { setEditor({ id: category.id, name: category.name }); setArchiveTarget(null); setMessage(null) }}>Edit</button>
            <button type="button" disabled={pending} aria-label={`Archive ${category.name}`} className={secondaryButton}
              onClick={() => { setArchiveTarget(category); setEditor(null); setMessage(null) }}>Archive</button>
          </div>
        </li>)}
      </ul>
    )}

    {archived.length > 0 && <details className="rounded-lg border border-so-border bg-so-surface">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-so-text">Archived categories ({archived.length})</summary>
      <ul className="divide-y divide-so-border border-t border-so-border">
        {archived.map(category => <li key={category.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <span className="min-w-0 break-words text-sm text-so-muted">{category.name}</span>
          <button type="button" disabled={pending} aria-label={`Restore ${category.name}`} className={secondaryButton}
            onClick={() => run(() => setManagedCategoryArchived(kind, category.id, false), 'Category restored.')}>Restore</button>
        </li>)}
      </ul>
    </details>}
  </section>
}
