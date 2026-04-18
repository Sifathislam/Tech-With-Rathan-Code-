import React from 'react'
import ClassicCourseList from '../components/ClassicCourseList'
import SEO from '../components/SEO'
import BannerCourse from './BannerCourse'

const Courses = () => {
  return (
    <>
    <SEO
        title="Courses"
        description="Browse our online programming courses: Python basics, Django web development, Django REST API, and Machine Learning with hands-on projects"
        keywords="Tech With Rathan, online courses, programming, AI, ML, web development,python training, django training, machine learning online course, rest api tutorial, python for beginners, advanced django"
        url="https://www.techwithrathan.com/courses"
      />
            {/* Banner Section */}
        <BannerCourse />
       <ClassicCourseList title='Free Courses' course_type='free' subtitle='Learn software development with hands-on projects at no cost!' />
        <ClassicCourseList title='Premium Courses' course_type='paid' subtitle='Project-based Software development courses curated for you.' />
    </>
  )
}

export default Courses