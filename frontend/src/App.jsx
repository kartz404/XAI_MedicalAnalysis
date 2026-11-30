import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Auth from './components/Auth';
import HomePage from './pages/HomePage';
import AnalysisPage from './pages/AnalysisPage';
import ProfilePage from './pages/ProfilePage';
import ArchivePage from './pages/ArchivePage';
import PrescriptionScanner from './pages/PrescriptionScanner';
import MappingPage from './pages/MappingPage';
import './modern.css';

const App = () => {
  const [token, setToken] = useState(localStorage.getItem('token') || null);

  const handleLogin = (newToken) => {
    setToken(newToken);
    localStorage.setItem('token', newToken);
  };

  const handleLogout = () => {
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user_profile');
  };

  if (!token) {
    return <Auth onLogin={handleLogin} />;
  }

  return (
    <Router>
      <div className="modern-bg min-h-screen text-white font-sans selection:bg-teal-500 selection:text-white pb-20">
        <Navbar onLogout={handleLogout} />

        <Routes>
          <Route path="/" element={<HomePage token={token} />} />
          <Route path="/analyze" element={<AnalysisPage token={token} />} />
          <Route path="/prescription-scanner" element={<PrescriptionScanner token={token} />} />
          <Route path="/map-records" element={<MappingPage token={token} />} />
          <Route path="/archive" element={<ArchivePage token={token} />} />
          <Route path="/profile" element={<ProfilePage token={token} />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
