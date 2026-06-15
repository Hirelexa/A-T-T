import api from '../lib/api'

export const createStripeIntent = async (data) => {
  const res = await api.post('/payments/stripe/create-intent', data)
  return res.data
}

export const createPaypalOrder = async (data) => {
  const res = await api.post('/payments/paypal/create-order', data)
  return res.data
}

export const capturePaypalOrder = async (data) => {
  const res = await api.post('/payments/paypal/capture', data)
  return res.data
}

export const createDiscount = async (data) => {
  const res = await api.post('/payments/discounts', data)
  return res.data
}

export const validateDiscount = async (data) => {
  const res = await api.post('/payments/discounts/validate', data)
  return res.data
}
