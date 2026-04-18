import React from 'react'

const DashboardNameSkeleton = () => {
  return (
      <>
          <style>
              {`
        .skeleton-loading {
            background-color: #eeeeee1a; /* Light gray background */
            border-radius: 4px;     /* Optional rounded corners */
            animation: skeleton-loading 1s linear infinite alternate;
            }
    
            @keyframes skeleton-loading {
            0% { opacity: 1; }
            100% { opacity: 0.7; }
        `}
          </style>

          <div className="card bg-transparent card-body pb-0 px-0 mt-2 mt-sm-0">
              <div className="row d-sm-flex justify-sm-content-between mt-2 mt-md-0">

                  {/* Avatar Placeholder */}
                  <div className="col-auto">
                      <div className="avatar avatar-xxl position-relative mt-n3">
                          <div className="avatar-img rounded-circle border border-3 shadow skeleton-loading"></div>
                          <span className="badge text-bg-light rounded-pill position-absolute top-50 start-100 translate-middle mt-4 mt-md-5 ms-n3 skeleton-loading"></span>
                      </div>
                  </div>

                  {/* Profile Info Placeholders */}
                  <div className="col d-sm-flex justify-content-between align-items-center">
                      <div>
                          <div className="my-1 fs-4 skeleton-loading" style={{ width: '350px', height: '10px' }}></div>
                          <ul className="list-inline mb-0">
                              <li className="list-inline-item me-3 mb-1 mb-sm-0">
                                  <div className="my-1 fs-4 skeleton-loading" style={{ width: '200px', height: '10px' }}></div>
                              </li>
                              {/* Repeat similar placeholder structure for other list items */}
                          </ul>
                      </div>

                      {/* Button Placeholder */}
                      <div className="mt-2 mt-sm-0">
                          <div className="btn btn-light skeleton-loading" style={{ width: '150px' }}></div>
                      </div>
                  </div>
              </div>
          </div>
      </>
  )
}

export default DashboardNameSkeleton