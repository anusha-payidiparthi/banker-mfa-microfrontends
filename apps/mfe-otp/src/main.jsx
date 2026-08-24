import React from 'react';
import ReactDOM from 'react-dom/client';
import OtpApp from './OtpApp.jsx';
import '@banker/shared/styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <OtpApp onSuccess={(payload) => console.log('otp success', payload)} />
);
