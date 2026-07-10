import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import LogInteractionPage from './pages/LogInteractionPage'
import InteractionHistoryPage from './pages/InteractionHistoryPage'
import HCPDirectoryPage from './pages/HCPDirectoryPage'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/log" replace />} />
        <Route path="/log" element={<LogInteractionPage />} />
        <Route path="/history" element={<InteractionHistoryPage />} />
        <Route path="/hcps" element={<HCPDirectoryPage />} />
      </Routes>
    </Layout>
  )
}
