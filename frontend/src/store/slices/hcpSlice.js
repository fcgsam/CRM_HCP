import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api'

export const fetchHCPs = createAsyncThunk('hcps/fetchAll', async () => {
  const { data } = await api.get('/hcps/')
  return data
})

export const createHCP = createAsyncThunk('hcps/create', async (payload) => {
  const { data } = await api.post('/hcps/', payload)
  return data
})

const hcpSlice = createSlice({
  name: 'hcps',
  initialState: { list: [], loading: false, error: null, selected: null },
  reducers: {
    selectHCP: (state, action) => { state.selected = action.payload },
    clearSelected: (state) => { state.selected = null },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHCPs.pending, (s) => { s.loading = true; s.error = null })
      .addCase(fetchHCPs.fulfilled, (s, a) => { s.loading = false; s.list = a.payload })
      .addCase(fetchHCPs.rejected, (s, a) => { s.loading = false; s.error = a.error.message })
      .addCase(createHCP.fulfilled, (s, a) => { s.list.push(a.payload) })
  },
})

export const { selectHCP, clearSelected } = hcpSlice.actions
export default hcpSlice.reducer
