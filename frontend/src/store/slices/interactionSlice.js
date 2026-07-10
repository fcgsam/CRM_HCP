import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api'

export const fetchInteractions = createAsyncThunk('interactions/fetchAll', async (hcpId) => {
  const url = hcpId ? `/interactions/?hcp_id=${hcpId}` : '/interactions/'
  const { data } = await api.get(url)
  return data
})

export const createInteraction = createAsyncThunk('interactions/create', async (payload) => {
  const { data } = await api.post('/interactions/', payload)
  return data
})

export const updateInteraction = createAsyncThunk('interactions/update', async ({ id, payload }) => {
  const { data } = await api.put(`/interactions/${id}`, payload)
  return data
})

export const deleteInteraction = createAsyncThunk('interactions/delete', async (id) => {
  await api.delete(`/interactions/${id}`)
  return id
})

export const logInteractionTool = createAsyncThunk('interactions/logTool', async (payload) => {
  const { data } = await api.post('/tools/log-interaction', payload)
  return data
})

export const editInteractionTool = createAsyncThunk('interactions/editTool', async (payload) => {
  const { data } = await api.post('/tools/edit-interaction', payload)
  return data
})

const interactionSlice = createSlice({
  name: 'interactions',
  initialState: {
    list: [],
    loading: false,
    error: null,
    lastLogged: null,
  },
  reducers: {
    clearLastLogged: (s) => { s.lastLogged = null },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInteractions.pending, (s) => { s.loading = true })
      .addCase(fetchInteractions.fulfilled, (s, a) => { s.loading = false; s.list = a.payload })
      .addCase(fetchInteractions.rejected, (s, a) => { s.loading = false; s.error = a.error.message })
      .addCase(createInteraction.fulfilled, (s, a) => { s.list.unshift(a.payload) })
      .addCase(updateInteraction.fulfilled, (s, a) => {
        const idx = s.list.findIndex(i => i.id === a.payload.id)
        if (idx !== -1) s.list[idx] = a.payload
      })
      .addCase(deleteInteraction.fulfilled, (s, a) => {
        s.list = s.list.filter(i => i.id !== a.payload)
      })
      .addCase(logInteractionTool.fulfilled, (s, a) => { s.lastLogged = a.payload })
      .addCase(editInteractionTool.fulfilled, (s, a) => {
        const idx = s.list.findIndex(i => i.id === a.payload.interaction_id)
        if (idx !== -1) s.list[idx] = { ...s.list[idx], ...a.payload }
      })
  },
})

export const { clearLastLogged } = interactionSlice.actions
export default interactionSlice.reducer
