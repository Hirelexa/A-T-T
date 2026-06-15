import api from '../lib/api'

// Pages
export const createPage = async (data) => {
  const res = await api.post('/cms/pages', data)
  return res.data
}

export const getPages = async (params) => {
  const res = await api.get('/cms/pages', { params })
  return res.data
}

export const getPage = async (slug) => {
  const res = await api.get(`/cms/pages/${slug}`)
  return res.data
}

export const updatePage = async (slug, data) => {
  const res = await api.put(`/cms/pages/${slug}`, data)
  return res.data
}

// Blog Posts
export const createPost = async (data) => {
  const res = await api.post('/cms/posts', data)
  return res.data
}

export const getPosts = async (params) => {
  const res = await api.get('/cms/posts', { params })
  return res.data
}

export const getPost = async (slug) => {
  const res = await api.get(`/cms/posts/${slug}`)
  return res.data
}

export const updatePost = async (slug, data) => {
  const res = await api.put(`/cms/posts/${slug}`, data)
  return res.data
}
