import { useState, useRef, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import useTripsStore from '../store/useTripsStore'

const SORT_OPTIONS = [
  { value: 'date-created-latest', label: 'Date Created: Latest' },
  { value: 'date-created-earliest', label: 'Date Created: Earliest' },
  { value: 'departure-earliest', label: 'Departure Date: Earliest' },
  { value: 'departure-latest', label: 'Departure Date: Latest' },
  { value: 'name-az', label: 'Trip Name: A to Z' },
  { value: 'name-za', label: 'Trip Name: Z to A' },
]

export default function TripsToolbar({ showViewToggle = true, showFilters = true, showSort = true }) {
  const { searchQuery, setSearchQuery, sortBy, setSortBy, viewMode, setViewMode, openWizard } = useTripsStore()
  const [sortOpen, setSortOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  const [filters, setFilters] = useState({ owner: false, availability: false, departureDate: false, tripStatus: false })
  const sortRef = useRef(null)
  const filterRef = useRef(null)

  useEffect(() => {
    const fn = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) setSortOpen(false)
      if (filterRef.current && !filterRef.current.contains(e.target)) setFilterOpen(false)
    }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  const activeSortLabel = SORT_OPTIONS.find(o => o.value === sortBy)?.label || 'Departure Date: Earliest'
  const activeFilterCount = Object.values(filters).filter(Boolean).length

  const clearFilters = () => setFilters({ owner: false, availability: false, departureDate: false, tripStatus: false })

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 16 }}>
      {/* Search */}
      <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
        <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '1rem' }}>⌕</span>
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search for participants and trips"
          style={{
            width: '100%', height: 40, paddingLeft: 36, paddingRight: searchQuery ? 36 : 12,
            borderRadius: 8, border: '1.5px solid #D1D5DB', background: '#fff',
            fontFamily: 'inherit', fontSize: '0.72rem', color: '#111',
            outline: 'none', boxSizing: 'border-box',
          }}
          onFocus={e => { e.target.style.borderColor = '#2346C8' }}
          onBlur={e => { e.target.style.borderColor = '#D1D5DB' }}
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: '0.9rem' }}>✕</button>
        )}
      </div>

      {/* Filters */}
      {showFilters && (
        <div style={{ position: 'relative' }} ref={filterRef}>
          <button
            onClick={() => { setFilterOpen(v => !v); setSortOpen(false) }}
            style={{
              height: 40, padding: '0 14px', borderRadius: 8,
              border: `1.5px solid ${filterOpen || activeFilterCount > 0 ? '#2346C8' : '#D1D5DB'}`,
              background: filterOpen || activeFilterCount > 0 ? '#EEF2FF' : '#fff',
              fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 600,
              color: filterOpen || activeFilterCount > 0 ? '#2346C8' : '#374151',
              cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap',
            }}
          >
            Filters
            {activeFilterCount > 0 && (
              <span style={{ width: 18, height: 18, borderRadius: '50%', background: '#2346C8', color: '#fff', fontSize: '0.6rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{activeFilterCount}</span>
            )}
            <span style={{ fontSize: '0.7rem', transform: filterOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', display: 'inline-block' }}>▲</span>
          </button>

          <AnimatePresence>
            {filterOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                style={{
                  position: 'absolute', left: 0, top: 46, zIndex: 100,
                  background: '#fff', border: '1.5px solid #E5E7EB',
                  borderRadius: 10, boxShadow: '0 8px 28px rgba(0,0,0,0.1)',
                  width: 300, padding: '16px', fontFamily: 'inherit',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#111', fontFamily: 'inherit' }}>Filters</span>
                  <button onClick={clearFilters} style={{ fontSize: '0.65rem', fontWeight: 700, color: '#2346C8', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>Clear All</button>
                </div>
                {[
                  { key: 'owner', label: 'Owner' },
                  { key: 'availability', label: 'Availability' },
                  { key: 'departureDate', label: 'Departure Date' },
                  { key: 'tripStatus', label: 'Trip Status' },
                ].map(f => (
                  <label key={f.key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', cursor: 'pointer', borderBottom: '1px solid #F3F4F6' }}>
                    <input
                      type="checkbox"
                      checked={filters[f.key]}
                      onChange={e => setFilters(prev => ({ ...prev, [f.key]: e.target.checked }))}
                      style={{ width: 16, height: 16, accentColor: '#2346C8', cursor: 'pointer' }}
                    />
                    <span style={{ fontSize: '0.72rem', fontWeight: 500, color: '#374151', fontFamily: 'inherit' }}>{f.label}</span>
                  </label>
                ))}
                <button
                  onClick={() => setFilterOpen(false)}
                  style={{ width: '100%', height: 40, marginTop: 14, borderRadius: 8, border: 'none', background: '#16A34A', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 700 }}
                >
                  Apply
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Sort */}
      {showSort && (
        <div style={{ position: 'relative' }} ref={sortRef}>
          <button
            onClick={() => { setSortOpen(v => !v); setFilterOpen(false) }}
            style={{
              height: 40, padding: '0 14px', borderRadius: 8,
              border: '1.5px solid #D1D5DB', background: '#fff',
              fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 500,
              color: '#374151', cursor: 'pointer', display: 'inline-flex',
              alignItems: 'center', gap: 6, whiteSpace: 'nowrap',
            }}
          >
            {activeSortLabel}
            <span style={{ fontSize: '0.7rem' }}>▾</span>
          </button>
          <AnimatePresence>
            {sortOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                style={{
                  position: 'absolute', right: 0, top: 44, zIndex: 100,
                  background: '#fff', border: '1.5px solid #E5E7EB',
                  borderRadius: 10, boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
                  minWidth: 230, overflow: 'hidden',
                }}
              >
                {SORT_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => { setSortBy(opt.value); setSortOpen(false) }}
                    style={{
                      width: '100%', padding: '10px 16px', border: 'none',
                      background: opt.value === sortBy ? '#EEF2FF' : '#fff',
                      cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                      fontSize: '0.72rem', fontWeight: opt.value === sortBy ? 700 : 400,
                      color: opt.value === sortBy ? '#2346C8' : '#374151',
                    }}
                    onMouseEnter={e => { if (opt.value !== sortBy) e.currentTarget.style.background = '#F9FAFB' }}
                    onMouseLeave={e => { if (opt.value !== sortBy) e.currentTarget.style.background = '#fff' }}
                  >
                    {opt.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* View toggle */}
      {showViewToggle && (
        <div style={{ display: 'inline-flex', border: '1.5px solid #D1D5DB', borderRadius: 8, overflow: 'hidden', height: 40 }}>
          <button
            onClick={() => setViewMode('list')}
            title="List view"
            style={{
              padding: '0 14px', border: 'none', cursor: 'pointer',
              background: viewMode === 'list' ? '#2346C8' : '#fff',
              color: viewMode === 'list' ? '#fff' : '#6B7280',
              fontFamily: 'inherit', fontSize: '0.72rem', fontWeight: 700,
              transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 4,
            }}
          >
            ≡ List
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            title="Calendar view"
            style={{
              padding: '0 14px', border: 'none', borderLeft: '1.5px solid #D1D5DB',
              cursor: 'pointer', background: viewMode === 'calendar' ? '#2346C8' : '#fff',
              color: viewMode === 'calendar' ? '#fff' : '#6B7280',
              fontFamily: 'inherit', fontSize: '0.72rem', fontWeight: 700,
              transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 4,
            }}
          >
            📅 Calendar
          </button>
        </div>
      )}
    </div>
  )
}
