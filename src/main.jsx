import React from 'react';
import ReactDOM from 'react-dom/client';
import { ConfigProvider } from 'antd';
import { PublicClientApplication } from '@azure/msal-browser';
import { MsalProvider } from '@azure/msal-react';
import App from './App.jsx';
import './styles.css';

const msalConfig = {
  auth: {
    clientId: import.meta.env.VITE_ENTRA_CLIENT_ID || 'YOUR_SINGLE_TENANT_CLIENT_ID',
    authority: `https://login.microsoftonline.com/${import.meta.env.VITE_ENTRA_TENANT_ID || 'YOUR_TENANT_ID'}`,
    redirectUri: window.location.origin,
  },
  cache: { cacheLocation: 'sessionStorage', storeAuthStateInCookie: false },
};
const msalInstance = new PublicClientApplication(msalConfig);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MsalProvider instance={msalInstance}>
      <ConfigProvider theme={{ token: { colorPrimary: '#635bff', borderRadius: 10, fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', colorText: '#20243a' } }}>
        <App />
      </ConfigProvider>
    </MsalProvider>
  </React.StrictMode>,
);
