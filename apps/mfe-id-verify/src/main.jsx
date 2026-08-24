import React from 'react';
import ReactDOM from 'react-dom/client';
import IdApp from './IdApp.jsx';
import '@banker/shared/styles.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <IdApp onSuccess={(payload) => console.log('id success', payload)} />
);
