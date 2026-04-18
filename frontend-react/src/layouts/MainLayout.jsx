import React from 'react'
import Header from '../components/Header'
import { Outlet, useLocation } from 'react-router-dom'
import Footer from '../components/Footer'

const MainLayout = () => {
  const location = useLocation();

  // Define an array of route paths where you don't want to render Header and Footer
  const excludedRoutes = ['/login', '/register'];

  // Check if the current route is in the excludedRoutes array
  const shouldRenderHeaderAndFooter = !excludedRoutes.includes(location.pathname);

  return (
    <>
        {shouldRenderHeaderAndFooter && <Header />}
        <Outlet />
        {shouldRenderHeaderAndFooter && <Footer />}
    </>
  )
}

export default MainLayout