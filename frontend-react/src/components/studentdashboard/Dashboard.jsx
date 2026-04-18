import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import spinner from "../../../public/assets/images/loading-spinner-new.gif";

const Dashboard = () => {
  //* ================= All the states ============================ *//
  const [isLoading, setIsLoading] = useState(true);
  const [studentCoursesData, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [userData, setUserData] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );

  //* ================= Student Info Fetch Function start  ============================ *//

  useEffect(() => {
    if (isLoggedIn) {
      axiosInstance
        .get("/user-details/")
        .then((response) => {
          setUserData(response.data);
        })
        .catch((error) => console.error("Error fetching user data:", error));
    }
  }, [isLoggedIn]);

  //* ================= Student Info Fetch Function End  ============================ *//

  //* ================= Student Course Fetch Function start  ============================ *//

  useEffect(() => {
    const fetchStudentCourses = async () => {
      if (userData) {
        setIsLoading(true);
        try {
          // const response = await axiosInstance.get(`/student/courses/${userData.user_id}/`);
          const response = await axiosInstance.get(
            `/student/courses/${userData.user_id}/`,
            { params: { search: search } }
          );
          setCourses(response.data);
        } catch (error) {
          // console.error("Something went wrong", error);
        } finally {
          setIsLoading(false);
        }
      }
    };

    fetchStudentCourses();
  }, [userData, search]);
  //* ================= Student Course Fetch Function End  ============================ *//

  //* ================= Student Course Restart Function Start  ============================ *//

  const handleRestartCourse = async (event, slug, id) => {
    try {
      const response = await axiosInstance.post(
        `course-restart/${slug}/${id}/`
      );

      // Update the course in state directly
      setCourses((prevCourses) =>
        prevCourses.map((courseItem) => {
          if (courseItem.course.id === id) {
            return {
              ...courseItem,
              course_status: "in_progress",
              course: {
                ...courseItem.course,
                student_progress: 0,
                completed_total_lessons: 0,
              },
            };
          }
          return courseItem;
        })
      );
    } catch (error) {
      // if (error.response) {
      //   console.error("Error completing course:", error.response.data);
      // } else {
      //   console.error("Unexpected error:", error.message);
      // }
    }
  };

  //* ================= Student Course Restart Function End ============================ *//

  return (
    <div>
      <Helmet>
        <title>Dashboard - Tech With Rathan</title>
      </Helmet>
      {/* Counter boxes START */}
      <div className="row mb-4">
        {/* Counter item */}
        <div className="col-sm-6 col-lg-4 mb-3 mb-lg-0">
          <div className="d-flex justify-content-center align-items-center p-4 bg-orange bg-opacity-15 rounded-3">
            <span className="display-6 lh-1 text-orange mb-0">
              <i className="fas fa-tv fa-fw" />
            </span>
            <div className="ms-4">
              <div className="d-flex">
                <h5
                  className="purecounter mb-0 fw-bold"
                  data-purecounter-start={0}
                  data-purecounter-end={9}
                  data-purecounter-delay={200}
                >
                  {studentCoursesData.length}
                </h5>
              </div>
              <p className="mb-0 h6 fw-light">Total Courses</p>
            </div>
          </div>
        </div>
        {/* Counter item */}
        <div className="col-sm-6 col-lg-4 mb-3 mb-lg-0">
          <div className="d-flex justify-content-center align-items-center p-4 bg-purple bg-opacity-15 rounded-3">
            <span className="display-6 lh-1 text-purple mb-0">
              <i className="fas fa-clipboard-check fa-fw" />
            </span>
            <div className="ms-4">
              <div className="d-flex">
                <h5
                  className="purecounter mb-0 fw-bold"
                  data-purecounter-start={0}
                  data-purecounter-end={52}
                  data-purecounter-delay={200}
                >
                  {userData?.total_completed_lessons}
                </h5>
              </div>
              <p className="mb-0 h6 fw-light">Complete lessons</p>
            </div>
          </div>
        </div>
        {/* Counter item */}
        <div className="col-sm-6 col-lg-4 mb-3 mb-lg-0">
          <div className="d-flex justify-content-center align-items-center p-4 bg-success bg-opacity-10 rounded-3">
            <span className="display-6 lh-1 text-success mb-0">
              <i className="fas fa-medal fa-fw" />
            </span>
            <div className="ms-4">
              <div className="d-flex">
                <h5
                  className="purecounter mb-0 fw-bold"
                  data-purecounter-start={0}
                  data-purecounter-end={8}
                  data-purecounter-delay={300}
                >
                  {userData?.total_certificates}
                </h5>
              </div>
              <p className="mb-0 h6 fw-light">Achieved Certificates</p>
            </div>
          </div>
        </div>
      </div>
      {/* Counter boxes END */}
      <div className="card bg-transparent border rounded-3">
        {/* Card header START */}
        <div className="border-bottom">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div className="card-header bg-transparent mt-2">
              <h3 className="mb-0">My Courses List</h3>
            </div>
            <Link
              to="/subscription/"
              className="d-flex align-items-center gap-1 text-decoration-underline text-primary me-5"
            >
              <i className="fas fa-laptop-code"></i>
              <span>See your subscribed courses</span>
            </Link>
          </div>
        </div>

        {/* Card header END */}
        {/* Card body START */}
        <div className="card-body">
          {/* Search and select START */}
          <div className="row g-3 align-items-center justify-content-between mb-4">
            {/* Content */}
            <div className="col-md-8">
              <form
                className="rounded position-relative"
                onSubmit={(e) => e.preventDefault()}
              >
                <input
                  className="form-control pe-5 bg-transparent"
                  type="search"
                  id="SearchBar"
                  placeholder="Search"
                  aria-label="Search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button
                  className="bg-transparent p-2 position-absolute top-50 end-0 translate-middle-y border-0 text-primary-hover text-reset"
                  type="submit"
                >
                  <i className="fas fa-search fs-6" />
                </button>
              </form>
            </div>
            {/* Select option */}
            {/* Short by filter */}
            {/* <div className="col-md-3">
                        <form>
                          <select className="form-select js-choice border-0 z-index-9 bg-transparent" aria-label=".form-select-sm">
                            <option value>Sort by</option>
                            <option>Free</option>
                            <option>Newest</option>
                            <option>Most popular</option>
                            <option>Most Viewed</option>
                          </select>
                        </form>
                      </div> */}
          </div>
          {/* Search and select END */}
          {/* Course list table START */}
          <div className="table-responsive border-0">
            <table className="table table-dark-gray align-middle p-4 mb-0 table-hover">
              {/* Table head */}
              <thead>
                <tr>
                  <th scope="col" className="border-0 rounded-start">
                    Course Title
                  </th>
                  <th scope="col" className="border-0">
                    Total Lectures
                  </th>
                  <th scope="col" className="border-0">
                    Completed Lecture
                  </th>
                  <th scope="col" className="border-0 rounded-end">
                    Action
                  </th>
                </tr>
              </thead>
              {/* Table body START */}
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={4}>
                      <div
                        className="d-flex justify-content-center align-items-center"
                        style={{ height: "200px" }} // Adjust height as needed
                      >
                        <img
                          src={spinner}
                          alt="Loading..."
                          className="spinner"
                        />
                      </div>
                    </td>
                  </tr>
                ) : studentCoursesData.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-4">
                      You have not enrolled in any course yet
                    </td>
                  </tr>
                ) : (
                  studentCoursesData.map((singleData, index) => (
                    <tr key={index}>
                      <td>
                        <div className="d-flex align-items-center">
                          {/* Image */}
                          <div className="w-100px">
                            <img
                              src={singleData.course.course_image}
                              className="rounded"
                              alt={singleData.course?.title}
                            />
                          </div>
                          <div className="mb-0 ms-2">
                            {/* Title */}
                            <h6>
                              <Link to={`/lesson/${singleData.course?.slug}/`}>
                                {singleData.course?.title}
                              </Link>
                            </h6>
                            {/* Progress */}
                            {singleData?.course?.category?.slug === "interview-questions-course" ? (""):(
                            <div className="overflow-hidden">
                              <h6 className="mb-0 text-end">
                                {singleData.course_status === "completed"
                                  ? "100%"
                                  : `${Math.round(
                                      singleData.course.student_progress
                                    )}%`}
                              </h6>
                              <div className="progress progress-sm bg-primary bg-opacity-10">
                                <div
                                  className="progress-bar bg-primary aos"
                                  role="progressbar"
                                  data-aos="slide-right"
                                  data-aos-delay={200}
                                  data-aos-duration={1000}
                                  data-aos-easing="ease-in-out"
                                  style={{
                                    width: `${
                                      singleData.course_status === "completed"
                                        ? 100
                                        : Math.round(
                                            singleData.course.student_progress
                                          )
                                    }%`,
                                  }}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                ></div>
                              </div>
                            </div>
                            )}
                          </div>
                        </div>
                      </td>
                      {/* Total lessons */}
                      <td>
                        {singleData?.course?.category.slug === "interview-questions-course"
                          ?''
                          : singleData.course?.total_lessons}
                      </td>

                      {/* Completed lessons */}
                      <td>
                        {singleData?.course?.category.slug === "interview-questions-course"
                          ? ''
                          : singleData.course?.completed_total_lessons}
                      </td>
                      <td>
                        <div className="row m-0">
                          {singleData.course_status === "completed" ? (
                            <>
                              <button className="btn btn-sm btn-success me-1 mb-2 px-4 py-2 col-9">
                                <i className="bi bi-check me-1" />
                                Completed
                              </button>
                              <div
                                onClick={(e) =>
                                  handleRestartCourse(
                                    e,
                                    singleData.course.slug,
                                    singleData.course.id
                                  )
                                }
                                className="btn btn-sm btn-light me-1 px-4 py-2 col-9"
                              >
                                <i className="bi bi-arrow-repeat me-1" />
                                Restart
                              </div>
                            </>
                          ) : singleData?.course?.category?.slug === "interview-questions-course" ? (
                            /* Interview course → Download button */
                            <a
                              href="/Tech With Rathan - Django Backend Developer Interview Questions.pdf"
                              download
                              className="btn btn-primary btn-sm text-decoration-none d-flex align-items-center gap-2 col-9"
                            >
                              <svg
                                width="70"
                                height="16"
                                fill="currentColor"
                                viewBox="0 0 16 16"
                              >
                                <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" />
                                <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" />
                              </svg>
                              Download PDF
                            </a>
                          ) : (
                            /* Other courses → Continue button */
                            <Link
                              to={`/lesson/${singleData.course?.slug}/`}
                              className="btn btn-sm btn-primary me-1 mb-1 mb-md-0 px-4 py-2 col-9 me-5"
                            >
                              <i className="bi bi-play-circle me-1" />
                              Continue
                            </Link>
                          )}

                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {/* Table body END */}
            </table>
          </div>
          {/* Course list table END */}
          {/* Pagination START */}
          {/* <div className="d-sm-flex justify-content-sm-between align-items-sm-center mt-4 mt-sm-3">
                      {/* Content */}
          {/* <p className="mb-0 text-center text-sm-start">Showing 1 to 8 of 20 entries</p> */}
          {/* Pagination */}
          {/* <nav className="d-flex justify-content-center mb-0" aria-label="navigation">
                        <ul className="pagination pagination-sm pagination-primary-soft d-inline-block d-md-flex rounded mb-0">
                          <li className="page-item mb-0"><a className="page-link" href="#" tabIndex={-1}><i className="fas fa-angle-left" /></a></li>
                          <li className="page-item mb-0"><a className="page-link" href="#">1</a></li>
                          <li className="page-item mb-0 active"><a className="page-link" href="#">2</a></li>
                          <li className="page-item mb-0"><a className="page-link" href="#">3</a></li>
                          <li className="page-item mb-0"><a className="page-link" href="#"><i className="fas fa-angle-right" /></a></li>
                        </ul>
                      </nav>
                    </div> */}
          {/* Pagination END */}
        </div>
        {/* Card body START */}
      </div>
      {/* Main content END */}
    </div>
  );
};

export default Dashboard;
