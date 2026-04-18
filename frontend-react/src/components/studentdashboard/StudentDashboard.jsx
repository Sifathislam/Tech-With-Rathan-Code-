import React from 'react'
import Header from './Header'
import Sidebar from './Sidebar'
const StudentDashboard = ({children}) => {
  return ( 
    <>
      <main>
        
        <Header />
        <section className="pt-0">
          <div className="container">
            <div className="row">
              
              <Sidebar />
              
              {/* Main content START */}
              <div className="col-xl-9">
              {children}
              </div>{/* Row END */}
            </div>
          </div>
        </section>
        {/*Page content END */}
      </main>

    </>
  )
}

export default StudentDashboard