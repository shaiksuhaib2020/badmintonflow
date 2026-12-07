'use client'

import { useCallback, useId, useState } from 'react'
import { Check, Plus } from 'lucide-react'
import { CATEGORY_NAME_LIMIT } from '@/lib/categories'
import type { CategoryResult } from '@/lib/categories'

export default function CategoryField({ categories, value, onChange, onCreate, historicalName, disabled }: {
  categories: readonly string[]
  value: string
  onChange: (name: string) => void
  onCreate?: (name: string) => Promise<CategoryResult>
  historicalName?: string
  disabled?: boolean
}) {
  const fieldId = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const [savedNames, setSavedNames] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const options = [...new Set([...categories, ...savedNames])]
  const showHistorical = historicalName !== undefined && !options.includes(historicalName)
  const focusDraft = useCallback((input: HTMLInputElement | null) => { input?.focus() }, [])

  const save = async () => {
    if (!onCreate || saving || disabled) return
    const name = draft?.trim()
    if (!name) {
      setError('Category name cannot be empty.')
      return
    }
    if (options.some(option => option.toLowerCase() === name.toLowerCase())) {
      setError('Category already exists.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const result = await onCreate(name)
      if ('error' in result) {
        setError(result.error)
        return
      }
      setSavedNames(previous => [...previous, result.name])
      onChange(result.name)
      setDraft(null)
    } catch {
      setError('Could not add the category. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return <div>
    <label htmlFor={fieldId} className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-so-muted">
      Category <span className="text-so-red">*</span>
    </label>
    <select id={fieldId} value={value} onChange={event => onChange(event.target.value)} disabled={disabled || saving} required={historicalName === undefined}
      className="w-full cursor-pointer rounded-lg border border-so-border bg-so-surface px-3 py-2.5 text-sm text-so-text transition-colors focus:border-so-accent focus:outline-none focus:ring-1 focus:ring-so-accent">
      {value !== historicalName && !options.includes(value) && <option value={value} disabled>{value ? `${value} (unavailable)` : 'Choose a category'}</option>}
      {showHistorical && <option value={historicalName}>{historicalName || 'Uncategorized'} (saved category)</option>}
      {options.map(name => <option key={name} value={name}>{name}</option>)}
    </select>
    {onCreate && (draft === null ? (
      <button type="button" onClick={() => { setDraft(''); setError('') }} disabled={disabled}
        className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-so-accent hover:text-so-accent-hover disabled:opacity-50">
        <Plus className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} /> Add New Category
      </button>
    ) : (
      <div className="mt-2 space-y-2 rounded-lg border border-so-border bg-so-surface p-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <input ref={focusDraft} aria-label="New category name" type="text" maxLength={CATEGORY_NAME_LIMIT} placeholder="New category name"
            value={draft} onChange={event => { setDraft(event.target.value); setError('') }}
            onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void save() } }}
            disabled={disabled || saving}
            className="min-w-24 flex-1 rounded-md border border-so-border bg-so-card px-2.5 py-1.5 text-xs text-so-text focus:border-so-accent focus:outline-none" />
          <button type="button" onClick={save} disabled={disabled || saving}
            className="inline-flex items-center gap-1 rounded-md bg-so-accent px-2.5 py-1.5 text-xs font-semibold text-so-accent-text disabled:opacity-50">
            <Check className="h-3 w-3 shrink-0" strokeWidth={1.75} /> {saving ? 'Saving…' : 'Save'}
          </button>
          <button type="button" onClick={() => { setDraft(null); setError('') }} disabled={disabled || saving}
            className="rounded-md border border-so-border px-2.5 py-1.5 text-xs text-so-muted hover:text-so-text disabled:opacity-50">
            Cancel
          </button>
        </div>
        {error && <p role="alert" className="text-xs text-so-red">{error}</p>}
      </div>
    ))}
  </div>
}
