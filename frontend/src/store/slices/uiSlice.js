import { createSlice } from '@reduxjs/toolkit'

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    logMode: 'form',       // 'form' | 'chat'
    sidebarOpen: true,
    activeTab: 'log',      // 'log' | 'history' | 'tools'
  },
  reducers: {
    setLogMode: (s, a) => { s.logMode = a.payload },
    toggleSidebar: (s) => { s.sidebarOpen = !s.sidebarOpen },
    setActiveTab: (s, a) => { s.activeTab = a.payload },
  },
})

export const { setLogMode, toggleSidebar, setActiveTab } = uiSlice.actions
export default uiSlice.reducer
