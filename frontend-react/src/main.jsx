import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import './App.css'
import { CartProvider } from './CartContext.jsx'
// import { UserProvider } from './UserContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UserProvider } from './providers/UserContext.jsx'
import { Helmet } from 'react-helmet'
import { HelmetProvider } from 'react-helmet-async'
const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById('root')).render(
   <HelmetProvider>
    <CartProvider>
    <UserProvider>
      <QueryClientProvider client={queryClient}>
      <App />
      </QueryClientProvider>
    </UserProvider>
    </CartProvider>
    </HelmetProvider>
  ,
)
