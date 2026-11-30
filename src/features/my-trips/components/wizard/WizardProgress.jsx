import { Check } from 'lucide-react'
const STEPS = [
  { number: 1, label: 'Basics' },
  { number: 2, label: 'Trip Page' },
  { number: 3, label: 'Packages' },
  { number: 4, label: 'Add-ons' },
  { number: 5, label: 'Participants' },
  { number: 6, label: 'eSignature' },
  { number: 7, label: 'Settings' },
]

export default function WizardProgress({ currentStep, onStepClick }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, overflowX: 'auto', paddingBottom: 2 }}>
      {STEPS.map((step, idx) => {
        const done = step.number < currentStep
        const active = step.number === currentStep
        return (
          <div key={step.number} style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            <button
              onClick={() => onStepClick && onStepClick(step.number)}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                gap: 4, background: 'none', border: 'none', cursor: onStepClick ? 'pointer' : 'default',
                padding: '0 4px',
              }}
            >
              <div style={{
                width: 32, height: 32, borderRadius: '50%', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                background: done ? '#000' : active ? '#2563EB' : '#F0F2FA',
                border: `2px solid ${done ? '#000' : active ? '#2563EB' : '#D1D5DB'}`,
                color: done || active ? '#fff' : '#9CA3AF',
                fontSize: '0.72rem', fontWeight: 700, fontFamily: 'inherit',
                transition: 'all 0.2s',
              }}>
                {done ? <Check size={14} strokeWidth={3} /> : step.number}
              </div>
              <span style={{
                fontSize: '0.58rem', fontWeight: active ? 700 : 500,
                color: active ? '#2563EB' : done ? '#000' : '#9CA3AF',
                fontFamily: 'inherit', letterSpacing: '0.04em', textTransform: 'uppercase',
                whiteSpace: 'nowrap',
              }}>
                {step.label}
              </span>
            </button>
            {idx < STEPS.length - 1 && (
              <div style={{
                height: 2, width: 24, background: done ? '#000' : '#E5E7EB',
                flexShrink: 0, marginTop: -14, transition: 'background 0.3s',
              }} />
            )}
          </div>
        )
      })}
    </div>
  )
}
