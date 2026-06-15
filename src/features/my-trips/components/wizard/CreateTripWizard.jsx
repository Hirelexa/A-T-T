import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, Calendar, Lock, Unlock, Lightbulb, Pencil, Trash2, ClipboardList, FileText, Bell, Sparkles, Upload, ArrowUpDown, GripVertical, List, ListOrdered, Link as LinkIcon, Smile, Clock, ChevronUp, ChevronDown, BellOff } from 'lucide-react'
import useTripsStore from '../../store/useTripsStore'

// --- Step1Basics.jsx ---
const S_Step1 = {
  label: { display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit', marginBottom: 8 },
  input: { width: '100%', height: 42, padding: '0 14px', borderRadius: 6, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', boxSizing: 'border-box', background: '#fff' },
  row: { display: 'flex', alignItems: 'center', marginBottom: 20 },
  rowLabel: { width: 150, flexShrink: 0, fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' },
  rowInput: { flex: 1, position: 'relative' }
}
function ToggleYesNo_Step1({ value, onChange }) {
  return (
    <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden' }}>
      {['Yes', 'No'].map(opt => (
        <button
          key={opt}
          onClick={() => onChange(opt === 'Yes')}
          style={{
            height: 36, padding: '0 16px', border: 'none', cursor: 'pointer',
            background: (opt === 'Yes' ? value : !value) ? '#0EA5B7' : '#F9FAFB',
            color: (opt === 'Yes' ? value : !value) ? '#fff' : '#6B7280',
            fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600,
            borderRight: opt === 'Yes' ? '1px solid #E5E7EB' : 'none',
          }}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}
function Step1Basics() {
  const { wizardData, updateWizardData } = useTripsStore()
  const d = wizardData
  const [photos, setPhotos] = useState(d.gallery || (d.coverImage ? [d.coverImage] : []))
  const [newPhotoUrl, setNewPhotoUrl] = useState('')
  const [showAddPhoto, setShowAddPhoto] = useState(false)
  function set(key, val) { updateWizardData({ [key]: val }) }
  function handleDateChange(key, val) {
    const updates = { [key]: val }
    const start = key === 'startDate' ? val : d.startDate
    const end = key === 'endDate' ? val : d.endDate
    if (start && end) {
      const s = new Date(start), e = new Date(end)
      if (!isNaN(s) && !isNaN(e) && e >= s) {
        updates.duration = Math.ceil((e - s) / (1000 * 60 * 60 * 24)) + 1
      }
    }
    updateWizardData(updates)
  }
  function addPhoto() {
    if (newPhotoUrl.trim()) {
      const updated = [...photos, newPhotoUrl.trim()]
      setPhotos(updated)
      updateWizardData({ gallery: updated, coverImage: updated[0] })
      setNewPhotoUrl('')
      setShowAddPhoto(false)
    }
  }
  const coverImg = photos[0] || d.coverImage
  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      {/* Form Content */}
      <div style={{ flex: 1, minWidth: 0, padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
        {/* Trip Title */}
        <div style={S_Step1.row}>
          <div style={S_Step1.rowLabel}>Trip Title</div>
          <div style={S_Step1.rowInput}>
            <input
              style={{ ...S_Step1.input, paddingRight: 40 }}
              value={d.title || ''}
              onChange={e => set('title', e.target.value)}
              placeholder="e.g. Epic Japan Trip!"
            />
            <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '0.7rem' }}>70</span>
          </div>
        </div>
        {/* Trip ID */}
        <div style={S_Step1.row}>
          <div style={S_Step1.rowLabel}>Trip ID</div>
          <div style={S_Step1.rowInput}>
            <input
              style={{ ...S_Step1.input, paddingRight: 40 }}
              value={d.id || ''}
              onChange={e => set('id', e.target.value)}
              placeholder="e.g. ZXN-121"
              maxLength={140}
            />
            <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '0.7rem' }}>140</span>
          </div>
        </div>
        {/* Destination */}
        <div style={S_Step1.row}>
          <div style={S_Step1.rowLabel}>Destination</div>
          <div style={S_Step1.rowInput}>
            <input
              style={{ ...S_Step1.input, paddingRight: 40 }}
              value={d.destination || ''}
              onChange={e => set('destination', e.target.value)}
              placeholder="What's the destination?"
            />
            <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', display: 'flex', alignItems: 'center' }}><MapPin size={16} /></span>
          </div>
        </div>
        {/* Trip Is Offered */}
        <div style={S_Step1.row}>
          <div style={S_Step1.rowLabel}>Trip is Offered</div>
          <div style={{ ...S_Step1.rowInput, display: 'flex', gap: 12 }}>
            <select
              value={d.tripOffered || 'oneTime'}
              onChange={e => set('tripOffered', e.target.value)}
              style={{ ...S_Step1.input, width: 140 }}
            >
              <option value="oneTime">One Time</option>
              <option value="recurring">Recurring</option>
            </select>
            <div style={{ flex: 1, display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="date"
                value={d.startDate || ''}
                onChange={e => handleDateChange('startDate', e.target.value)}
                style={{ ...S_Step1.input, flex: 1 }}
              />
              <span style={{ color: '#9CA3AF', fontSize: '0.8rem' }}>→</span>
              <input
                type="date"
                value={d.endDate || ''}
                onChange={e => handleDateChange('endDate', e.target.value)}
                style={{ ...S_Step1.input, flex: 1 }}
              />
            </div>
          </div>
        </div>
        {/* Photos */}
        <div style={{ marginBottom: 32 }}>
          <label style={S_Step1.label}>Photos</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {coverImg ? (
              <div style={{ width: '100%', height: 260, borderRadius: 8, overflow: 'hidden' }}>
                <img src={coverImg} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
            ) : (
              <div style={{ width: '100%', height: 260, borderRadius: 8, background: '#F3F4F6' }} />
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {/* Existing gallery thumbnails */}
              {photos.length > 1 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {photos.slice(1).map((img, i) => (
                    <div key={i} style={{ position: 'relative', width: 90, height: 70, borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}>
                      <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        onClick={() => {
                          const updated = photos.filter((_, idx) => idx !== i + 1)
                          setPhotos(updated)
                          updateWizardData({ gallery: updated, coverImage: updated[0] || '' })
                        }}
                        style={{ position: 'absolute', top: 3, right: 3, width: 18, height: 18, borderRadius: '50%', background: 'rgba(0,0,0,0.55)', border: 'none', color: '#fff', cursor: 'pointer', fontSize: '0.65rem', lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >✕</button>
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={() => setShowAddPhoto(!showAddPhoto)}
                style={{ width: 160, height: 80, border: '1px dashed #0EA5B7', borderRadius: 8, background: '#fff', color: '#0EA5B7', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                + Add More Photos
              </button>
              {showAddPhoto && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="text"
                    value={newPhotoUrl}
                    onChange={e => setNewPhotoUrl(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addPhoto()}
                    placeholder="Paste image URL..."
                    autoFocus
                    style={{ flex: 1, height: 38, padding: '0 12px', borderRadius: 6, border: '1px solid #0EA5B7', fontFamily: 'inherit', fontSize: '0.75rem', outline: 'none' }}
                  />
                  <button onClick={addPhoto} style={{ height: 38, padding: '0 16px', borderRadius: 6, border: 'none', background: '#0EA5B7', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600 }}>Add</button>
                  <button onClick={() => { setShowAddPhoto(false); setNewPhotoUrl('') }} style={{ height: 38, padding: '0 12px', borderRadius: 6, border: '1px solid #E5E7EB', background: '#fff', color: '#6B7280', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem' }}>Cancel</button>
                </div>
              )}
            </div>
          </div>
        </div>
        {/* Group Size */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 32, alignItems: 'center' }}>
          <div>
            <label style={S_Step1.label}>Group Size</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ position: 'relative', width: 100 }}>
                <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: '0.75rem' }}>Min:</span>
                <input style={{ ...S_Step1.input, paddingLeft: 42 }} type="number" value={d.groupSize?.min || 40} onChange={e => set('groupSize', { ...d.groupSize, min: Number(e.target.value) })} />
              </div>
              <div style={{ position: 'relative', width: 100 }}>
                <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: '0.75rem' }}>Max:</span>
                <input style={{ ...S_Step1.input, paddingLeft: 46 }} type="number" value={d.groupSize?.max || 49} onChange={e => set('groupSize', { ...d.groupSize, max: Number(e.target.value) })} />
              </div>
              <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>48 sold</span>
            </div>
          </div>
          <div>
            <label style={{ ...S_Step1.label, fontWeight: 400 }}>Enable waitlist when sold out?</label>
            <ToggleYesNo_Step1 value={d.enableWaitlist !== false} onChange={v => set('enableWaitlist', v)} />
          </div>
        </div>
        {/* Who can see your trip? */}
        <div style={{ marginBottom: 32 }}>
          <label style={S_Step1.label}>Who can see your trip?</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {[
              { value: 'private', icon: <Lock size={18} />, title: 'Private', desc: 'Only people I invite via the private link' },
              { value: 'public', icon: <Unlock size={18} />, title: 'Public', desc: 'The trip is indexed by search engines and shown on your profile' },
            ].map(opt => {
              const active = (d.visibility || 'public') === opt.value
              return (
                <button
                  key={opt.value}
                  onClick={() => set('visibility', opt.value)}
                  style={{
                    padding: '20px', borderRadius: 8, textAlign: 'left', cursor: 'pointer',
                    border: active ? '1px solid #0EA5B7' : '1px solid #E5E7EB',
                    background: '#fff', color: active ? '#0EA5B7' : '#374151',
                    fontFamily: 'inherit', transition: 'all 0.15s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, fontFamily: 'inherit', color: active ? '#0EA5B7' : '#374151' }}>
                      {opt.title}
                    </span>
                    <span style={{ fontSize: '1.2rem', color: active ? '#0EA5B7' : '#E5E7EB' }}>{opt.icon}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: active ? '#0EA5B7' : '#6B7280', fontFamily: 'inherit', lineHeight: 1.5 }}>
                    {opt.desc}
                  </p>
                </button>
              )
            })}
          </div>
        </div>
      </div>
      {/* Right Sidebar Info */}
      <div style={{ width: 280, flexShrink: 0 }}>
        <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: '0.85rem', color: '#374151', fontWeight: 600 }}>Create Your Booking Page</h4>
            <span style={{ color: '#0EA5B7', display: 'flex', alignItems: 'center' }}><Lightbulb size={20} /></span>
          </div>
          <p style={{ margin: '0 0 20px', fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6, fontFamily: 'inherit' }}>
            We will give you tips along the way. Use the preview button to see what this booking page will look like to participants.
          </p>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6, fontFamily: 'inherit' }}>
            If you have questions, contact us by clicking on the chat symbol below.
          </p>
        </div>
      </div>
    </div>
  )
}

// --- Step2TripPage.jsx ---
const S_Step2 = {
  label: { display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit', marginBottom: 8 },
  input: { width: '100%', height: 42, padding: '0 14px', borderRadius: 6, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', boxSizing: 'border-box', background: '#fff' },
}
function RichToolbar_Step2() {
  const btns = ['B', 'I', 'U', 'S', '≡', '🔗', '©']
  return (
    <div style={{ display: 'flex', gap: 8, padding: '10px 16px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
      {btns.map((b, i) => (
        <button key={i} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: '#9CA3AF', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{b}</button>
      ))}
    </div>
  )
}
function ToggleYesNo_Step2({ value, onChange }) {
  return (
    <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden' }}>
      {['Yes', 'No'].map(opt => (
        <button key={opt} onClick={() => onChange(opt === 'Yes')} style={{ height: 36, padding: '0 16px', border: 'none', cursor: 'pointer', background: (opt === 'Yes' ? value : !value) ? '#F3F4F6' : '#fff', color: '#374151', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, borderRight: opt === 'Yes' ? '1px solid #E5E7EB' : 'none' }}>
          {opt}
        </button>
      ))}
    </div>
  )
}
function ItemList_Step2({ items, setItems, addLabel }) {
  const [editingIdx, setEditingIdx] = useState(null)
  const [draft, setDraft] = useState({ label: '' })
  const startEdit = (i) => { setEditingIdx(i); setDraft({ label: items[i].label || '' }) }
  const saveEdit = () => { 
    if (!draft.label.trim()) {
      deleteItem(editingIdx)
    } else {
      setItems(items.map((it, i) => i === editingIdx ? { ...it, ...draft } : it)); 
    }
    setEditingIdx(null) 
  }
  const deleteItem = (i) => { setItems(items.filter((_, idx) => idx !== i)); setEditingIdx(null) }
  const addItem = () => {
    const newIdx = items.length
    setItems([...items, { id: `item-${Date.now()}`, label: '' }])
    startEdit(newIdx)
  }
  return (
    <div>
      {items.map((item, i) => (
        <div key={item.id || i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid #E5E7EB' }}>
          <span style={{ color: '#9CA3AF', fontSize: '1rem', cursor: 'grab' }}><GripVertical size={16} /></span>
          {editingIdx === i ? (
            <div style={{ flex: 1, display: 'flex', gap: 8, alignItems: 'center' }}>
              <input value={draft.label} onChange={e => setDraft({ label: e.target.value })} placeholder="Untitled item" style={{ flex: 1, height: 36, padding: '0 12px', borderRadius: 6, border: '1px solid #0EA5B7', fontFamily: 'inherit', fontSize: '0.75rem', outline: 'none' }} autoFocus onKeyDown={e => e.key === 'Enter' && saveEdit()} />
              <button onClick={saveEdit} style={{ height: 36, padding: '0 16px', borderRadius: 6, border: 'none', background: '#0EA5B7', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600 }}>Save</button>
            </div>
          ) : (
            <div style={{ flex: 1, fontSize: '0.8rem', color: '#374151', fontFamily: 'inherit' }}>
              {item.label || 'Untitled item'}
            </div>
          )}
          {editingIdx !== i && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => startEdit(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', display: 'flex', alignItems: 'center' }}><Pencil size={14} /></button>
              <button onClick={() => deleteItem(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', display: 'flex', alignItems: 'center' }}><Trash2 size={14} /></button>
            </div>
          )}
        </div>
      ))}
      <button onClick={addItem} style={{ marginTop: 16, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
        <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#0EA5B7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 400, lineHeight: 1 }}>+</span>
        <span style={{ fontSize: '0.8rem', color: '#0EA5B7', fontWeight: 600, fontFamily: 'inherit' }}>{addLabel}</span>
      </button>
    </div>
  )
}
function CustomParagraph_Step2({ para, updatePara, deletePara }) {
  const [open, setOpen] = useState(true)
  return (
    <div style={{ paddingBottom: 24, borderBottom: '1px solid #E5E7EB', marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: '#9CA3AF', fontSize: '1rem' }}><GripVertical size={16} /></span>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Paragraph Title</span>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={() => setOpen(!open)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: '0.9rem' }}>{open ? '∧' : '∨'}</button>
          <button onClick={deletePara} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', alignItems: 'center' }}><Trash2 size={14} /></button>
        </div>
      </div>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ position: 'relative' }}>
            <input 
              value={para.title || ''} 
              onChange={e => updatePara({ ...para, title: e.target.value })} 
              placeholder="Enter paragraph title (e.g. Food)" 
              style={S_Step2.input} 
            />
            <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '0.75rem' }}>40</span>
          </div>
          <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
            <RichToolbar_Step2 />
            <textarea
              value={para.content || ''}
              onChange={e => updatePara({ ...para, content: e.target.value })}
              placeholder="Enter your custom paragraph here"
              rows={4}
              style={{ width: '100%', padding: '16px', border: 'none', fontFamily: 'inherit', fontSize: '0.8rem', outline: 'none', resize: 'vertical' }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
function Step2TripPage() {
  const { wizardData, updateWizardData } = useTripsStore()
  const d = wizardData
  const set = (key, val) => updateWizardData({ [key]: val })
  const includedItems = d.includedItems || []
  const notIncludedItems = d.notIncludedItems || []
  const customParagraphs = d.customParagraphs || []
  const addParagraph = () => {
    const updated = [...customParagraphs, { id: `para-${Date.now()}`, title: '', content: '' }]
    set('customParagraphs', updated)
  }
  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      {/* Form Content */}
      <div style={{ flex: 1, minWidth: 0, padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
        {/* Banner */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: '#F0FDFA', border: '1px solid #CCFBF1', borderRadius: 8, marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', fontSize: '0.65rem', fontWeight: 700, color: '#0D9488', background: '#CCFBF1', padding: '4px 8px', borderRadius: 4 }}>New <Sparkles size={12} style={{ marginLeft: 4 }} /></span>
            <span style={{ fontSize: '0.75rem', color: '#111', fontWeight: 500 }}>Build stunning trip pages in minutes</span>
          </div>
          <button style={{ padding: '6px 14px', borderRadius: 6, border: '1px solid #0EA5B7', background: '#fff', color: '#0EA5B7', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>→</span> Try New Editor
          </button>
        </div>
        {/* About this trip */}
        <div style={{ marginBottom: 24, paddingBottom: 24, borderBottom: '1px solid #E5E7EB' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>About this trip</span>
            <button style={{ background: 'none', border: 'none', color: '#9CA3AF', fontSize: '1rem', cursor: 'pointer' }}>∧</button>
          </div>
          <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
            <RichToolbar_Step2 />
            <textarea
              value={d.about || ''}
              onChange={e => set('about', e.target.value)}
              placeholder="Enter a short overview"
              rows={5}
              style={{ width: '100%', padding: '16px', border: 'none', fontFamily: 'inherit', fontSize: '0.8rem', outline: 'none', resize: 'vertical' }}
            />
          </div>
        </div>
        {/* Custom Paragraphs */}
        {customParagraphs.map((para, i) => (
          <CustomParagraph_Step2 
            key={para.id} 
            para={para} 
            updatePara={(p) => {
              const updated = customParagraphs.map((it, idx) => idx === i ? p : it)
              set('customParagraphs', updated)
            }}
            deletePara={() => {
              const updated = customParagraphs.filter((_, idx) => idx !== i)
              set('customParagraphs', updated)
            }}
          />
        ))}
        <button onClick={addParagraph} style={{ marginBottom: 32, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
          <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#0EA5B7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 400, lineHeight: 1 }}>+</span>
          <span style={{ fontSize: '0.8rem', color: '#0EA5B7', fontWeight: 600, fontFamily: 'inherit' }}>Add custom paragraph</span>
        </button>
        {/* What's Included */}
        <div style={{ marginBottom: 32, paddingBottom: 24, borderBottom: '1px solid #E5E7EB' }}>
          <label style={{ ...S_Step2.label, fontSize: '0.85rem' }}>What's Included?</label>
          <ItemList_Step2 items={includedItems} setItems={(items) => set('includedItems', items)} addLabel="Add included item" />
        </div>
        {/* What's Not Included */}
        <div style={{ marginBottom: 32, paddingBottom: 24, borderBottom: '1px solid #E5E7EB' }}>
          <label style={{ ...S_Step2.label, fontSize: '0.85rem' }}>What's not included?</label>
          <ItemList_Step2 items={notIncludedItems} setItems={(items) => set('notIncludedItems', items)} addLabel="Add not included item" />
        </div>
        {/* Overview & Brochure */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginBottom: 32 }}>
          <div>
            <label style={{ ...S_Step2.label, fontWeight: 500, marginBottom: 12 }}>Do you want to add an overview of the trip?</label>
            <ToggleYesNo_Step2 value={d.hasOverview || false} onChange={v => set('hasOverview', v)} />
          </div>
          <div>
            <label style={{ ...S_Step2.label, fontWeight: 500, marginBottom: 12 }}>Add your own brochure?</label>
            <ToggleYesNo_Step2 value={d.hasBrochure || false} onChange={v => set('hasBrochure', v)} />
          </div>
        </div>
      </div>
      {/* Right Sidebar Info */}
      <div style={{ width: 280, flexShrink: 0 }}>
        <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: '0.85rem', color: '#374151', fontWeight: 600 }}>Included Items</h4>
            <span style={{ color: '#0EA5B7', display: 'flex', alignItems: 'center' }}><Lightbulb size={20} /></span>
          </div>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6, fontFamily: 'inherit' }}>
            Add any included items (e.g. Accommodation, Food, Drinks, Internal Flights, Classes, Attractions).
          </p>
        </div>
      </div>
    </div>
  )
}

// --- Step3Packages.jsx ---
const S_Step3 = {
  label: { display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit', marginBottom: 8 },
  input: { width: '100%', height: 42, padding: '0 14px', borderRadius: 6, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', boxSizing: 'border-box', background: '#fff' },
  select: { width: '100%', height: 42, padding: '0 14px', borderRadius: 6, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', boxSizing: 'border-box', background: '#fff', appearance: 'none', cursor: 'pointer' }
}
function ToggleYesNo_Step3({ value, onChange }) {
  return (
    <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden' }}>
      {['Yes', 'No'].map(opt => (
        <button key={opt} onClick={() => onChange(opt === 'Yes')} style={{ height: 36, padding: '0 16px', border: 'none', cursor: 'pointer', background: (opt === 'Yes' ? value : !value) ? '#0EA5B7' : '#fff', color: (opt === 'Yes' ? value : !value) ? '#fff' : '#374151', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, borderRight: opt === 'Yes' ? '1px solid #E5E7EB' : 'none' }}>
          {opt}
        </button>
      ))}
    </div>
  )
}
function RichToolbar_Step3() {
  const btns = ['B', 'I', 'U', 'S', '≡', '🔗', '©']
  return (
    <div style={{ display: 'flex', gap: 8, padding: '10px 16px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
      {btns.map((b, i) => (
        <button key={i} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: '#9CA3AF', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{b}</button>
      ))}
    </div>
  )
}
function InfoLabel_Step3({ text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
      <label style={{ ...S_Step3.label, marginBottom: 0 }}>{text}</label>
      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', border: '1.5px solid #9CA3AF', color: '#9CA3AF', fontSize: '0.6rem', fontWeight: 700, cursor: 'help' }}>i</span>
    </div>
  )
}
function PackageForm_Step3({ pkg, onChange, onDelete, isLast }) {
  const [open, setOpen] = useState(true)
  const up = (field, val) => onChange({ ...pkg, [field]: val })
  return (
    <div style={{ paddingBottom: isLast ? 0 : 24, borderBottom: isLast ? 'none' : '1px solid #E5E7EB', marginBottom: isLast ? 0 : 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>Package name</span>
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={() => setOpen(!open)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: '0.9rem' }}>{open ? '∧' : '∨'}</button>
          {onDelete && <button onClick={onDelete} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', alignItems: 'center' }}><Trash2 size={14} /></button>}
        </div>
      </div>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Name & Desc */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ position: 'relative' }}>
              <input 
                value={pkg.name || ''} 
                onChange={e => up('name', e.target.value)} 
                placeholder="Enter package name (e.g. Europe Trip or Single Room)" 
                style={S_Step3.input} 
              />
              <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '0.75rem' }}>40</span>
            </div>
            <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
              <RichToolbar_Step3 />
              <textarea
                value={pkg.description || ''}
                onChange={e => up('description', e.target.value)}
                placeholder="Enter package description (optional)"
                rows={4}
                style={{ width: '100%', padding: '16px', border: 'none', fontFamily: 'inherit', fontSize: '0.8rem', outline: 'none', resize: 'vertical' }}
              />
            </div>
          </div>
          {/* Full price */}
          <div>
            <label style={S_Step3.label}>Full price per person</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input type="number" value={pkg.fullPrice || ''} onChange={e => up('fullPrice', e.target.value)} placeholder="0" style={{ ...S_Step3.input, width: 140 }} />
              <div style={{ position: 'relative', width: 90 }}>
                <select value={pkg.currency || 'USD'} onChange={e => up('currency', e.target.value)} style={S_Step3.select}>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
                <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#0EA5B7', fontSize: '0.7rem', pointerEvents: 'none' }}>▼</span>
              </div>
            </div>
          </div>
          {/* Add Deposit / Payment Plan */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <label style={S_Step3.label}>Add Deposit / Payment Plan</label>
              <ToggleYesNo_Step3 value={pkg.installmentEnabled !== false} onChange={v => up('installmentEnabled', v)} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
              <span style={{ fontSize: '0.75rem', color: '#6B7280', fontFamily: 'inherit' }}>€720.00 Deposit / 5 Payments</span>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', display: 'flex', alignItems: 'center' }}><Pencil size={14} /></button>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', display: 'flex', alignItems: 'center' }}><Trash2 size={14} /></button>
            </div>
          </div>
          {/* Connect resources */}
          <div>
            <label style={S_Step3.label}>Connect resources to a package?</label>
            <ToggleYesNo_Step3 value={pkg.connectResources || false} onChange={v => up('connectResources', v)} />
          </div>
          {/* Availability */}
          <div>
            <InfoLabel_Step3 text="Availability" />
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div style={{ position: 'relative', width: 220 }}>
                <select value={pkg.availability || 'Unlimited'} onChange={e => up('availability', e.target.value)} style={S_Step3.select}>
                  <option value="Unlimited">Unlimited</option>
                  <option value="Limited">Limited</option>
                </select>
                <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#0EA5B7', fontSize: '0.7rem', pointerEvents: 'none' }}>▼</span>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#6B7280', fontFamily: 'inherit' }}>{pkg.sold || 0} sold</span>
            </div>
          </div>
          {/* Participants per booking */}
          <div>
            <InfoLabel_Step3 text="Participants per booking" />
            <div style={{ position: 'relative', width: 90 }}>
              <select value={pkg.participantsMin || 1} onChange={e => up('participantsMin', Number(e.target.value))} style={S_Step3.select}>
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
              <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#0EA5B7', fontSize: '0.7rem', pointerEvents: 'none' }}>▼</span>
            </div>
          </div>
          {/* Booking deadline */}
          <div>
            <label style={S_Step3.label}>Is there a booking deadline?</label>
            <ToggleYesNo_Step3 value={pkg.hasBookingDeadline || false} onChange={v => up('hasBookingDeadline', v)} />
          </div>
        </div>
      )}
    </div>
  )
}
function Step3Packages() {
  const { wizardData, updateWizardData } = useTripsStore()
  const packages = wizardData.packages?.length ? wizardData.packages : [{ id: `pkg-${Date.now()}` }]
  const set = (pkgs) => updateWizardData({ packages: pkgs })
  const addPackage = () => set([...packages, { id: `pkg-${Date.now()}` }])
  const updatePackage = (i, pkg) => set(packages.map((p, idx) => idx === i ? pkg : p))
  const deletePackage = (i) => set(packages.filter((_, idx) => idx !== i))
  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      {/* Form Content */}
      <div style={{ flex: 1, minWidth: 0, padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
        {packages.map((pkg, i) => (
          <PackageForm_Step3 
            key={pkg.id} 
            pkg={pkg} 
            onChange={(p) => updatePackage(i, p)} 
            onDelete={packages.length > 1 ? () => deletePackage(i) : undefined}
            isLast={i === packages.length - 1}
          />
        ))}
        <button onClick={addPackage} style={{ marginTop: 24, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
          <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#0EA5B7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 400, lineHeight: 1 }}>+</span>
          <span style={{ fontSize: '0.8rem', color: '#0EA5B7', fontWeight: 600, fontFamily: 'inherit' }}>Add another package</span>
        </button>
      </div>
      {/* Right Sidebar Info */}
      <div style={{ width: 280, flexShrink: 0 }}>
        <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: '0.85rem', color: '#374151', fontWeight: 600 }}>Packages</h4>
            <span style={{ color: '#0EA5B7', display: 'flex', alignItems: 'center' }}><Lightbulb size={20} /></span>
          </div>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6, fontFamily: 'inherit', marginBottom: 16 }}>
            Create one package if your trip has the same price for all participants.
          </p>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6, fontFamily: 'inherit' }}>
            Create multiple packages if you have several different price points for your trip (e.g. different room types, different trip lengths).
          </p>
        </div>
      </div>
    </div>
  )
}

// --- Step4Addons.jsx ---
const S_Step4 = {
  label: { display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 12 },
  input: { height: 42, padding: '0 14px', borderRadius: 6, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', boxSizing: 'border-box', background: '#fff' },
  select: { height: 42, padding: '0 14px', borderRadius: 6, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', boxSizing: 'border-box', background: '#fff', appearance: 'none', cursor: 'pointer' },
  radioContainer: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, cursor: 'pointer' },
  radioUnchecked: { width: 16, height: 16, borderRadius: '50%', border: '2px solid #D1D5DB', boxSizing: 'border-box' },
  radioChecked: { width: 16, height: 16, borderRadius: '50%', border: '5px solid #0EA5B7', boxSizing: 'border-box' },
  radioLabel: { fontSize: '0.8rem', color: '#4B5563', fontFamily: 'inherit' }
}
function ToggleYesNo_Step4({ value, onChange }) {
  return (
    <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden', marginBottom: 16 }}>
      {['Yes', 'No'].map(opt => {
        const isActive = opt === 'Yes' ? value : !value
        return (
          <button 
            key={opt} 
            onClick={() => onChange(opt === 'Yes')} 
            style={{ 
              height: 36, padding: '0 16px', border: 'none', cursor: 'pointer', 
              background: isActive ? (opt === 'Yes' ? '#0EA5B7' : '#E5E7EB') : '#fff', 
              color: isActive ? (opt === 'Yes' ? '#fff' : '#374151') : '#6B7280', 
              fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, 
              borderRight: opt === 'Yes' ? '1px solid #E5E7EB' : 'none' 
            }}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}
function RadioOption_Step4({ label, checked, onClick, hasInfo }) {
  return (
    <div style={S_Step4.radioContainer} onClick={onClick}>
      <div style={checked ? S_Step4.radioChecked : S_Step4.radioUnchecked} />
      <span style={S_Step4.radioLabel}>{label}</span>
      {hasInfo && (
        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', border: '1.5px solid #9CA3AF', color: '#9CA3AF', fontSize: '0.6rem', fontWeight: 700, cursor: 'help' }}>?</span>
      )}
    </div>
  )
}
function AddonRow_Step4({ addon, onChange, onDelete }) {
  const [expanded, setExpanded] = useState(true)
  const up = (field, val) => onChange({ ...addon, [field]: val })
  return (
    <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden', marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: '#fff', cursor: 'pointer', borderBottom: expanded ? '1px solid #E5E7EB' : 'none' }} onClick={() => setExpanded(v => !v)}>
        <span style={{ color: '#9CA3AF', display: 'flex', alignItems: 'center' }}><GripVertical size={16} /></span>
        <span style={{ flex: 1, fontSize: '0.8rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>
          {addon.name || 'New Add-on'}
        </span>
        <span style={{ color: '#9CA3AF', fontSize: '0.9rem' }}>{expanded ? '∧' : '∨'}</span>
        <button onClick={e => { e.stopPropagation(); onDelete() }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', alignItems: 'center' }}><Trash2 size={14} /></button>
      </div>
      {expanded && (
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Add-on Name Input with Char Count */}
          <div style={{ position: 'relative' }}>
            <input value={addon.name || ''} onChange={e => up('name', e.target.value)} placeholder="Enter add-on name" style={{ ...S_Step4.input, width: '100%', paddingRight: 40 }} />
            <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF', fontSize: '0.7rem' }}>{addon.name?.length || 0}</span>
          </div>
          
          {/* Description Editor */}
          <div style={{ border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden' }}>
             <div style={{ display: 'flex', gap: 12, padding: '10px 16px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                 {['B', 'I', 'U', 'S', 'list-ul', 'list-ol', 'link', 'smile'].map((b, i) => (
                     <button key={i} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.9rem', color: '#6B7280', fontFamily: 'inherit', display: 'flex', alignItems: 'center' }}>
                        {b === 'list-ul' ? <List size={14} /> : b === 'list-ol' ? <ListOrdered size={14} /> : b === 'link' ? <LinkIcon size={14} /> : b === 'smile' ? <Smile size={14} /> : b}
                     </button>
                 ))}
             </div>
             <textarea style={{ width: '100%', height: 80, padding: 12, border: 'none', outline: 'none', fontFamily: 'inherit', fontSize: '0.8rem', resize: 'vertical' }} placeholder="Description..." value={addon.description || ''} onChange={e => up('description', e.target.value)} />
          </div>

          {/* Price and Type Columns */}
          <div style={{ display: 'flex', gap: 16 }}>
             <div style={{ flex: 1 }}>
                <label style={{ ...S_Step4.label, marginBottom: 8, fontSize: '0.75rem' }}>Price</label>
                <input type="number" min="0" value={addon.price || ''} onChange={e => up('price', e.target.value)} placeholder="0" style={{ ...S_Step4.input, width: '100%' }} />
             </div>
             <div style={{ flex: 1 }}>
                <label style={{ ...S_Step4.label, marginBottom: 8, fontSize: '0.75rem' }}>Add-on type</label>
                <div style={{ position: 'relative' }}>
                  <select value={addon.type || 'priced_per_booking'} onChange={e => up('type', e.target.value)} style={{ ...S_Step4.select, width: '100%' }}>
                     <option value="priced_per_booking">Priced per booking</option>
                     <option value="priced_per_participant">Priced per participant</option>
                  </select>
                  <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#0EA5B7', fontSize: '0.7rem', pointerEvents: 'none' }}>▼</span>
                </div>
             </div>
          </div>

          {/* Add Deposit / Payment Plan */}
          <div>
             <label style={{ ...S_Step4.label, marginBottom: 8, fontSize: '0.75rem' }}>Add Deposit / Payment Plan</label>
             <ToggleYesNo_Step4 value={addon.hasDeposit || false} onChange={v => up('hasDeposit', v)} />
          </div>

          {/* Availability */}
          <div>
             <label style={{ ...S_Step4.label, marginBottom: 8, fontSize: '0.75rem' }}>Availability</label>
             <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ position: 'relative', width: 90 }}>
                   <select value={addon.availability || 40} onChange={e => up('availability', Number(e.target.value))} style={{ ...S_Step4.select, width: '100%' }}>
                      <option value={40}>40</option>
                   </select>
                   <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#0EA5B7', fontSize: '0.7rem', pointerEvents: 'none' }}>▼</span>
                </div>
                <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>34 sold</span>
             </div>
          </div>

          {/* Is there a booking deadline? */}
          <div>
             <label style={{ ...S_Step4.label, marginBottom: 8, fontSize: '0.75rem' }}>Is there a booking deadline?</label>
             <ToggleYesNo_Step4 value={addon.hasDeadline || false} onChange={v => up('hasDeadline', v)} />
          </div>
        </div>
      )}
    </div>
  )
}
function Step4Addons() {
  const { wizardData, updateWizardData } = useTripsStore()
  const d = wizardData
  const addons = d.addons || []
  const set = (key, val) => updateWizardData({ [key]: val })
  const setAddons = (a) => set('addons', a)
  const addAddon = () => setAddons([...addons, { id: `addon-${Date.now()}`, name: '', price: '', enabled: true }])
  const updateAddon = (i, addon) => setAddons(addons.map((a, idx) => idx === i ? addon : a))
  const deleteAddon = (i) => setAddons(addons.filter((_, idx) => idx !== i))
  const offeringAddons = d.offeringAddons !== false
  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      {/* Form Content */}
      <div style={{ flex: 1, minWidth: 0, padding: '32px 32px 48px', border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
        {/* Add-ons Section */}
        <div style={{ marginBottom: 32 }}>
          <label style={S_Step4.label}>Are you offering add-ons?</label>
          <ToggleYesNo_Step4 value={offeringAddons} onChange={v => set('offeringAddons', v)} />
          {offeringAddons && (
            <div>
              {addons.map((addon, i) => (
                <AddonRow_Step4 key={addon.id} addon={addon} onChange={a => updateAddon(i, a)} onDelete={() => deleteAddon(i)} />
              ))}
              <button onClick={addAddon} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0 }}>
                <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#0EA5B7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 400, lineHeight: 1 }}>+</span>
                <span style={{ fontSize: '0.8rem', color: '#0EA5B7', fontWeight: 600, fontFamily: 'inherit' }}>Add add-on</span>
              </button>
            </div>
          )}
        </div>
        <div style={{ height: 1, background: '#E5E7EB', marginBottom: 32 }} />
        {/* Carbon Offset Section */}
        <div>
          <label style={S_Step4.label}>Are you offering a carbon offset?</label>
          <ToggleYesNo_Step4 value={d.carbonOffset || false} onChange={v => set('carbonOffset', v)} />
          {d.carbonOffset && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <RadioOption_Step4 
                label="Contribution is paid by participant" 
                checked={d.carbonPayer === 'participant' || !d.carbonPayer} 
                onClick={() => set('carbonPayer', 'participant')} 
              />
              <RadioOption_Step4 
                label="Contribution is paid by organizer" 
                checked={d.carbonPayer === 'organizer'} 
                onClick={() => set('carbonPayer', 'organizer')} 
                hasInfo 
              />
              <div style={{ marginTop: 12 }}>
                <label style={{ ...S_Step4.label, fontSize: '0.8rem', marginBottom: 8 }}>Percentage</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ position: 'relative', width: 70 }}>
                    <select value={d.carbonPercentage || 1} onChange={e => set('carbonPercentage', Number(e.target.value))} style={{ ...S_Step4.select, width: '100%' }}>
                      <option value={1}>1</option>
                      <option value={2}>2</option>
                      <option value={3}>3</option>
                      <option value={4}>4</option>
                      <option value={5}>5</option>
                    </select>
                    <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#0EA5B7', fontSize: '0.7rem', pointerEvents: 'none' }}>▼</span>
                  </div>
                  <div style={{ height: 42, padding: '0 16px', borderRadius: 6, border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', background: '#F9FAFB', color: '#374151', fontSize: '0.8rem', fontFamily: 'inherit' }}>
                    %
                  </div>
                  <span style={{ fontSize: '0.8rem', color: '#6B7280', fontFamily: 'inherit' }}>of the trip total</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Right Sidebar Info */}
      <div style={{ width: 280, flexShrink: 0 }}>
        <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: '0.85rem', color: '#374151', fontWeight: 600 }}>Offer a Carbon Offset</h4>
            <span style={{ color: '#0EA5B7', display: 'flex', alignItems: 'center' }}><Lightbulb size={20} /></span>
          </div>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6, fontFamily: 'inherit', marginBottom: 16 }}>
            Offering a carbon offset is a great way to help secure our planet's future.
          </p>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6, fontFamily: 'inherit' }}>
            We have partnered with Sustainable Travel International to purchase carbon offsets. <a href="#" style={{ color: '#0EA5B7', textDecoration: 'none' }}>Learn more</a>
          </p>
        </div>
      </div>
    </div>
  )
}

// --- Step5ParticipantInfo.jsx ---
const S_Step5 = {
  input: { width: '100%', height: 40, padding: '0 12px', borderRadius: 8, border: '1.5px solid #D1D5DB', fontFamily: 'inherit', fontSize: '0.78rem', color: '#111', outline: 'none', boxSizing: 'border-box', background: '#fff' },
  select: { width: '100%', height: 40, padding: '0 12px', borderRadius: 8, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.78rem', color: '#374151', outline: 'none', boxSizing: 'border-box', background: '#fff', appearance: 'none', cursor: 'pointer' },
  label: { display: 'block', fontSize: '0.65rem', fontWeight: 700, color: '#374151', fontFamily: 'inherit', marginBottom: 6 },
}
function ToggleYesNo_Step5({ value, onChange }) {
  return (
    <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden' }}>
      {['Yes', 'No'].map(opt => {
        const isActive = opt === 'Yes' ? value : !value
        return (
          <button 
            key={opt} 
            onClick={() => onChange(opt === 'Yes')} 
            style={{ 
              height: 34, padding: '0 16px', border: 'none', cursor: 'pointer', 
              background: isActive ? '#0EA5B7' : '#fff', 
              color: isActive ? '#fff' : '#374151', 
              fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, 
              borderRight: opt === 'Yes' ? '1px solid #E5E7EB' : 'none' 
            }}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}
function Modal_Step5({ title, onClose, children, width = 440 }) {
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 900 }} onClick={onClose} />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        onClick={e => e.stopPropagation()}
        style={{ position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', zIndex: 901, background: '#fff', borderRadius: 8, padding: '24px', width, maxWidth: '90vw', fontFamily: 'inherit', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }}>{title}</h3>
          <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: '1.2rem' }}>✕</button>
        </div>
        {children}
      </motion.div>
    </>
  )
}
function AddQuestionModal_Step5({ onSave, onClose }) {
  const [type, setType] = useState('text')
  const [text, setText] = useState('')
  const [required, setRequired] = useState(true)
  return (
    <Modal_Step5 title="Add Question" onClose={onClose} width={420}>
      <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 8 }}>Question Type</label>
          <select value={type} onChange={e => setType(e.target.value)} style={S_Step5.select}>
            <option value="text">Text Answer</option>
            <option value="textarea">Long Text</option>
            <option value="radio">Single Choice</option>
            <option value="checkbox">Multi Choice</option>
            <option value="dropdown">Dropdown</option>
          </select>
          <span style={{ position: 'absolute', right: 12, top: 38, pointerEvents: 'none', color: '#0EA5B7', fontSize: '0.7rem' }}>▼</span>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 8 }}>Required?</label>
          <ToggleYesNo_Step5 value={required} onChange={setRequired} />
        </div>
      </div>
      <div style={{ marginBottom: 24 }}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Your question" style={{ width: '100%', height: 42, padding: '0 14px', borderRadius: 6, border: '1px solid #E5E7EB', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', boxSizing: 'border-box' }} autoFocus />
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 16 }}>
        <button onClick={onClose} style={{ height: 40, padding: '0 24px', borderRadius: 6, border: '1.5px solid #0EA5B7', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 600, color: '#0EA5B7' }}>Cancel</button>
        <button onClick={() => { if (text.trim()) { onSave({ id: `q-${Date.now()}`, type, label: text, required, editable: true, collected: null }); onClose() } }} style={{ height: 40, padding: '0 24px', borderRadius: 6, border: 'none', background: '#22C55E', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 600, color: '#fff' }}>Save Question</button>
      </div>
    </Modal_Step5>
  )
}
function TaskBlock_Step5({ isCheckout, task, questions, showAddQ = true, onAddQ, onUpdateTask, onDeleteTask, onDeleteQ, onEditQ }) {
  const [expanded, setExpanded] = useState(true);
  const title = isCheckout ? "Checkout Info" : task.title;
  const subtitle = isCheckout ? "Information collected at checkout" : task.subtitle;
  const dueText = isCheckout ? "At checkout" : task.dueText;
  const lockText = isCheckout ? "Set lock date (optional)" : task.lockText;
  const remindersText = isCheckout ? null : task.remindersText;
  const dueColor = isCheckout ? '#9CA3AF' : '#0EA5B7';

  return (
    <div style={{ padding: '24px', border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff', marginBottom: 24 }}>
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
         {/* Left Side */}
         <div>
            {isCheckout ? (
              <h4 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 600, color: '#374151' }}>{title}</h4>
            ) : (
              <input 
                value={title} 
                onChange={e => onUpdateTask({ ...task, title: e.target.value })} 
                style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 600, color: '#374151', border: 'none', background: 'transparent', outline: 'none', width: '100%' }} 
                placeholder="Task title..."
              />
            )}
            <p style={{ margin: 0, fontSize: '0.75rem', color: '#6B7280' }}>{subtitle}</p>
         </div>
         {/* Right Side */}
         <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
            {/* Top Right Actions */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 8 }}>
               {!isCheckout && (
                 <>
                   <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', alignItems: 'center' }}><Pencil size={16} /></button>
                   <button onClick={onDeleteTask} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', alignItems: 'center' }}><Trash2 size={16} /></button>
                 </>
               )}
               <button onClick={() => setExpanded(!expanded)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', alignItems: 'center' }}>
                 {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
               </button>
            </div>
            {/* Metadata tags */}
            {dueText && (
               <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 600, color: dueColor }}>
                 <Clock size={14} /> Due: {dueText}
               </div>
            )}
            {lockText && (
               <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 600, color: '#0EA5B7' }}>
                 <Lock size={14} /> {lockText}
               </div>
            )}
            {remindersText && (
               <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', fontWeight: 600, color: '#F97316' }}>
                 <BellOff size={14} /> {remindersText}
               </div>
            )}
         </div>
      </div>
      
      {/* Questions List */}
      {expanded && (
        <>
          <div>
            {questions.map((q, i) => (
                <div key={q.id || i} style={{ display: 'flex', alignItems: 'center', padding: '14px 0', borderBottom: i < questions.length - 1 ? '1px solid #F3F4F6' : 'none' }}>
                    <span style={{ color: '#9CA3AF', display: 'flex', alignItems: 'center', marginRight: 16, cursor: 'grab' }}><GripVertical size={16} /></span>
                    <span style={{ flex: 1, fontSize: '0.8rem', fontWeight: 600, color: '#4B5563', fontFamily: 'inherit' }}>
                      {q.label} {q.required && <span style={{ color: '#EF4444' }}>*</span>}
                    </span>
                    {q.editable ? (
                      <div style={{ display: 'flex', gap: 16, color: '#9CA3AF' }}>
                        <span style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }} onClick={() => onEditQ && onEditQ(q.id)}><Pencil size={14} /></span>
                        <span style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }} onClick={() => onDeleteQ && onDeleteQ(q.id)}><Trash2 size={14} /></span>
                        <span style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}><ArrowUpDown size={14} /></span>
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{q.defaultText}</span>
                    )}
                </div>
            ))}
          </div>
          
          {showAddQ && (
            <button onClick={onAddQ} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, padding: 0, marginTop: 24 }}>
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: '#0EA5B7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', fontWeight: 400, lineHeight: 1 }}>+</span>
              <span style={{ fontSize: '0.8rem', color: '#0EA5B7', fontWeight: 600, fontFamily: 'inherit' }}>Add question</span>
            </button>
          )}
        </>
      )}
    </div>
  )
}

function Step5ParticipantInfo() {
  const { wizardData, updateWizardData } = useTripsStore()
  const d = wizardData
  
  const defaultCheckoutQs = [
    { id: 'cq1', label: 'First Name', required: true, editable: false, defaultText: 'Collected by default' },
    { id: 'cq2', label: 'Last Name', required: true, editable: false, defaultText: 'Collected by default' },
    { id: 'cq3', label: 'Email', required: true, editable: false, defaultText: 'Collected by default' },
    { id: 'cq4', label: 'DNI o N° Pasaporte', required: true, editable: true },
    { id: 'cq5', label: 'Teléfono', required: true, editable: true },
    { id: 'cq6', label: 'Dirección', required: true, editable: true },
    { id: 'cq7', label: 'Notas', required: false, editable: true },
  ]
  const checkoutQs = d.checkoutQuestions || defaultCheckoutQs

  const defaultTasks = [
    {
      id: 'task1',
      title: 'Cuéntanos sobre ti',
      subtitle: 'Information collected after checkout',
      dueText: 'Right after checkout',
      lockText: 'Set lock date (optional)',
      remindersText: 'Auto-reminders inactive',
      questions: [
        { id: 't1q1', label: 'Tienes dificultades de movilidad?', required: true, editable: true },
        { id: 't1q2', label: 'Tienes restricciones alimenticias?', required: true, editable: true },
        { id: 't1q3', label: 'Presentas alguna enfermedad?', required: true, editable: true },
        { id: 't1q4', label: '¿Con quien compartirás habitación?', required: true, editable: true },
        { id: 't1q5', label: 'Si deseas una factura a otro nombre / empresa, especifica: Razón social / VAT / Dirección / Teléfono.', required: true, editable: true },
      ]
    },
    {
      id: 'task2',
      title: 'Google Review',
      subtitle: 'Information collected after checkout',
      dueText: 'Jun 18, 2026',
      lockText: 'Set lock date (optional)',
      remindersText: null,
      questions: [
        { id: 't2q1', label: 'Comparte tu opinión con nosotros, déjanos una review en Google', required: true, editable: true },
      ]
    }
  ]
  const tasks = d.tasks && d.tasks.length > 0 ? d.tasks : defaultTasks;

  const [activeTaskForNewQ, setActiveTaskForNewQ] = useState(null) // 'checkout' or taskId

  const setCheckoutQs = (qs) => updateWizardData({ checkoutQuestions: qs })
  const setTasks = (t) => updateWizardData({ tasks: t })

  const handleAddQuestion = (q) => {
    if (activeTaskForNewQ === 'checkout') {
      setCheckoutQs([...checkoutQs, q])
    } else {
      setTasks(tasks.map(t => t.id === activeTaskForNewQ ? { ...t, questions: [...t.questions, q] } : t))
    }
  }

  const handleDeleteCheckoutQ = (qid) => setCheckoutQs(checkoutQs.filter(q => q.id !== qid))
  
  const handleUpdateTask = (updatedTask) => setTasks(tasks.map(t => t.id === updatedTask.id ? updatedTask : t))
  const handleDeleteTask = (tid) => setTasks(tasks.filter(t => t.id !== tid))
  const handleDeleteTaskQ = (tid, qid) => setTasks(tasks.map(t => t.id === tid ? { ...t, questions: t.questions.filter(q => q.id !== qid) } : t))

  const handleAddNewTask = () => {
    const newTask = {
      id: `task-${Date.now()}`,
      title: 'New Task',
      subtitle: 'Information collected after checkout',
      dueText: 'Specify date',
      lockText: 'Set lock date (optional)',
      remindersText: 'Auto-reminders inactive',
      questions: []
    }
    setTasks([...tasks, newTask])
  }
  
  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      {/* Form Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        
        <TaskBlock_Step5 
          isCheckout={true}
          questions={checkoutQs}
          onAddQ={() => setActiveTaskForNewQ('checkout')}
          onDeleteQ={handleDeleteCheckoutQ}
        />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: '#9CA3AF', fontFamily: 'inherit', marginBottom: 24 }}>
          <span style={{ flex: 1, height: 1, background: '#F3F4F6' }}></span>
          <span style={{ padding: '0 12px' }}>After booking is confirmed</span>
          <span style={{ flex: 1, height: 1, background: '#F3F4F6' }}></span>
        </div>

        {tasks.map(task => (
          <TaskBlock_Step5 
            key={task.id}
            task={task}
            questions={task.questions}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={() => handleDeleteTask(task.id)}
            onDeleteQ={(qid) => handleDeleteTaskQ(task.id, qid)}
            onAddQ={() => setActiveTaskForNewQ(task.id)}
          />
        ))}

        <button onClick={handleAddNewTask} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '16px 24px', background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit' }}>
          <span style={{ width: 22, height: 22, borderRadius: '4px', background: '#E0F2FE', color: '#0EA5B7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ClipboardList size={14} /></span>
          <span style={{ fontSize: '0.85rem', color: '#0EA5B7', fontWeight: 600 }}>Add another task</span>
        </button>

      </div>

      {/* Right Sidebar Info */}
      <div style={{ width: 280, flexShrink: 0 }}>
        <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: '0.85rem', color: '#374151', fontWeight: 600 }}>Participant Info</h4>
            <span style={{ color: '#0EA5B7', display: 'flex', alignItems: 'center' }}><Lightbulb size={20} /></span>
          </div>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6, fontFamily: 'inherit' }}>
            Gather information from participants either at checkout or afterwards. When collecting info afterwards you can set due dates and follow up with auto-reminders.
          </p>
        </div>
      </div>
      <AnimatePresence>
        {activeTaskForNewQ && <AddQuestionModal_Step5 onSave={handleAddQuestion} onClose={() => setActiveTaskForNewQ(null)} />}
      </AnimatePresence>
    </div>
  )
}

// --- Step6ESignature.jsx ---
const S_Step6 = {
  label: { display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 12 },
  radioContainer: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, cursor: 'pointer' },
  radioUnchecked: { width: 16, height: 16, borderRadius: '50%', border: '2px solid #D1D5DB', boxSizing: 'border-box' },
  radioChecked: { width: 16, height: 16, borderRadius: '50%', border: '5px solid #0EA5B7', boxSizing: 'border-box' },
  radioLabel: { fontSize: '0.8rem', color: '#4B5563', fontFamily: 'inherit' }
}
function ToggleYesNo_Step6({ value, onChange }) {
  return (
    <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden', marginBottom: 16 }}>
      {['Yes', 'No'].map(opt => {
        const isActive = opt === 'Yes' ? value : !value
        return (
          <button 
            key={opt} 
            onClick={() => onChange(opt === 'Yes')} 
            style={{ 
              height: 36, padding: '0 16px', border: 'none', cursor: 'pointer', 
              background: isActive ? '#0EA5B7' : '#fff', 
              color: isActive ? '#fff' : '#374151', 
              fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, 
              borderRight: opt === 'Yes' ? '1px solid #E5E7EB' : 'none' 
            }}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}
function RadioOption_Step6({ label, checked, onClick, hasInfo }) {
  return (
    <div style={S_Step6.radioContainer} onClick={onClick}>
      <div style={checked ? S_Step6.radioChecked : S_Step6.radioUnchecked} />
      <span style={S_Step6.radioLabel}>{label}</span>
      {hasInfo && (
        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', border: '1.5px solid #9CA3AF', color: '#9CA3AF', fontSize: '0.6rem', fontWeight: 700, cursor: 'help' }}>i</span>
      )}
    </div>
  )
}
function InfoLabel_Step6({ text }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
      <label style={{ ...S_Step6.label, marginBottom: 0 }}>{text}</label>
      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', border: '1.5px solid #9CA3AF', color: '#9CA3AF', fontSize: '0.6rem', fontWeight: 700, cursor: 'help' }}>i</span>
    </div>
  )
}
function Step6ESignature() {
  const { wizardData, updateWizardData } = useTripsStore()
  const d = wizardData
  const set = (key, val) => updateWizardData({ [key]: val })
  const eSign = d.eSignature || {}
  const setESig = (updates) => set('eSignature', { ...eSign, ...updates })
  const enabled = eSign.enabled !== false
  const hasDoc = !!eSign.documentName
  return (
    <div style={{ display: 'flex', gap: 32, maxWidth: 940, margin: '0 auto', width: '100%' }}>
      {/* Form Content */}
      <div style={{ flex: 1, minWidth: 0, padding: 32, border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
        <div style={{ marginBottom: 24 }}>
          {/* Main prompt */}
          <div style={{ marginBottom: 24 }}>
            <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 8 }}>
              Would you like to upload a document to be signed?
            </span>
            <p style={{ margin: '0 0 16px', fontSize: '0.75rem', color: '#6B7280', fontFamily: 'inherit' }}>
              The signature will be placed at the bottom of the footer on the last page of your document.
            </p>
            <ToggleYesNo_Step6 value={enabled} onChange={v => setESig({ enabled: v })} />
          </div>
          {enabled && (
            <>
              {/* Document upload */}
              {!hasDoc ? (
                <div style={{ marginBottom: 32 }}>
                  <button onClick={() => setESig({ documentName: 'Waiver_Release.pdf' })} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 42, width: '100%', background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, color: '#374151', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                    <span style={{ display: 'flex', alignItems: 'center' }}><Upload size={16} /></span> Upload Document
                  </button>
                  <p style={{ marginTop: 8, fontSize: '0.7rem', color: '#9CA3AF', fontFamily: 'inherit' }}>PDF only | Up to 25 MB</p>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', border: '1px solid #E5E7EB', borderRadius: 6, marginBottom: 32 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ color: '#6B7280', display: 'flex', alignItems: 'center' }}><FileText size={16} /></span>
                    <span style={{ fontSize: '0.8rem', color: '#374151', fontWeight: 500 }}>{eSign.documentName}</span>
                  </div>
                  <button onClick={() => setESig({ documentName: null })} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: '1rem' }}>✕</button>
                </div>
              )}
              {/* Who should sign */}
              <div style={{ marginBottom: 32 }}>
                <InfoLabel_Step6 text="Who should sign the document:" />
                <RadioOption_Step6 
                  label="Everyone" 
                  checked={(eSign.whoSigns || 'everyone') === 'everyone'} 
                  onClick={() => setESig({ whoSigns: 'everyone' })} 
                />
                <RadioOption_Step6 
                  label="Buyer only" 
                  checked={eSign.whoSigns === 'buyer_only'} 
                  onClick={() => setESig({ whoSigns: 'buyer_only' })} 
                />
              </div>
              {/* When the signature is due */}
              <div>
                <label style={S_Step6.label}>When the signature is due:</label>
                <RadioOption_Step6 
                  label="Mandatory before checkout" 
                  checked={eSign.timing === 'before_checkout'} 
                  onClick={() => setESig({ timing: 'before_checkout' })} 
                />
                <RadioOption_Step6 
                  label="Right after checkout" 
                  checked={(eSign.timing || 'after_checkout') === 'after_checkout'} 
                  onClick={() => setESig({ timing: 'after_checkout' })} 
                />
                {(eSign.timing || 'after_checkout') === 'after_checkout' && (
                  <div style={{ marginTop: 12, padding: '16px', background: '#fff', borderRadius: 8, border: '1.5px solid #0EA5B7', display: 'flex', gap: 12 }}>
                    <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#0EA5B7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, flexShrink: 0, marginTop: 2 }}>
                      i
                    </div>
                    <div>
                      <p style={{ margin: '0 0 4px', fontSize: '0.75rem', color: '#4B5563', fontFamily: 'inherit', lineHeight: 1.6 }}>
                        After checkout, the buyer is prompted to sign. All participants will receive an email with a link to sign.
                      </p>
                      <a href="#" style={{ fontSize: '0.75rem', color: '#0EA5B7', textDecoration: 'none', fontFamily: 'inherit' }}>Learn more</a>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      {/* Right Sidebar Info */}
      <div style={{ width: 280, flexShrink: 0 }}>
        <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: '24px', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h4 style={{ margin: 0, fontSize: '0.85rem', color: '#374151', fontWeight: 600 }}>Document eSignatures</h4>
            <span style={{ color: '#0EA5B7', display: 'flex', alignItems: 'center' }}><Lightbulb size={20} /></span>
          </div>
          <p style={{ margin: 0, fontSize: '0.75rem', color: '#6B7280', lineHeight: 1.6, fontFamily: 'inherit', marginBottom: 16 }}>
            We've integrated legally-binding eSignatures into the booking & payment process on WeTravel. This feature provides you with additional peace of mind and offers your customers a hassle-free signing experience. To learn more about setting up eSignature documents, click <a href="#" style={{ color: '#0EA5B7', textDecoration: 'none' }}>here</a>
          </p>
        </div>
      </div>
    </div>
  )
}

// --- Step7Settings.jsx ---
const S_Step7 = {
  label: { display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit', marginBottom: 16 },
  subLabel: { display: 'block', fontSize: '0.8rem', color: '#6B7280', fontFamily: 'inherit', marginBottom: 12 },
  radioContainer: { display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' },
  radioUnchecked: { width: 16, height: 16, borderRadius: '50%', border: '2px solid #D1D5DB', boxSizing: 'border-box' },
  radioChecked: { width: 16, height: 16, borderRadius: '50%', border: '5px solid #0EA5B7', boxSizing: 'border-box' },
  radioLabel: { fontSize: '0.8rem', color: '#4B5563', fontFamily: 'inherit' }
}
function ToggleYesNo_Step7({ value, onChange }) {
  return (
    <div style={{ display: 'inline-flex', border: '1px solid #E5E7EB', borderRadius: 6, overflow: 'hidden' }}>
      {['Yes', 'No'].map(opt => {
        const isActive = opt === 'Yes' ? value : !value
        return (
          <button 
            key={opt} 
            onClick={() => onChange(opt === 'Yes')} 
            style={{ 
              height: 36, padding: '0 16px', border: 'none', cursor: 'pointer', 
              background: isActive ? '#E5E7EB' : '#fff', 
              color: '#374151', 
              fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, 
              borderRight: opt === 'Yes' ? '1px solid #E5E7EB' : 'none' 
            }}
          >
            {opt}
          </button>
        )
      })}
    </div>
  )
}
function RadioOption_Step7({ label, checked, onClick, hasInfo }) {
  return (
    <div style={S_Step7.radioContainer} onClick={onClick}>
      <div style={checked ? S_Step7.radioChecked : S_Step7.radioUnchecked} />
      <span style={S_Step7.radioLabel}>{label}</span>
      {hasInfo && (
        <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', border: '1.5px solid #9CA3AF', color: '#9CA3AF', fontSize: '0.6rem', fontWeight: 700, cursor: 'help' }}>i</span>
      )}
    </div>
  )
}
function RichToolbar_Step7() {
  const btns = ['B', 'I', 'U', 'S', '≡', '🔗', '©']
  return (
    <div style={{ display: 'flex', gap: 8, padding: '10px 16px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
      {btns.map((b, i) => (
        <button key={i} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem', color: '#9CA3AF', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{b}</button>
      ))}
    </div>
  )
}
function Step7Settings() {
  const { wizardData, updateWizardData } = useTripsStore()
  const d = wizardData
  const set = (key, val) => updateWizardData({ [key]: val })
  const settings = d.settings || {}
  const setSetting = (key, val) => set('settings', { ...settings, [key]: val })
  return (
    <div style={{ maxWidth: 760, margin: '0 auto', width: '100%' }}>
      <div style={{ padding: '32px 32px 48px', border: '1px solid #E5E7EB', borderRadius: 8, background: '#fff' }}>
        {/* Welcome message */}
        <div style={{ marginBottom: 32 }}>
          <label style={S_Step7.label}>Welcome Message</label>
          <div style={{ border: '1px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
            <RichToolbar_Step7 />
            <textarea
              value={settings.welcomeMessage || ''}
              onChange={e => setSetting('welcomeMessage', e.target.value)}
              placeholder='Add a custom "Welcome" message when people book this trip'
              rows={5}
              style={{ width: '100%', padding: '16px', border: 'none', fontFamily: 'inherit', fontSize: '0.8rem', color: '#111', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
            />
          </div>
        </div>
        <div style={{ height: 1, background: '#E5E7EB', marginBottom: 32 }} />
        {/* Who pays the fees */}
        <div style={{ marginBottom: 32 }}>
          <label style={S_Step7.label}>Who pays the fees?</label>
          <div style={{ marginBottom: 24 }}>
            <span style={S_Step7.subLabel}>Payment fees (when applicable) are paid by:</span>
            <div style={{ display: 'flex', gap: 24 }}>
              <RadioOption_Step7 
                label="Organizer" 
                checked={settings.whoPays === 'organizer'} 
                onClick={() => setSetting('whoPays', 'organizer')} 
              />
              <RadioOption_Step7 
                label="Participant" 
                checked={(settings.whoPays || 'participant') === 'participant'} 
                onClick={() => setSetting('whoPays', 'participant')} 
                hasInfo
              />
            </div>
          </div>
          <div>
            <span style={S_Step7.subLabel}>WeTravel fee is paid by:</span>
            <div style={{ display: 'flex', gap: 24 }}>
              <RadioOption_Step7 
                label="Organizer" 
                checked={settings.howFee === 'organizer'} 
                onClick={() => setSetting('howFee', 'organizer')} 
              />
              <RadioOption_Step7 
                label="Participant" 
                checked={(settings.howFee || 'participant') === 'participant'} 
                onClick={() => setSetting('howFee', 'participant')} 
              />
            </div>
          </div>
        </div>
        <div style={{ height: 1, background: '#E5E7EB', marginBottom: 32 }} />
        {/* Allow contributions */}
        <div style={{ marginBottom: 32 }}>
          <label style={S_Step7.label}>Allow participants to accept contributions?</label>
          <ToggleYesNo_Step7 value={settings.allowContributions || false} onChange={v => setSetting('allowContributions', v)} />
        </div>
        <div style={{ height: 1, background: '#E5E7EB', marginBottom: 32 }} />
        {/* Discount codes */}
        <div>
          <label style={S_Step7.label}>Are you offering discount codes that apply <strong>only</strong> to this trip?</label>
          <div style={{ marginBottom: 16 }}>
            <ToggleYesNo_Step7 value={settings.offerDiscounts || false} onChange={v => setSetting('offerDiscounts', v)} />
          </div>
          {/* Global discounts info box */}
          <div style={{ padding: '16px 20px', background: '#fff', borderRadius: 8, border: '1.5px solid #0EA5B7', display: 'flex', gap: 12 }}>
            <div style={{ width: 16, height: 16, borderRadius: '50%', background: '#0EA5B7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, flexShrink: 0, marginTop: 2 }}>
              i
            </div>
            <div>
              <p style={{ margin: '0 0 4px', fontSize: '0.8rem', color: '#4B5563', fontFamily: 'inherit', lineHeight: 1.6 }}>
                Want to create discounts that work across all your trips?
              </p>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#6B7280', fontFamily: 'inherit', lineHeight: 1.6 }}>
                Create and manage <a href="#" style={{ color: '#0EA5B7', textDecoration: 'none' }}>Global Discounts.</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


// --- Main Wizard ---

const WIZARD_STEPS = [
  { label: 'Trip Basics', component: Step1Basics },
  { label: 'Trip Page', component: Step2TripPage },
  { label: 'Packages', component: Step3Packages },
  { label: 'Add-ons', component: Step4Addons },
  { label: 'Participant Info', component: Step5ParticipantInfo },
  { label: 'eSignature', component: Step6ESignature },
  { label: 'Settings', component: Step7Settings },
]

function StepCircle({ number, status }) {
  const isCompleted = status === 'completed'
  const isActive = status === 'active'
  return (
    <div style={{
      width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: '0.65rem', fontWeight: 700, fontFamily: 'inherit',
      background: isCompleted ? '#16A34A' : isActive ? '#2346C8' : '#E5E7EB',
      color: isCompleted || isActive ? '#fff' : '#9CA3AF',
      border: isActive ? '2px solid #2346C8' : 'none',
    }}>
      {isCompleted ? '✓' : number}
    </div>
  )
}

function ConfirmModal({ title, onClose, children }) {
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 620 }}
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}
        transition={{ duration: 0.16 }}
        style={{ position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', zIndex: 621, background: '#fff', borderRadius: 12, padding: '24px', width: 420, maxWidth: '90vw', fontFamily: 'inherit', boxShadow: '0 16px 48px rgba(0,0,0,0.15)' }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, color: '#111', fontFamily: 'inherit' }}>{title}</h3>
          <button onClick={onClose} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: '1.1rem' }}>✕</button>
        </div>
        {children}
      </motion.div>
    </>
  )
}

export default function CreateTripWizard() {
  const {
    isWizardOpen, wizardStep, setWizardStep, closeWizard,
    saveDraft, autoSaveDraft, publishFromWizard, editingTripId, wizardData, openPreview,
  } = useTripsStore()

  const [autoSaveMsg, setAutoSaveMsg] = useState('')
  const [autoSaveTime, setAutoSaveTime] = useState(null)
  const [confirmClose, setConfirmClose] = useState(false)
  const [showPublishConfirm, setShowPublishConfirm] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [hasUnsaved, setHasUnsaved] = useState(false)
  const [prevStep, setPrevStep] = useState(wizardStep)

  useEffect(() => {
    if (!isWizardOpen) return
    const timer = setInterval(() => {
      setAutoSaveTime(new Date())
      setAutoSaveMsg('Saved as draft just now')
      setHasUnsaved(false)
    }, 30000)
    return () => clearInterval(timer)
  }, [isWizardOpen])

  useEffect(() => {
    if (isWizardOpen) setHasUnsaved(true)
  }, [wizardData])

  const isDir = wizardStep > prevStep
  useEffect(() => { setPrevStep(wizardStep) }, [wizardStep])

  const goToStep = (n) => {
    if (n >= 1 && n <= 7) setWizardStep(n)
  }

  const handleClose = () => {
    if (Object.keys(wizardData).length > 0) setConfirmClose(true)
    else closeWizard()
  }

  const handlePublish = () => {
    setShowPublishConfirm(true)
  }

  const handlePreview = async () => {
    if (!editingTripId) {
      const trip = await autoSaveDraft()
      if (trip) openPreview(trip.id)
    } else {
      openPreview(editingTripId)
    }
  }

  const StepComponent = WIZARD_STEPS[wizardStep - 1]?.component

  const completedSteps = wizardStep - 1
  const stepsLeft = 7 - wizardStep

  if (!isWizardOpen) return null

  return (
    <>
      <motion.div
        key="wiz-bg"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 500, backdropFilter: 'blur(2px)' }}
        onClick={handleClose}
      />

      <motion.div
        key="wiz-panel"
        initial={{ opacity: 0, y: '2%' }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: '2%' }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        onClick={e => e.stopPropagation()}
        style={{
          position: 'fixed', inset: 0, zIndex: 501,
          fontFamily: "'Poppins', sans-serif",
          background: '#fff',
          overflowY: 'auto',
          paddingBottom: 80
        }}
      >
        {/* Header matching screenshot */}
        <div style={{ height: 70, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 40px', marginBottom: 40 }}>
           <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
             <div style={{ width: 36, height: 36, background: '#111', color: '#fff', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.2rem' }}>a</div>
             <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#111', letterSpacing: '-0.02em' }}>artchitectours</div>
           </div>
           <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
             <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', letterSpacing: '0.05em' }}>ARTCHITECTOURS</span>
             <div style={{ width: 1, height: 32, background: '#E5E7EB', margin: '0 8px' }} />
             <button onClick={handleClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', display: 'flex', alignItems: 'center' }}><Bell size={18} /></button>
             <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#F3F4F6', border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF', fontSize: '0.8rem', fontWeight: 600 }}>A</div>
           </div>
        </div>

        <div style={{ maxWidth: 1160, margin: '0 auto', display: 'flex', gap: 40, alignItems: 'flex-start', padding: '0 20px' }}>
          {/* Left Sidebar */}
          <div style={{ width: 220, flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
            <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 32 }}>
              {WIZARD_STEPS.map((step, idx) => {
                const n = idx + 1
                const isActive = n === wizardStep
                const isDone = n < wizardStep
                const status = isDone ? 'completed' : isActive ? 'active' : 'pending'
                return (
                  <button
                    key={n}
                    onClick={() => goToStep(n)}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                      padding: '12px 16px', border: 'none', background: 'none',
                      cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                    }}
                  >
                    <StepCircle number={n} status={status} />
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: isActive ? '#0EA5B7' : isDone ? '#16A34A' : '#9CA3AF', fontFamily: 'inherit', flex: 1 }}>
                      {step.label}
                    </span>
                    {isActive && <span style={{ color: '#0EA5B7', fontSize: '1.1rem' }}>›</span>}
                  </button>
                )
              })}
            </nav>

            <div style={{ padding: '0 16px' }}>
              <button
                onClick={handlePreview}
                style={{ width: '100%', height: 42, borderRadius: 8, border: '1px solid #0EA5B7', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, color: '#0EA5B7', marginBottom: 12 }}
              >
                Preview
              </button>
              <button
                onClick={handlePublish}
                style={{ width: '100%', height: 42, borderRadius: 8, border: 'none', background: '#0EA5B7', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.75rem', fontWeight: 600, color: '#fff' }}
              >
                Publish
              </button>

              {stepsLeft > 0 && (
                <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#0EA5B7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, flexShrink: 0, marginTop: 2 }}>!</div>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#6B7280', fontFamily: 'inherit', lineHeight: 1.4 }}>
                    {stepsLeft} step{stepsLeft > 1 ? 's' : ''} left before you can publish
                  </p>
                </div>
              )}
              {hasUnsaved && editingTripId && (
                <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#0EA5B7', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 700, flexShrink: 0, marginTop: 2 }}>!</div>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#6B7280', fontFamily: 'inherit', lineHeight: 1.4 }}>
                    You have unpublished changes.
                    <button onClick={handlePublish} style={{ display: 'block', color: '#0EA5B7', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.7rem', fontFamily: 'inherit', padding: 0, textDecoration: 'underline', marginTop: 4 }}>
                      Discard changes
                    </button>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Content */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={wizardStep}
                initial={{ opacity: 0, x: isDir ? 16 : -16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: isDir ? -16 : 16 }}
                transition={{ duration: 0.2 }}
                style={{ width: '100%' }}
              >
                {StepComponent && <StepComponent />}
              </motion.div>
            </AnimatePresence>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 24 }}>
              {wizardStep < 7 ? (
                <button
                  onClick={() => { goToStep(wizardStep + 1); autoSaveDraft(); }}
                  style={{ height: 42, padding: '0 32px', borderRadius: 6, border: 'none', background: '#16A34A', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  Next
                </button>
              ) : (
                <button
                  onClick={() => setShowPublishConfirm(true)}
                  style={{ height: 42, padding: '0 32px', borderRadius: 6, border: 'none', background: '#16A34A', color: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  Publish Trip
                </button>
              )}
              
              <span style={{ fontSize: '0.7rem', color: '#9CA3AF', fontFamily: 'inherit' }}>
                {autoSaveMsg || (editingTripId ? 'Saved as draft 5 minutes ago' : 'Saved as draft just now')}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Confirm close */}
      <AnimatePresence>
        {confirmClose && (
          <ConfirmModal title="Discard Changes?" onClose={() => setConfirmClose(false)}>
            <p style={{ margin: '0 0 20px', fontSize: '0.75rem', color: '#6B7280', fontFamily: 'inherit', lineHeight: 1.6 }}>
              You have unsaved changes. Save as a draft before closing, or discard your progress.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setConfirmClose(false)} style={{ flex: 1, height: 40, borderRadius: 8, border: '1.5px solid #D1D5DB', background: '#fff', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 700, color: '#374151' }}>Cancel</button>
              <button onClick={() => { saveDraft(); setConfirmClose(false) }} style={{ flex: 1, height: 40, borderRadius: 8, border: 'none', background: '#2346C8', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 700, color: '#fff' }}>Save Draft</button>
              <button onClick={() => { closeWizard(); setConfirmClose(false) }} style={{ flex: 1, height: 40, borderRadius: 8, border: 'none', background: '#FEF2F2', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 700, color: '#E8554A' }}>Discard</button>
            </div>
          </ConfirmModal>
        )}
      </AnimatePresence>

      {/* Publish confirm */}
      <AnimatePresence>
        {showPublishConfirm && (
          <ConfirmModal title="Publish Trip" onClose={() => setShowPublishConfirm(false)}>
            <p style={{ margin: '0 0 16px', fontSize: '0.75rem', color: '#6B7280', fontFamily: 'inherit', lineHeight: 1.6 }}>
              Publishing will make <strong>{wizardData.title || 'this trip'}</strong> live and visible to participants.
            </p>
            <div style={{ padding: '12px 14px', background: '#F0F2FA', borderRadius: 8, marginBottom: 16 }}>
              {[
                { label: 'Trip', value: wizardData.title || '—' },
                { label: 'Destination', value: wizardData.destination || '—' },
                { label: 'Price', value: wizardData.price ? `$${wizardData.price}` : '—' },
              ].map(row => (
                <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: '0.62rem', fontWeight: 700, color: '#9CA3AF', fontFamily: 'inherit', textTransform: 'uppercase' }}>{row.label}</span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#111', fontFamily: 'inherit' }}>{row.value}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setShowPublishConfirm(false)} disabled={publishing} style={{ flex: 1, height: 40, borderRadius: 8, border: '1.5px solid #D1D5DB', background: '#fff', cursor: publishing ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 700, color: '#374151' }}>Cancel</button>
              <button
                disabled={publishing}
                onClick={async () => {
                  setPublishing(true)
                  await publishFromWizard()
                  setPublishing(false)
                  setShowPublishConfirm(false)
                }}
                style={{ flex: 2, height: 40, borderRadius: 8, border: 'none', background: publishing ? '#86EFAC' : '#16A34A', cursor: publishing ? 'not-allowed' : 'pointer', fontFamily: 'inherit', fontSize: '0.68rem', fontWeight: 700, color: '#fff' }}
              >
                {publishing ? 'Publishing…' : 'Publish Now'}
              </button>
            </div>
          </ConfirmModal>
        )}
      </AnimatePresence>
    </>
  )
}
