import React from 'react';
import ReactDOM from 'react-dom/client';
import CardApp from './CardApp.jsx';
import '@banker/shared/styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <CardApp onSuccess={(payload) => console.log('card success', payload)} />
);
