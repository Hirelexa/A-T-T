import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import useTripsStore from '../store/useTripsStore'
import { ALL_TAGS } from '../data/mockTrips'
import { TAG_COLORS } from '../utils/tripUtils'

const NAV_ITEMS = [
  { view: 'upcoming',    label: 'Upcoming Trips' },
  { view: 'past',        label: 'Past Trips' },
  { view: 'draft',       label: 'Draft Trips' },
  { view: 'deactivated', label: 'Deactivated Trips' },
  { view: 'archived',    label: 'Archived Trips' },
  { view: 'joined',      label: 'Trips I Joined' },
]

export default function TripsSidebar() {
  const { currentView, setCurrentView, getCounts, selectedTags, toggleTag, clearTags } = useTripsStore()
  const counts = getCounts()
  const [tagsOpen, setTagsOpen] = useState(true)

  return (
    <aside style={{
      width: 248, flexShrink: 0, background: '#fff',
      borderRight: '1px solid #E5E7EB', minHeight: '100%',
      display: 'flex', flexDirection: 'column',
    }}>
      {/* Navigation */}
      <nav style={{ padding: '24px 0', flex: 1 }}>
        {NAV_ITEMS.map(({ view, label }) => {
          const active = currentView === view || (view === 'upcoming' && currentView === 'upcoming')
          const count = counts[view] || (view === 'joined' ? 1 : 0) // Mocking the "1" for joined
          return (
            <button
              key={view}
              onClick={() => setCurrentView(view)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', padding: '12px 24px',
                fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: active ? 600 : 500,
                color: active ? '#374151' : '#6B7280',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.color = '#374151' }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.color = '#6B7280' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {label} {count !== undefined && count > 0 && `(${count})`}
              </span>
              {active && (
                <span style={{ color: '#D1D5DB', fontSize: '0.8rem' }}>&gt;</span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Filter by Tags */}
      <div style={{ padding: '0 24px 24px' }}>
        <button
          onClick={() => setTagsOpen(v => !v)}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '12px 0', background: 'none', border: 'none', cursor: 'pointer',
            fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 600, color: '#6B7280',
          }}
        >
          Filter by tags
          <span style={{ fontSize: '0.9rem', color: '#9CA3AF' }}>⚙</span>
        </button>

        <AnimatePresence>
          {tagsOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              style={{ overflow: 'hidden' }}
            >
              {selectedTags.length > 0 && (
                <button
                  onClick={clearTags}
                  style={{
                    display: 'block', margin: '4px 0 8px', padding: '2px 8px',
                    fontSize: '0.6rem', fontWeight: 700, letterSpacing: '0.08em',
                    textTransform: 'uppercase', color: '#E8554A', background: '#FFF0EE',
                    border: 'none', borderRadius: 4, cursor: 'pointer', fontFamily: 'inherit',
                  }}
                >
                  Clear all
                </button>
              )}
              <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {ALL_TAGS.map(tag => {
                  const active = selectedTags.includes(tag) || tag === 'PROGRAMADO'
                  const tagColor = TAG_COLORS[tag] || '#6B7280'
                  return (
                    <button
                      key={tag}
                      onClick={() => toggleTag(tag)}
                      style={{
                        padding: '4px 12px', borderRadius: 4, fontSize: '0.7rem',
                        fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer',
                        letterSpacing: '0.04em', textTransform: 'uppercase',
                        border: 'none', background: 'transparent',
                        color: active ? '#6B7280' : '#9CA3AF',
                        display: 'flex', alignItems: 'center', gap: 6,
                        textAlign: 'left'
                      }}
                    >
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: active ? '#9CA3AF' : 'transparent', border: active ? 'none' : '1px solid #D1D5DB' }} />
                      {tag}
                    </button>
                  )
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  )
}
