import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Pencil, Eye, MoreVertical, Trash2 } from 'lucide-react'
import useTripsStore from '../store/useTripsStore'
import {
  STATUS_CONFIG, formatDate, formatPrice, formatRevenue,
  getAvailabilityLabel, getAvailabilityColor, getDaysUntilDeparture, TAG_COLORS,
} from '../utils/tripUtils'

const MOCK_USERS = [
  { id: 'u1', name: 'Artis Felicitas', email: 'artis@artchitectours.com', initial: 'A', color: '#2346C8' },
  { id: 'u2', name: 'Urbi View', email: 'urbi.view@artchitectours.com', initial: 'U', color: '#7C3AED' },
  { id: 'u3', name: 'Artis Felicitas Jr.', email: 'artis.jr@gmail.com', initial: 'A', color: '#16A34A' },
]

const EditIcon = () => <Pencil size={18} strokeWidth={2} />;
const ViewIcon = () => <Eye size={18} strokeWidth={2} />;
const DeleteIcon = () => <Trash2 size={18} strokeWidth={2} />;

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.upcoming
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '3px 8px', borderRadius: 999, fontSize: '0.58rem',
      fontWeight: 700, fontFamily: 'inherit', letterSpacing: '0.06em',
      textTransform: 'uppercase', background: cfg.bg, color: cfg.color,
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: cfg.dot }} />
      {cfg.label}
    </span>
  )
}

function Modal({ title, onClose, children }) {
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 800 }}
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{ duration: 0.18 }}
        onClick={e => e.stopPropagation()}
        style={{
          position: 'fixed', left: '50%', top: '50%',
          transform: 'translate(-50%,-50%)', zIndex: 801,
          background: '#fff', borderRadius: 12, padding: '24px 24px 20px',
          width: 440, maxWidth: '90vw',
          fontFamily: "'Space Mono','Courier New',monospace",
          boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: '#111', fontFamily: 'inherit' }}>{title}</h3>
          <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: '1.1rem', padding: 4 }}>✕</button>
        </div>
        {children}
      </motion.div>
    </>
  )
}

function ThreeDotsMenu({ tripId, tripTitle, status, onEdit, onPreview }) {
  const [open, setOpen] = useState(false)
  const [dialog, setDialog] = useState(null)
  const [selectedOwner, setSelectedOwner] = useState(MOCK_USERS[0].id)
  const ref = useRef(null)
  const { archiveTrip, deactivateTrip, reactivateTrip, restoreTrip, deleteTrip, duplicateTrip, publishTrip, setCurrentView, addToast } = useTripsStore()

  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', fn)
    return () => document.removeEventListener('mousedown', fn)
  }, [])

  const close = () => setDialog(null)

  const MENUS = {
    upcoming: [
      { label: 'Duplicate', fn: () => { setOpen(false); setDialog('duplicate') } },
      { label: 'Change Owner', fn: () => { setOpen(false); setDialog('changeOwner') } },
      { label: 'Deactivate', fn: () => { setOpen(false); setDialog('deactivate') } },
      { label: 'Delete', fn: () => { setOpen(false); setDialog('delete') }, danger: true },
    ],
    past: [
      { label: 'Duplicate', fn: () => { setOpen(false); setDialog('duplicate') } },
      { label: 'Archive', fn: () => { archiveTrip(tripId); setCurrentView('archived'); setOpen(false) } },
    ],
    draft: [
      { label: 'Continue Editing', fn: () => { onEdit(); setOpen(false) } },
      { label: 'Publish', fn: () => { publishTrip(tripId); setCurrentView('upcoming'); setOpen(false) } },
      { label: 'Duplicate', fn: () => { setOpen(false); setDialog('duplicate') } },
      { label: 'Delete', fn: () => { setOpen(false); setDialog('delete') }, danger: true },
    ],
    deactivated: [
      { label: 'Reactivate', fn: () => { reactivateTrip(tripId); setCurrentView('upcoming'); setOpen(false) } },
      { label: 'Archive', fn: () => { archiveTrip(tripId); setCurrentView('archived'); setOpen(false) } },
      { label: 'Delete', fn: () => { setOpen(false); setDialog('delete') }, danger: true },
    ],
    archived: [
      { label: 'Restore', fn: () => { restoreTrip(tripId); setCurrentView('upcoming'); setOpen(false) } },
      { label: 'Duplicate', fn: () => { setOpen(false); setDialog('duplicate') } },
      { label: 'Delete Permanently', fn: () => { setOpen(false); setDialog('delete') }, danger: true },
    ],
  }
  const menuItems = MENUS[status] || []

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen(v => !v)}
        title="More options"
        style={{
          width: 32, height: 32, border: 'none', borderRadius: '50%',
          background: open ? '#F3F4F6' : 'transparent', cursor: 'pointer', display: 'flex',
          alignItems: 'center', justifyContent: 'center', color: '#6B7280',
        }}
        onMouseEnter={e => e.currentTarget.style.background = '#F3F4F6'}
        onMouseLeave={e => e.currentTarget.style.background = open ? '#F3F4F6' : 'transparent'}
      >
        <MoreVertical size={18} strokeWidth={2} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -4 }}
            transition={{ duration: 0.12 }}
            style={{
              position: 'absolute', right: 0, top: 36, zIndex: 200,
              background: '#fff', border: '1.5px solid #E5E7EB',
              borderRadius: 10, boxShadow: '0 8px 28px rgba(0,0,0,0.12)',
              minWidth: 160, overflow: 'hidden',
            }}
          >
            {menuItems.map((item, i) => (
              <button
                key={i}
                onClick={item.fn}
                style={{
                  width: '100%', padding: '9px 16px', border: 'none',
                  background: 'none', cursor: 'pointer', textAlign: 'left',
                  fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 500,
                  color: item.danger ? '#E8554A' : '#374151',
                  borderBottom: i < menuItems.length - 1 ? '1px solid #F3F4F6' : 'none',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = item.danger ? '#FEF2F2' : '#F9FAFB' }}
                onMouseLeave={e => { e.currentTarget.style.background = 'none' }}
              >
                {item.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dialogs */}
      <AnimatePresence>
        {dialog === 'duplicate' && (
          <Modal title="Duplicate Trip" onClose={close}>
            <p style={{ margin: '0 0 6px', fontSize: '0.75rem', color: '#374151', fontFamily: 'inherit', lineHeight: 1.6 }}>
              You are about to duplicate the trip <strong>'{tripTitle}'</strong>.
            </p>
            <p style={{ margin: '0 0 20px', fontSize: '0.75rem', color: '#6B7280', fontFamily: 'inherit' }}>
              Are you sure you want to duplicate this trip?
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={close} style={btnSecondary}>Cancel</button>
              <button onClick={() => { duplicateTrip(tripId); addToast({ type: 'success', message: 'Trip duplicated successfully' }); close() }} style={btnPrimary}>Duplicate</button>
            </div>
          </Modal>
        )}
        {dialog === 'changeOwner' && (
          <Modal title="Change Owner" onClose={close}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
              {MOCK_USERS.map(user => (
                <label key={user.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 8, border: `1.5px solid ${selectedOwner === user.id ? '#2346C8' : '#E5E7EB'}`, cursor: 'pointer', background: selectedOwner === user.id ? '#F0F2FA' : '#fff' }}>
                  <input type="radio" name="newOwner" checked={selectedOwner === user.id} onChange={() => setSelectedOwner(user.id)} style={{ accentColor: '#2346C8', width: 16, height: 16 }} />
                  <div style={{ width: 34, height: 34, borderRadius: '50%', background: user.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.78rem', flexShrink: 0 }}>{user.initial}</div>
                  <div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#111', fontFamily: 'inherit' }}>{user.name}</div>
                    <div style={{ fontSize: '0.62rem', color: '#9CA3AF', fontFamily: 'inherit' }}>{user.email}</div>
                  </div>
                </label>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={close} style={btnSecondary}>Cancel</button>
              <button onClick={() => { addToast({ type: 'success', message: 'Owner changed successfully' }); close() }} style={btnPrimary}>Change Owner</button>
            </div>
          </Modal>
        )}
        {dialog === 'deactivate' && (
          <Modal title="Deactivate Trip" onClose={close}>
            <p style={{ margin: '0 0 6px', fontSize: '0.75rem', color: '#374151', fontFamily: 'inherit', lineHeight: 1.6 }}>
              You are about to deactivate the trip <strong>'{tripTitle}'</strong>.
            </p>
            <p style={{ margin: '0 0 20px', fontSize: '0.75rem', color: '#6B7280', fontFamily: 'inherit', lineHeight: 1.7 }}>
              The trip page will become hidden and all promotions and payments will be paused. You and your clients will have access to the trip book. Any active enrollments and open registrations will be maintained. The trip can be reactivated at any time.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={close} style={btnSecondary}>Cancel</button>
              <button onClick={() => { deactivateTrip(tripId); setCurrentView('deactivated'); addToast({ type: 'warning', message: 'Trip deactivated' }); close() }} style={btnDanger}>Deactivate</button>
            </div>
          </Modal>
        )}
        {dialog === 'delete' && (
          <Modal title="Delete Trip" onClose={close}>
            <p style={{ margin: '0 0 6px', fontSize: '0.75rem', color: '#374151', fontFamily: 'inherit', lineHeight: 1.6 }}>
              You are about to delete the trip <strong>'{tripTitle}'</strong>.
            </p>
            <p style={{ margin: '0 0 20px', fontSize: '0.75rem', color: '#6B7280', fontFamily: 'inherit', lineHeight: 1.7 }}>
              This will fully remove the trip. Neither you nor your participants will have access to the trip dashboard.
            </p>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={close} style={btnSecondary}>Cancel</button>
              <button onClick={() => { deleteTrip(tripId); addToast({ type: 'error', message: 'Trip deleted' }); close() }} style={btnDanger}>Delete</button>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}

const btnPrimary = { flex: 1, height: 40, borderRadius: 8, border: 'none', background: '#2346C8', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 700, color: '#fff' }
const btnSecondary = { flex: 1, height: 40, borderRadius: 8, border: '1.5px solid #D1D5DB', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 700, color: '#374151' }
const btnDanger = { flex: 1, height: 40, borderRadius: 8, border: 'none', background: '#E8554A', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 700, color: '#fff' }

export default function TripCard({ trip, variant = 'upcoming', layout = 'list' }) {
  const { openWizard, openPreview, deleteTrip } = useTripsStore()
  const daysUntil = variant === 'upcoming' ? getDaysUntilDeparture(trip.startDate) : null
  const availLabel = getAvailabilityLabel(trip)
  const availColor = getAvailabilityColor(trip)

  const handleEdit = () => openWizard(trip.id)
  const handlePreview = () => openPreview(trip.id)

  const manageBtn = (
    <button
      onClick={handleEdit}
      style={{
        height: 38, padding: '0 20px', borderRadius: 6,
        background: variant === 'draft' ? '#22C55E' : '#16A34A',
        color: '#fff', border: 'none', cursor: 'pointer',
        fontFamily: 'inherit', fontSize: '0.65rem', fontWeight: 700,
        letterSpacing: '0.04em', whiteSpace: 'nowrap',
      }}
    >
      {variant === 'draft' ? 'Finish Your Trip' :
       variant === 'archived' ? 'Restore' :
       variant === 'joined' ? 'Manage Booking' :
       'Manage Trip'}
    </button>
  )

  const iconBtnStyle = {
    width: 32, height: 32, borderRadius: '50%', border: 'none', background: 'transparent', 
    cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6B7280'
  }

  if (layout === 'list') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        style={{
          background: '#fff', border: '1.5px solid #E5E7EB', borderRadius: 8,
          display: 'flex', alignItems: 'stretch',
          marginBottom: 16, transition: 'box-shadow 0.2s, border-color 0.2s',
          height: 180
        }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.05)'; e.currentTarget.style.borderColor = '#D1D5DB' }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = '#E5E7EB' }}
      >
        {/* Image */}
        <div style={{ width: 260, flexShrink: 0, position: 'relative', overflow: 'hidden', background: variant === 'draft' ? '#D1D5DB' : '#EEF1FA', borderTopLeftRadius: 6, borderBottomLeftRadius: 6 }}>
          {trip.coverImage ? (
            <img src={trip.coverImage} alt={trip.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="lazy" />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '2rem', opacity: variant === 'draft' ? 1 : 0.3, color: variant === 'draft' ? '#fff' : 'inherit' }}>📷</span>
            </div>
          )}
          {variant === 'draft' && (
            <div style={{ position: 'absolute', bottom: 12, left: 16, background: '#fff', padding: '4px 10px', borderRadius: 4 }}>
              <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', letterSpacing: '0.04em', fontFamily: 'inherit' }}>DRAFT</span>
            </div>
          )}
          {variant === 'deactivated' && (
            <div style={{ position: 'absolute', bottom: 12, left: 16, background: '#FFF7ED', padding: '4px 10px', borderRadius: 4 }}>
              <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#F97316', letterSpacing: '0.04em', fontFamily: 'inherit', textTransform: 'uppercase' }}>Deactivated</span>
            </div>
          )}
        </div>

        {/* Content */}
        <div style={{ flex: 1, padding: '24px 32px', display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0, justifyContent: 'center' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 500, color: '#4B5563', fontFamily: 'inherit', letterSpacing: '-0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '40vw' }}>
                {trip.title || 'Add your trip title'}
              </h3>
              {trip.tags && trip.tags.length > 0 && variant !== 'draft' && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {trip.tags.slice(0, 2).map(tag => (
                    <span key={tag} style={{ padding: '2px 10px', borderRadius: 999, fontSize: '0.65rem', fontWeight: 500, fontFamily: 'inherit', textTransform: 'uppercase', background: '#F3F4F6', color: '#6B7280' }}>
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
            
            {variant === 'joined' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#0EA5B7', fontSize: '0.85rem', fontWeight: 600 }}>
                <span>👤</span>
                {trip.participants?.current || 1} Going
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button
                  onClick={handleEdit}
                  title="Edit"
                  style={iconBtnStyle}
                  onMouseEnter={e => e.currentTarget.style.background = '#F3F4F6'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <EditIcon />
                </button>
                {variant === 'draft' ? (
                  <button
                    title="Delete"
                    onClick={() => deleteTrip(trip.id)}
                    style={iconBtnStyle}
                    onMouseEnter={e => e.currentTarget.style.background = '#F3F4F6'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <DeleteIcon />
                  </button>
                ) : (
                  <>
                    <button
                      onClick={handlePreview}
                      title="Preview"
                      style={iconBtnStyle}
                      onMouseEnter={e => e.currentTarget.style.background = '#F3F4F6'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <ViewIcon />
                    </button>
                    <ThreeDotsMenu tripId={trip.id} tripTitle={trip.title} status={trip.status} onEdit={handleEdit} onPreview={handlePreview} />
                  </>
                )}
              </div>
            )}
          </div>
          
          {variant !== 'draft' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.8rem', color: '#6B7280', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>📅</span>
                {formatDate(trip.startDate)}
              </span>
              {variant !== 'joined' && (
                <span style={{ fontSize: '0.8rem', color: '#9CA3AF', fontFamily: 'inherit' }}>
                  Trip ID: {trip.id}
                </span>
              )}
            </div>
          )}
          
          {variant !== 'joined' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: variant === 'draft' ? 'auto' : 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.8rem', color: '#6B7280', fontFamily: 'inherit' }}>Owner:</span>
                <div style={{ width: 24, height: 24, borderRadius: '50%', background: '#0EA5B7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: '0.75rem', flexShrink: 0 }}>
                  {(trip.owner || 'A')[0].toUpperCase()}
                </div>
              </div>
              {variant === 'draft' && manageBtn}
            </div>
          )}
          
          {variant === 'joined' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: '1rem', flexShrink: 0, paddingBottom: 2, fontFamily: 'inherit' }}>
                  a
                </div>
                <span style={{ fontSize: '0.75rem', color: '#6B7280', fontFamily: 'inherit', fontWeight: 500 }}>
                  with <span style={{ color: '#0EA5B7' }}>Artchitectours</span>
                </span>
              </div>
              {manageBtn}
            </div>
          )}
          
          {variant !== 'draft' && variant !== 'joined' && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                <span style={{ fontSize: '0.85rem', color: '#6B7280', fontFamily: 'inherit', fontWeight: 500 }}>
                  Amount available: {formatPrice(trip.price, trip.currency)}
                </span>
                {trip.participants && (
                  <span style={{ fontSize: '0.85rem', color: trip.participants.current === trip.participants.max ? '#F97316' : '#9CA3AF', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                    <span style={{ color: '#6B7280' }}>👤</span>
                    {trip.participants.current}/{trip.participants.max} Going
                  </span>
                )}
              </div>
              
              {manageBtn}
            </div>
          )}
        </div>
      </motion.div>
    )
  }

  // Grid layout
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        background: '#fff', border: '1.5px solid #E5E7EB', borderRadius: 12,
        display: 'flex', flexDirection: 'column',
        transition: 'box-shadow 0.2s, border-color 0.2s',
      }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 16px rgba(35,70,200,0.08)'; e.currentTarget.style.borderColor = '#C0CAEE' }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = '#E5E7EB' }}
    >
      <div style={{ height: 160, position: 'relative', overflow: 'hidden', background: '#F0F2FA', flexShrink: 0, borderTopLeftRadius: 10, borderTopRightRadius: 10 }}>
        {trip.coverImage ? (
          <img src={trip.coverImage} alt={trip.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} loading="lazy" />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#EEF1FA' }}>
            <span style={{ fontSize: '2.5rem', opacity: 0.3 }}>✈</span>
          </div>
        )}
        <div style={{ position: 'absolute', top: 10, left: 10 }}><StatusBadge status={trip.status} /></div>
        {trip.visibility === 'private' && (
          <div style={{ position: 'absolute', top: 10, right: 10 }}>
            <span style={{ padding: '3px 8px', borderRadius: 999, fontSize: '0.56rem', fontWeight: 700, background: 'rgba(0,0,0,0.6)', color: '#fff', fontFamily: 'inherit' }}>PRIVATE</span>
          </div>
        )}
        {variant === 'upcoming' && daysUntil !== null && daysUntil > 0 && (
          <div style={{ position: 'absolute', bottom: 10, right: 10 }}>
            <span style={{ padding: '3px 8px', borderRadius: 999, fontSize: '0.56rem', fontWeight: 700, background: 'rgba(35,70,200,0.85)', color: '#fff', fontFamily: 'inherit' }}>
              {daysUntil}d to go
            </span>
          </div>
        )}
      </div>

      <div style={{ padding: '14px 16px', flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '0.82rem', fontWeight: 700, color: '#111', fontFamily: 'inherit', lineHeight: 1.3 }}>{trip.title}</h3>
          <p style={{ margin: '2px 0 0', fontSize: '0.6rem', color: '#9CA3AF', fontFamily: 'inherit', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            {trip.id} · {trip.destination}
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px' }}>
          {[
            { label: 'DATES', value: `${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}` },
            { label: 'OWNER', value: trip.owner || '—' },
            { label: 'PRICE', value: formatPrice(trip.price, trip.currency) },
            variant === 'past'
              ? { label: 'REVENUE', value: formatRevenue(trip.revenue), green: true }
              : { label: 'AVAILABILITY', value: availLabel, valueColor: availColor },
          ].map(({ label, value, valueColor, green }) => (
            <div key={label}>
              <p style={{ margin: 0, fontSize: '0.55rem', fontWeight: 700, color: '#9CA3AF', fontFamily: 'inherit', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{label}</p>
              <p style={{ margin: '1px 0 0', fontSize: '0.68rem', fontWeight: 600, color: green ? '#16A34A' : (valueColor || '#374151'), fontFamily: 'inherit' }}>{value}</p>
            </div>
          ))}
        </div>
        {trip.participants && variant !== 'draft' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
              <span style={{ fontSize: '0.58rem', fontWeight: 600, color: '#6B7280', fontFamily: 'inherit', textTransform: 'uppercase', letterSpacing: '0.08em' }}>PARTICIPANTS</span>
              <span style={{ fontSize: '0.62rem', fontWeight: 700, color: '#374151', fontFamily: 'inherit' }}>{trip.participants.current}/{trip.participants.max}</span>
            </div>
            <div style={{ height: 4, background: '#E5E7EB', borderRadius: 999, overflow: 'hidden' }}>
              <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, (trip.participants.current / trip.participants.max) * 100)}%` }} transition={{ duration: 0.6, delay: 0.1 }} style={{ height: '100%', background: availColor, borderRadius: 999 }} />
            </div>
          </div>
        )}
        {variant === 'draft' && trip.lastSavedStep && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
              <span style={{ fontSize: '0.58rem', fontWeight: 600, color: '#6B7280', fontFamily: 'inherit', textTransform: 'uppercase', letterSpacing: '0.08em' }}>SETUP PROGRESS</span>
              <span style={{ fontSize: '0.62rem', fontWeight: 700, color: '#D97706', fontFamily: 'inherit' }}>Step {trip.lastSavedStep}/7</span>
            </div>
            <div style={{ height: 4, background: '#E5E7EB', borderRadius: 999, overflow: 'hidden' }}>
              <motion.div initial={{ width: 0 }} animate={{ width: `${(trip.lastSavedStep / 7) * 100}%` }} transition={{ duration: 0.6 }} style={{ height: '100%', background: '#D97706', borderRadius: 999 }} />
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: '10px 16px', borderTop: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', gap: 4 }}>
        <button onClick={handleEdit} title="Edit" style={iconBtnStyle} onMouseEnter={e => e.currentTarget.style.background = '#F3F4F6'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><EditIcon /></button>
        {variant === 'draft' ? (
          <button title="Delete" onClick={() => deleteTrip(trip.id)} style={iconBtnStyle} onMouseEnter={e => e.currentTarget.style.background = '#F3F4F6'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><DeleteIcon /></button>
        ) : (
          <button onClick={handlePreview} title="Preview" style={iconBtnStyle} onMouseEnter={e => e.currentTarget.style.background = '#F3F4F6'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}><ViewIcon /></button>
        )}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          {manageBtn}
          {variant !== 'draft' && <ThreeDotsMenu tripId={trip.id} tripTitle={trip.title} status={trip.status} onEdit={handleEdit} onPreview={handlePreview} />}
        </div>
      </div>
    </motion.div>
  )
}
