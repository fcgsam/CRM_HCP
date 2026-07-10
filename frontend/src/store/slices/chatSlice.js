import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../api'

export const sendChatMessage = createAsyncThunk('chat/send', async ({ message, hcpId, history }) => {
  const { data } = await api.post('/chat/', {
    message,
    hcp_id: hcpId,
    conversation_history: history,
  })
  return { userMessage: message, ...data }
})

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [],   // { role, content, action_taken, structured_data }
    loading: false,
    error: null,
  },
  reducers: {
    clearChat: (s) => { s.messages = []; s.error = null },
    addUserMessage: (s, a) => {
      s.messages.push({ role: 'user', content: a.payload })
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendChatMessage.pending, (s) => { s.loading = true; s.error = null })
      .addCase(sendChatMessage.fulfilled, (s, a) => {
        s.loading = false
        s.messages.push({
          role: 'assistant',
          content: a.payload.response,
          action_taken: a.payload.action_taken,
          interaction_id: a.payload.interaction_id,
          structured_data: a.payload.structured_data,
        })
      })
      .addCase(sendChatMessage.rejected, (s, a) => {
        s.loading = false
        s.error = a.error.message
        s.messages.push({ role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' })
      })
  },
})

export const { clearChat, addUserMessage } = chatSlice.actions
export default chatSlice.reducer
