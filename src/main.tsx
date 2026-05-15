import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { Dashboard } from './Dashboard';
import './styles/global.css';

const checkoutRoot = document.getElementById('events-root');
const dashboardRoot = document.getElementById('events-dashboard-root');

if (checkoutRoot) {
  ReactDOM.createRoot(checkoutRoot).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

if (dashboardRoot) {
  ReactDOM.createRoot(dashboardRoot).render(
    <React.StrictMode>
      <Dashboard />
    </React.StrictMode>,
  );
}
