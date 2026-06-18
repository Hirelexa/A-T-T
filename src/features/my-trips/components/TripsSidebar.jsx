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
                color: active ? '#0EA5B7' : '#6B7280',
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
            </button>
          )
        })}
      </nav>


    </aside>
  )
}
