import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import './index.css';
import LandingPage from './pages/LandingPage';
import MatchWord from './pages/MatchWord';

const theme = {
  token: {
    colorPrimary: '#FF6B9D',
    borderRadius: 16,
    fontFamily: '"Nunito", "Noto Sans SC", system-ui, sans-serif',
  },
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ConfigProvider theme={theme}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/match-word" element={<MatchWord />} />
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  </React.StrictMode>
);
