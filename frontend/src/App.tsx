import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import DashboardPage from './pages/DashboardPage'
import {
  HistoryPage, InterviewRoomPage, InterviewSetupPage, LoginPage,
  ReportsPage,
} from './pages/CorePages'
import { RegisterPage, ResumePage } from './pages/AccountPages'
import AboutPage from './pages/AboutPage'

export default function App() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<DashboardPage />} />
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/resumes" element={<ResumePage />} />
    <Route path="/interview/setup" element={<InterviewSetupPage />} />
    <Route path="/interview/room" element={<InterviewRoomPage />} />
    <Route path="/history" element={<HistoryPage />} />
    <Route path="/reports" element={<ReportsPage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></BrowserRouter>
}