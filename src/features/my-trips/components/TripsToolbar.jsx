import { useState, useRef, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import useTripsStore from '../store/useTripsStore'
import { ChevronDown, Calendar } from 'lucide-react'

const SORT_OPTIONS = [
  { value: 'date-created-latest', label: 'Date Created: Latest' },
  { value: 'date-created-earliest', label: 'Date Created: Earliest' },
  { value: 'departure-earliest', label: 'Departure Date: Earliest' },
  { value: 'departure-latest', label: 'Departure Date: Latest' },
  { value: 'name-az', label: 'Trip Name: A to Z' },
  { value: 'name-za', label: 'Trip Name: Z to A' },
]

export default function TripsToolbar({ showViewToggle = true, showFilters = true, showSort = true }) {
  const { searchQuery, setSearchQuery, sortBy, setSortBy, viewMode, setViewMode } = useTripsStore()
  const [sortOpen, setSortOpen] = useState(false)
  const [filterOpen, setFilterOpen] = useState(false)
  
  // Filter states
  const [filters, setFilters] = useState({ owner: true, availability: true, departureDate: true, tripStatus: true })
  const [ownerSelect, setOwnerSelect] = useState('Artchitectours')
  const [availList, setAvailList] = useState({ noBooking: false, partiallyBooked: false, soldOut: false })
  const [depType, setDepType] = useState('Is Between')
  const [tripStatusType, setTripStatusType] = useState('One-time')
  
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

  const clearFilters = () => {
    setFilters({ owner: false, availability: false, departureDate: false, tripStatus: false })
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 16 }}>
      {/* Search */}
      <div style={{ position: 'relative', width: 320, minWidth: 220 }}>
        <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '1rem' }}>⌕</span>
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search trips, participants, or tags..."
          style={{
            width: '100%', height: 40, paddingLeft: 36, paddingRight: searchQuery ? 36 : 12,
            borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff',
            fontFamily: 'inherit', fontSize: '0.85rem', color: '#111',
            outline: 'none', boxSizing: 'border-box',
          }}
          onFocus={e => { e.target.style.borderColor = '#2563EB' }}
          onBlur={e => { e.target.style.borderColor = '#E5E7EB' }}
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
              height: 40, padding: '0 16px', borderRadius: 8,
              border: `1px solid #E5E7EB`,
              background: '#fff',
              fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 500,
              color: '#374151',
              cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap',
            }}
          >
            Filters
            {activeFilterCount > 0 && (
              <span style={{ width: 20, height: 20, borderRadius: '50%', background: '#2563EB', color: '#fff', fontSize: '0.7rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                {activeFilterCount}
              </span>
            )}
            <ChevronDown size={16} style={{ color: '#9CA3AF', transform: filterOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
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
                  background: '#fff', border: '1px solid #E5E7EB',
                  borderRadius: 8, boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                  width: 340, padding: '20px', fontFamily: 'inherit',
                }}
              >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                  <span style={{ fontSize: '1rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Filters</span>
                  <button onClick={clearFilters} style={{ fontSize: '0.8rem', fontWeight: 500, color: '#4B5563', background: '#fff', border: '1px solid #E5E7EB', borderRadius: 4, padding: '4px 12px', cursor: 'pointer', fontFamily: 'inherit' }}>Clear All</button>
                </div>

                {/* Owner */}
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 8 }}>
                    <input type="checkbox" checked={filters.owner} onChange={e => setFilters(prev => ({ ...prev, owner: e.target.checked }))} style={{ width: 16, height: 16, accentColor: '#2563EB', cursor: 'pointer', borderRadius: 4 }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#4B5563', fontFamily: 'inherit' }}>Owner</span>
                  </label>
                  {filters.owner && (
                    <select value={ownerSelect} onChange={e => setOwnerSelect(e.target.value)} style={{ width: '100%', height: 38, border: '1px solid #D1D5DB', borderRadius: 6, padding: '0 12px', fontSize: '0.85rem', color: '#374151', fontFamily: 'inherit', outline: 'none', appearance: 'none', background: '#fff url("data:image/svg+xml;utf8,<svg fill=\'%230EA5B7\' height=\'24\' viewBox=\'0 0 24 24\' width=\'24\' xmlns=\'http://www.w3.org/2000/svg\'><path d=\'M7 10l5 5 5-5z\'/><path d=\'M0 0h24v24H0z\' fill=\'none\'/></svg>") no-repeat right 8px center' }}>
                      <option value="Artchitectours">Artchitectours</option>
                      <option value="Only View">Only View</option>
                      <option value="Artchitectours Travel">Artchitectours Travel</option>
                      <option value="Mattia - WeTravel">Mattia - WeTravel</option>
                    </select>
                  )}
                </div>

                {/* Availability */}
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 8 }}>
                    <input type="checkbox" checked={filters.availability} onChange={e => setFilters(prev => ({ ...prev, availability: e.target.checked }))} style={{ width: 16, height: 16, accentColor: '#2563EB', cursor: 'pointer', borderRadius: 4 }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#4B5563', fontFamily: 'inherit' }}>Availability</span>
                  </label>
                  {filters.availability && (
                    <div style={{ border: '1px solid #D1D5DB', borderRadius: 6, padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 10, background: '#fff', maxHeight: 120, overflowY: 'auto' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                        <input type="checkbox" checked={availList.noBooking} onChange={e => setAvailList(p => ({...p, noBooking: e.target.checked}))} style={{ width: 16, height: 16, accentColor: '#2563EB', borderRadius: 4 }} />
                        <span style={{ fontSize: '0.85rem', color: '#6B7280', fontFamily: 'inherit' }}>No Booking</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                        <input type="checkbox" checked={availList.partiallyBooked} onChange={e => setAvailList(p => ({...p, partiallyBooked: e.target.checked}))} style={{ width: 16, height: 16, accentColor: '#2563EB', borderRadius: 4 }} />
                        <span style={{ fontSize: '0.85rem', color: '#6B7280', fontFamily: 'inherit' }}>Partially Booked</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                        <input type="checkbox" checked={availList.soldOut} onChange={e => setAvailList(p => ({...p, soldOut: e.target.checked}))} style={{ width: 16, height: 16, accentColor: '#2563EB', borderRadius: 4 }} />
                        <span style={{ fontSize: '0.85rem', color: '#6B7280', fontFamily: 'inherit' }}>Sold Out</span>
                      </label>
                    </div>
                  )}
                </div>

                {/* Departure Date */}
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 8 }}>
                    <input type="checkbox" checked={filters.departureDate} onChange={e => setFilters(prev => ({ ...prev, departureDate: e.target.checked }))} style={{ width: 16, height: 16, accentColor: '#2563EB', cursor: 'pointer', borderRadius: 4 }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#4B5563', fontFamily: 'inherit' }}>Departure Date</span>
                  </label>
                  {filters.departureDate && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <select value={depType} onChange={e => setDepType(e.target.value)} style={{ width: '100%', height: 38, border: '1px solid #D1D5DB', borderRadius: 6, padding: '0 12px', fontSize: '0.85rem', color: '#374151', fontFamily: 'inherit', outline: 'none', appearance: 'none', background: '#fff url("data:image/svg+xml;utf8,<svg fill=\'%230EA5B7\' height=\'24\' viewBox=\'0 0 24 24\' width=\'24\' xmlns=\'http://www.w3.org/2000/svg\'><path d=\'M7 10l5 5 5-5z\'/><path d=\'M0 0h24v24H0z\' fill=\'none\'/></svg>") no-repeat right 8px center' }}>
                        <option>Is Between</option>
                        <option>Exact Date</option>
                      </select>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 38, border: '1px solid #D1D5DB', borderRadius: 6, padding: '0 12px', background: '#fff' }}>
                        <input type="text" placeholder="Start Date" style={{ width: '40%', border: 'none', outline: 'none', fontSize: '0.8rem', color: '#6B7280', fontFamily: 'inherit' }} />
                        <span style={{ color: '#9CA3AF' }}>→</span>
                        <input type="text" placeholder="End Date" style={{ width: '40%', border: 'none', outline: 'none', fontSize: '0.8rem', color: '#6B7280', fontFamily: 'inherit' }} />
                        <Calendar size={16} color="#2563EB" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Trip Status */}
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', marginBottom: 8 }}>
                    <input type="checkbox" checked={filters.tripStatus} onChange={e => setFilters(prev => ({ ...prev, tripStatus: e.target.checked }))} style={{ width: 16, height: 16, accentColor: '#2563EB', cursor: 'pointer', borderRadius: 4 }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#4B5563', fontFamily: 'inherit' }}>Trip Status</span>
                  </label>
                  {filters.tripStatus && (
                    <select value={tripStatusType} onChange={e => setTripStatusType(e.target.value)} style={{ width: '100%', height: 38, border: '1px solid #D1D5DB', borderRadius: 6, padding: '0 12px', fontSize: '0.85rem', color: '#374151', fontFamily: 'inherit', outline: 'none', appearance: 'none', background: '#fff url("data:image/svg+xml;utf8,<svg fill=\'%230EA5B7\' height=\'24\' viewBox=\'0 0 24 24\' width=\'24\' xmlns=\'http://www.w3.org/2000/svg\'><path d=\'M7 10l5 5 5-5z\'/><path d=\'M0 0h24v24H0z\' fill=\'none\'/></svg>") no-repeat right 8px center' }}>
                      <option>One-time</option>
                      <option>Recurring</option>
                    </select>
                  )}
                </div>

                {/* Apply Button */}
                <button
                  onClick={() => setFilterOpen(false)}
                  style={{ width: '100%', height: 44, borderRadius: 6, border: 'none', background: '#22c55e', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.95rem', fontWeight: 600 }}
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
              height: 40, padding: '0 16px', borderRadius: 8,
              border: '1px solid #E5E7EB', background: '#fff',
              fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 500,
              color: '#374151', cursor: 'pointer', display: 'inline-flex',
              alignItems: 'center', gap: 10, whiteSpace: 'nowrap',
            }}
          >
            {activeSortLabel}
            <ChevronDown size={16} color="#9CA3AF" />
          </button>
          <AnimatePresence>
            {sortOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                style={{
                  position: 'absolute', right: 0, top: 46, zIndex: 100,
                  background: '#fff', border: '1px solid #E5E7EB',
                  borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                  minWidth: 230, overflow: 'hidden', padding: '8px 0'
                }}
              >
                {SORT_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => { setSortBy(opt.value); setSortOpen(false) }}
                    style={{
                      width: '100%', padding: '10px 16px', border: 'none',
                      background: opt.value === sortBy ? '#F3F4F6' : '#fff',
                      cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                      fontSize: '0.85rem', fontWeight: opt.value === sortBy ? 600 : 400,
                      color: opt.value === sortBy ? '#111' : '#4B5563',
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
        <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', height: 40, background: '#fff', marginLeft: 'auto' }}>
          <button
            onClick={() => setViewMode('list')}
            title="List view"
            style={{
              padding: '0 16px', border: 'none', cursor: 'pointer',
              background: viewMode === 'list' ? '#2563EB' : '#fff',
              color: viewMode === 'list' ? '#fff' : '#6B7280',
              fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600,
              transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <span style={{ fontSize: '1.2rem', fontWeight: 400, lineHeight: 1 }}>☷</span> List
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            title="Calendar view"
            style={{
              padding: '0 16px', border: 'none', borderLeft: '1px solid #E5E7EB',
              cursor: 'pointer', background: viewMode === 'calendar' ? '#2563EB' : '#fff',
              color: viewMode === 'calendar' ? '#fff' : '#6B7280',
              fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600,
              transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <span style={{ fontSize: '1rem', fontWeight: 400, lineHeight: 1 }}>📅</span> Calendar
          </button>
          <button
            onClick={() => setViewMode('grid')}
            title="Grid view"
            style={{
              padding: '0 16px', border: 'none', borderLeft: '1px solid #E5E7EB',
              cursor: 'pointer', background: viewMode === 'grid' ? '#2563EB' : '#fff',
              color: viewMode === 'grid' ? '#fff' : '#6B7280',
              fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600,
              transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <span style={{ fontSize: '1.2rem', fontWeight: 400, lineHeight: 1 }}>⊞</span> Grid
          </button>
        </div>
      )}
    </div>
  )
}
