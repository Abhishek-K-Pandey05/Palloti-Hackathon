import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ChargingProvider } from './context/ChargingContext';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ChargingProvider>
          <App />
        </ChargingProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
