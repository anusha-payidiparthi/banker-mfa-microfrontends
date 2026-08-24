import React from 'react';
import ReactDOM from 'react-dom/client';
import DashboardApp from './DashboardApp.jsx';
import '@banker/shared/styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <DashboardApp user={{ fullName: 'Demo Banker', role: 'relationship_manager' }} />
);
