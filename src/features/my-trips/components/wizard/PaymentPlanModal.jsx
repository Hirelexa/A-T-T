import { useState, useEffect } from 'react'
import { X, Calendar as CalendarIcon } from 'lucide-react'
import DateInput from '../../../../components/DateInput'
import { addDaysISO, todayISO } from '../../../../utils/dates'

// The modal stays mounted in the wizard and toggles `isOpen`, so the hooks live
// in the body component: returning early before them made React throw
// ("Rendered more hooks than during the previous render") the moment the
// "Configure Payment Plan" button opened it. Mounting the body on open also
// re-reads `initialPlan` every time the modal is opened.
export function PaymentPlanModal({ isOpen, ...props }) {
  if (!isOpen) return null
  return <PaymentPlanModalBody {...props} />
}

function PaymentPlanModalBody({
  onClose,
  onSave,
  initialPlan,
  packagePrice = 0,
  currency = 'EUR',
}) {
  const currencySymbol = currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '€'

  // Default payments count: 3 (or initialPlan.numberOfPayments)
  const [numberOfPayments, setNumberOfPayments] = useState(
    initialPlan?.numberOfPayments || initialPlan?.installmentCount || 3
  )

  const [depositAmount, setDepositAmount] = useState(() => {
    if (initialPlan?.depositAmount != null && initialPlan.depositAmount !== '') {
      return Number(initialPlan.depositAmount)
    }
    return packagePrice > 0 ? Math.round(packagePrice * 0.15) : 600
  })

  const [allowPartialPayment, setAllowPartialPayment] = useState(
    initialPlan?.allowPartialPayment ?? true
  )
  const [enableAutoBilling, setEnableAutoBilling] = useState(
    initialPlan?.enableAutoBilling ?? true
  )
  const [autoAdjustLateBookings, setAutoAdjustLateBookings] = useState(
    initialPlan?.autoAdjustLateBookings ?? false
  )

  // Payment schedule rows array: [{ name: '1st Payment', dueDate: 'YYYY-MM-DD', amount: 1330 }]
  const [schedule, setSchedule] = useState([])

  // Initialize or re-balance schedule whenever numberOfPayments or depositAmount changes
  useEffect(() => {
    const count = Number(numberOfPayments) || 1
    const total = Number(packagePrice) || (depositAmount + count * 1330)
    const remaining = Math.max(0, total - Number(depositAmount || 0))
    const installmentPerPayment = count > 0 ? Math.round(remaining / count) : 0


    const existingScheduleMap = new Map(
      (initialPlan?.schedule || []).map((s) => [s.name, s])
    )

    const newSchedule = []
    for (let i = 1; i <= count; i++) {
      const isLast = i === count
      let name = ''
      if (count === 1) {
        name = 'Final Payment'
      } else if (isLast) {
        name = 'Final Payment'
      } else if (i === 1) {
        name = '1st Payment'
      } else if (i === 2) {
        name = '2nd Payment'
      } else if (i === 3) {
        name = '3rd Payment'
      } else {
        name = `${i}th Payment`
      }

      // Default date: 30 days * i in future if no existing date
      // Local calendar date (never toISOString(), which is UTC — off by one day).
      const defaultDateStr = addDaysISO(todayISO(), 30 * i)

      const existing = existingScheduleMap.get(name) || existingScheduleMap.get(i.toString())

      // Last payment absorbs rounding diff
      let amt = installmentPerPayment
      if (isLast && count > 1) {
        const sumPrevious = installmentPerPayment * (count - 1)
        amt = Math.max(0, remaining - sumPrevious)
      }

      newSchedule.push({
        name,
        dueDate: existing?.dueDate || defaultDateStr,
        amount: existing?.amount != null ? Number(existing.amount) : amt,
      })
    }

    setSchedule(newSchedule)
  }, [numberOfPayments, depositAmount, packagePrice])

  const handleScheduleChange = (index, field, value) => {
    setSchedule((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  const calculatedTotal =
    Number(depositAmount || 0) +
    schedule.reduce((sum, item) => sum + Number(item.amount || 0), 0)

  const handleSave = () => {
    const fullSchedule = [
      {
        name: 'Deposit',
        dueDate: 'Due at booking',
        amount: Number(depositAmount || 0),
      },
      ...schedule.map((s) => ({
        ...s,
        amount: Number(s.amount || 0),
      })),
    ]

    const planData = {
      depositAmount: Number(depositAmount || 0),
      numberOfPayments: Number(numberOfPayments),
      installmentCount: Number(numberOfPayments),
      allowPartialPayment,
      enableAutoBilling,
      autoAdjustLateBookings,
      schedule: fullSchedule,
    }

    onSave(planData)
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        overflowY: 'auto',
      }}
    >
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          width: '100%',
          maxWidth: 540,
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          padding: 24,
          fontFamily: 'inherit',
          position: 'relative',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1F2937', margin: 0 }}>
            {initialPlan?.schedule?.length ? 'Edit Payment Plan' : 'Add Payment Plan'}
          </h2>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        <a
          href="#learn"
          onClick={(e) => e.preventDefault()}
          style={{ fontSize: '0.8rem', color: '#2563EB', textDecoration: 'none', fontWeight: 500, display: 'inline-block', marginBottom: 20 }}
        >
          Learn how payment plans work
        </a>

        {/* Section 1: Number of Payments */}
        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#1F2937', marginBottom: 2 }}>
            Number of payments
          </label>
          <span style={{ display: 'block', fontSize: '0.75rem', color: '#6B7280', marginBottom: 10 }}>
            Deposit plus
          </span>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(6, 1fr)',
              gap: 6,
            }}
          >
            {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => {
              const selected = numberOfPayments === n
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNumberOfPayments(n)}
                  style={{
                    height: 36,
                    borderRadius: 6,
                    border: selected ? 'none' : '1px solid #E5E7EB',
                    backgroundColor: selected ? '#2563EB' : '#FFFFFF',
                    color: selected ? '#FFFFFF' : '#374151',
                    fontWeight: selected ? 700 : 500,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {n}
                </button>
              )
            })}
          </div>
        </div>

        {/* Section 2: Payment dates */}
        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: '#1F2937', marginBottom: 14 }}>
            Payment dates
          </label>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Deposit Row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', minWidth: 100 }}>
                Deposit
              </span>
              <span style={{ fontSize: '0.8rem', color: '#6B7280', flex: 1 }}>
                Due at booking
              </span>
              <div style={{ position: 'relative', width: 140 }}>
                <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: '0.85rem' }}>
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  min="0"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(Number(e.target.value))}
                  style={{
                    width: '100%',
                    height: 38,
                    paddingLeft: 24,
                    paddingRight: 10,
                    borderRadius: 6,
                    border: '1px solid #D1D5DB',
                    fontSize: '0.85rem',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* Installment Rows */}
            {schedule.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#374151', minWidth: 100 }}>
                  {item.name}
                </span>
                <div style={{ position: 'relative', flex: 1, maxWidth: 160 }}>
                  <DateInput
                    aria-label={`${item.name} due date`}
                    value={item.dueDate}
                    onChange={(e) => handleScheduleChange(idx, 'dueDate', e.target.value)}
                    style={{
                      width: '100%',
                      height: 38,
                      paddingLeft: 10,
                      paddingRight: 10,
                      borderRadius: 6,
                      border: '1px solid #D1D5DB',
                      fontSize: '0.8rem',
                      color: '#374151',
                      boxSizing: 'border-box',
                      outline: 'none',
                      fontFamily: 'inherit',
                    }}
                  />
                </div>
                <div style={{ position: 'relative', width: 140 }}>
                  <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: '0.85rem' }}>
                    {currencySymbol}
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={item.amount}
                    onChange={(e) => handleScheduleChange(idx, 'amount', Number(e.target.value))}
                    style={{
                      width: '100%',
                      height: 38,
                      paddingLeft: 24,
                      paddingRight: 10,
                      borderRadius: 6,
                      border: '1px solid #D1D5DB',
                      fontSize: '0.85rem',
                      boxSizing: 'border-box',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Checkboxes */}
        <div style={{ borderTop: '1px solid #F3F4F6', paddingTop: 16, marginBottom: 24 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, cursor: 'pointer', fontSize: '0.8rem', color: '#374151', fontWeight: 500 }}>
            <input
              type="checkbox"
              checked={allowPartialPayment}
              onChange={(e) => setAllowPartialPayment(e.target.checked)}
              style={{ accentColor: '#2563EB', width: 16, height: 16 }}
            />
            Allow partial payment
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', border: '1px solid #9CA3AF', color: '#9CA3AF', fontSize: '0.6rem', fontWeight: 700 }}>i</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, cursor: 'pointer', fontSize: '0.8rem', color: '#374151', fontWeight: 500 }}>
            <input
              type="checkbox"
              checked={enableAutoBilling}
              onChange={(e) => setEnableAutoBilling(e.target.checked)}
              style={{ accentColor: '#2563EB', width: 16, height: 16 }}
            />
            Enable auto-billing
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 14, height: 14, borderRadius: '50%', border: '1px solid #9CA3AF', color: '#9CA3AF', fontSize: '0.6rem', fontWeight: 700 }}>i</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, cursor: 'pointer', fontSize: '0.8rem', color: '#374151', fontWeight: 500 }}>
            <input
              type="checkbox"
              checked={autoAdjustLateBookings}
              onChange={(e) => setAutoAdjustLateBookings(e.target.checked)}
              style={{ accentColor: '#2563EB', width: 16, height: 16 }}
            />
            Auto-adjust payment plan for late bookings
          </label>

          <p style={{ margin: 0, paddingLeft: 24, fontSize: '0.72rem', color: '#9CA3AF', leading: 1.4 }}>
            If a traveler books after a payment date has passed, the missed amounts are spread across the remaining payments.
          </p>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #E5E7EB', paddingTop: 16 }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1F2937' }}>
            Total:{' '}
            <span>
              {currencySymbol}
              {calculatedTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                height: 40,
                padding: '0 20px',
                borderRadius: 8,
                border: '1px solid #D1D5DB',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              style={{
                height: 40,
                padding: '0 20px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: '#22C55E',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              Save Plan
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
