import React from 'react';
import ReactDOM from 'react-dom/client';
import LoginApp from './LoginApp.jsx';
import '@banker/shared/styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <LoginApp onSuccess={(payload) => console.log('login success', payload)} />
);
