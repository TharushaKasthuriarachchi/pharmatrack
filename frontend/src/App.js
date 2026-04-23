import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import ChatBot from './components/ChatBot';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import FleetMonitoring from './pages/FleetMonitoring';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import LiveMonitor from './pages/LiveMonitor';
import './index.css';

function ProtectedLayout({ children }) {
  const user = localStorage.getItem('pharmatrack_user');
  if (!user) return <Navigate to="/login" replace />;
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
      <ChatBot />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/live" element={
          <ProtectedLayout><LiveMonitor /></ProtectedLayout>
        } />
        <Route path="/dashboard" element={
          <ProtectedLayout><Dashboard /></ProtectedLayout>
        } />
        <Route path="/fleet" element={
          <ProtectedLayout><FleetMonitoring /></ProtectedLayout>
        } />
        <Route path="/analytics" element={
          <ProtectedLayout><Analytics /></ProtectedLayout>
        } />
        <Route path="/settings" element={
          <ProtectedLayout><Settings /></ProtectedLayout>
        } />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
