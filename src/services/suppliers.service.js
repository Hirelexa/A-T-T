import api from '../lib/api'

export const createSupplier = async (data) => {
  const res = await api.post('/suppliers', data)
  return res.data
}

export const getSuppliers = async (params) => {
  const res = await api.get('/suppliers', { params })
  return res.data
}

export const getSupplier = async (id) => {
  const res = await api.get(`/suppliers/${id}`)
  return res.data
}

export const addSupplierService = async (supplierId, data) => {
  const res = await api.post(`/suppliers/${supplierId}/services`, data)
  return res.data
}

export const getSupplierServices = async (supplierId) => {
  const res = await api.get(`/suppliers/${supplierId}/services`)
  return res.data
}
