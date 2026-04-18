import React from 'react'

const SkeletonLoaderCourseList = () => {
  return (
    <div className="skeleton-card">
            <div className="skeleton-image"></div>
            <div className="skeleton-body">
                <div className="skeleton-title"></div>
                <div className="skeleton-line"></div>
                <div className="skeleton-line"></div>
            </div>
            <div className="skeleton-footer">
                <div className="skeleton-line skeleton-line-short"></div>
                <div className="skeleton-line skeleton-line-short"></div>
            </div>
        </div>
  )
}

export default SkeletonLoaderCourseList