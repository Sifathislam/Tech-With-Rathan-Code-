import Cookies from "js-cookie";
import { useEffect, useState } from "react";
import axiosInstance from "../../axiosInstance";
import ClassicCourseList from "./ClassicCourseList";
import CourseCounter from "./CourseCounter";
import Hero from "./Hero";
import useUserIP from "../hooks/useUserIP";
import FAQComponent from "./FAQ";
import FAQPreExperienceComponent from "./FAQ_PreExperience";
import SEO from "./SEO";

const Home = () => {
  //* ======================= > Instructor Detail fetch seciton < =====================
  const [instructorDetail, setInstructorDetail] = useState();
  const [isLoading, setIsLoading] = useState(true);



  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchInstructor = async () => {
      try {
        const response = await axiosInstance.get("/instructor-detail/");
        setInstructorDetail(response.data);
        setIsLoading(false);
      } catch (error) {
        setIsLoading(false);
      }
    };
    fetchInstructor();
  }, []);

  return (
    <>
    <SEO
        title="Tech With Rathan - Best Project Based Courses Online"
        description="Learn programming, AI, ML, and web development with project-based courses."
        keywords="Tech With Rathan, online courses, programming, AI, ML, web development"
        url="https://www.techwithrathan.com/"
      />
      <main>
        <Hero />
        <CourseCounter />
        <ClassicCourseList
          title="Learn For Free"
          course_type="free"
          subtitle="Choose from hundreds of courses from specialist organizations"
        />
        <ClassicCourseList
          title="Popular Courses"
          course_type="popular"
          subtitle="Choose from hundreds of courses from specialist organizations"
        />

        <section className="pt-0 pt-lg-5">
          <div className="container position-relative">
            {/* SVG decoration START */}
            <figure className="position-absolute top-50 start-50 translate-middle ms-2">
              <svg>
                <path
                  className="fill-white opacity-4"
                  d="m496 22.999c0 10.493-8.506 18.999-18.999 18.999s-19-8.506-19-18.999 8.507-18.999 19-18.999 18.999 8.506 18.999 18.999z"
                />
                <path
                  className="fill-white opacity-4"
                  d="m775 102.5c0 5.799-4.701 10.5-10.5 10.5-5.798 0-10.499-4.701-10.499-10.5 0-5.798 4.701-10.499 10.499-10.499 5.799 0 10.5 4.701 10.5 10.499z"
                />
                <path
                  className="fill-white opacity-4"
                  d="m192 102c0 6.626-5.373 11.999-12 11.999s-11.999-5.373-11.999-11.999c0-6.628 5.372-12 11.999-12s12 5.372 12 12z"
                />
                <path
                  className="fill-white opacity-4"
                  d="m20.499 10.25c0 5.66-4.589 10.249-10.25 10.249-5.66 0-10.249-4.589-10.249-10.249-0-5.661 4.589-10.25 10.249-10.25 5.661-0 10.25 4.589 10.25 10.25z"
                />
              </svg>
            </figure>
            {/* SVG decoration END */}
            <div className="row">
              <div className="col-12">
                <div className="bg-info p-4 p-sm-5 rounded-3">
                  <div className="row position-relative">
                    {/* Svg decoration */}
                    <figure className="fill-white opacity-1 position-absolute top-50 start-0 translate-middle-y">
                      <svg width="141px" height="141px">
                        <path d="M140.520,70.258 C140.520,109.064 109.062,140.519 70.258,140.519 C31.454,140.519 -0.004,109.064 -0.004,70.258 C-0.004,31.455 31.454,-0.003 70.258,-0.003 C109.062,-0.003 140.520,31.455 140.520,70.258 Z" />
                      </svg>
                    </figure>
                    {/* Action box */}
                    <div className="col-11 mx-auto position-relative">
                      <div className="row align-items-center">
                        {/* Title */}
                        <div className="col-lg-9">
                          <h3 className="text-white">
                            Earn a pre-experience letter!
                          </h3>
                          <p className="text-white mb-1 mb-lg-0">
                            Remember, there are no participation trophies here.
                            To earn your pre-experience letter, you'll need to
                            complete the project and demonstrate your skills.
                            Our expert team will personally review your work to
                            ensure you're ready for the challenges of a real
                            development job.
                          </p>
                        </div>
                        {/* Content and input */}
                        <div className="col-lg-3 text-lg-end">
                          <a href="/courses/stock-prediction-portal-django-react-machine-learning" className="btn btn-warning mb-0">
                            Get Your Letter
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>{" "}
                  {/* Row END */}
                </div>
              </div>
            </div>{" "}
            {/* Row END */}
          </div>
        </section>
        {/* =======================
    Action box END */}

        {/* =======================
    Reviews START */}
        <section className="bg-light mt-5">
          <div className="container">
            <div className="row g-4 g-lg-6 align-items-center">
              <div className="col-xl-8 order-2 order-xl-1">
                <div className="row mt-0 mt-xl-5">
                  {/* Review */}
                  <div className="col-md-7 position-relative mb-0 mt-0 mt-md-5">
                    {/* SVG */}
                    <figure className="fill-danger opacity-2 position-absolute top-0 start-0 translate-middle mb-3">
                      <svg width="211px" height="211px">
                        <path d="M210.030,105.011 C210.030,163.014 163.010,210.029 105.012,210.029 C47.013,210.029 -0.005,163.014 -0.005,105.011 C-0.005,47.015 47.013,-0.004 105.012,-0.004 C163.010,-0.004 210.030,47.015 210.030,105.011 Z" />
                      </svg>
                    </figure>
                    <div className="bg-body shadow text-center p-4 rounded-3 position-relative mb-5 mb-md-0">
                      {/* Avatar */}
                      <div className="avatar avatar-xl mb-3">
                        <img
                          className="avatar-img rounded-circle"
                          src="assets/images/avatar/220208632_1dc0.jpg"
                          alt="avatar"
                        />
                      </div>
                      {/* Content */}
                      <blockquote>
                        <p>
                          <span className="me-1 small">
                            <i className="fas fa-quote-left" />
                          </span>
                          This is the best Django course I have ever taken. I
                          thought I was familiar with Django, but this course
                          taught me how to become a true Django developer. If
                          you are new to Mr. Rathan Kumar's courses, I recommend
                          starting with his free videos. They will give you a
                          great preview of what to expect from the full course.
                          This course is absolutely worth it; you have nothing
                          to lose and so much to gain. By the end of it, you'll
                          be thanking me as well as Mr. Rathan Kumar. Thank you,
                          Dagim Zeynu Beshir, Ethiopia
                          <span className="ms-1 small">
                            <i className="fas fa-quote-right" />
                          </span>
                        </p>
                      </blockquote>
                      {/* Rating */}
                      <ul className="list-inline mb-2">
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                      </ul>
                      {/* Info */}
                      <h6 className="mb-0">Dagim Zeynu Beshir</h6>
                    </div>
                  </div>
                  {/* Mentor list */}
                  <div className="col-md-5 mt-n6 mb-0 mb-md-5">
                    <div className="bg-body shadow text-center p-4 rounded-3">
                      {/* Avatar */}
                      <div className="avatar avatar-xl mb-3">
                        <img
                          className="avatar-img rounded-circle"
                          src="assets/images/avatar/62785318_5299.jpg"
                          alt="avatar"
                        />
                      </div>
                      {/* Content */}
                      <blockquote>
                        <p>
                          <span className="me-1 small">
                            <i className="fas fa-quote-left" />
                          </span>
                          This instructor is incredible. He is genuinely
                          interested in teaching, not just in selling the course
                          like others I have encountered. He demonstrates
                          excellent pedagogy. So far, this is the best Django
                          course I have found!
                          <span className="ms-1 small">
                            <i className="fas fa-quote-right" />
                          </span>
                        </p>
                      </blockquote>
                      {/* Rating */}
                      <ul className="list-inline mb-2">
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                      </ul>
                      {/* Info */}
                      <h6 className="mb-0">Asniel Rodriguez Ruiz</h6>
                    </div>
                  </div>
                </div>{" "}
                {/* Row END */}
                <div className="row mt-5 mt-xl-0">
                  {/* Rating */}
                  <div className="col-7 mt-0 mt-xl-5 text-end position-relative z-index-1 d-none d-md-block">
                    {/* SVG */}
                    <figure className="fill-danger position-absolute top-0 start-50 mt-n7 ms-6 ps-3 pt-2 z-index-n1 d-none d-lg-block">
                      <svg
                        enableBackground="new 0 0 160.7 159.8"
                        height="180px"
                      >
                        <path d="m153.2 114.5c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.2 0.9-2.2 2.1-2.2z" />
                        <path d="m116.4 114.5c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m134.8 114.5c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m135.1 96.9c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m153.5 96.9c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.2 0.9-2.2 2.1-2.2z" />
                        <path d="m98.3 96.9c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <ellipse cx="116.7" cy="99.1" rx="2.1" ry="2.2" />
                        <path d="m153.2 149.8c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.3 0.9-2.2 2.1-2.2z" />
                        <path d="m135.1 132.2c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2 0-1.3 0.9-2.2 2.1-2.2z" />
                        <path d="m153.5 132.2c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.3 0.9-2.2 2.1-2.2z" />
                        <path d="m80.2 79.3c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2z" />
                        <path d="m117 79.3c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m98.6 79.3c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m135.4 79.3c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m153.8 79.3c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m80.6 61.7c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.2 0.9-2.2 2.1-2.2z" />
                        <ellipse cx="98.9" cy="63.9" rx="2.1" ry="2.2" />
                        <path d="m117.3 61.7c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <ellipse cx="62.2" cy="63.9" rx="2.1" ry="2.2" />
                        <ellipse cx="154.1" cy="63.9" rx="2.1" ry="2.2" />
                        <path d="m135.7 61.7c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m154.4 44.1c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m80.9 44.1c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.2 0.9-2.2 2.1-2.2z" />
                        <path d="m44.1 44.1c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.2 0.9-2.2 2.1-2.2z" />
                        <path d="m99.2 44.1c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2z" />
                        <ellipse cx="117.6" cy="46.3" rx="2.1" ry="2.2" />
                        <path d="m136 44.1c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m62.5 44.1c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.2 0.9-2.2 2.1-2.2z" />
                        <path d="m154.7 26.5c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <path d="m62.8 26.5c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.2 0.9-2.2 2.1-2.2z" />
                        <ellipse cx="136.3" cy="28.6" rx="2.1" ry="2.2" />
                        <path d="m99.6 26.5c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.2 0.9-2.2 2.1-2.2z" />
                        <path d="m117.9 26.5c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2z" />
                        <path d="m81.2 26.5c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2-0.1-1.2 0.9-2.2 2.1-2.2z" />
                        <path d="m26 26.5c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2c-1.2 0-2.1-1-2.1-2.2s0.9-2.2 2.1-2.2z" />
                        <ellipse cx="44.4" cy="28.6" rx="2.1" ry="2.2" />
                        <path d="m136.6 13.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2c1.2 0 2.1 1 2.1 2.2 0.1 1.2-0.9 2.2-2.1 2.2z" />
                        <path d="m155 13.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2c1.2 0 2.1 1 2.1 2.2 0.1 1.2-0.9 2.2-2.1 2.2z" />
                        <path d="m26.3 13.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2c1.2 0 2.1 1 2.1 2.2s-0.9 2.2-2.1 2.2z" />
                        <path d="m81.5 13.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2c1.2 0 2.1 1 2.1 2.2s-0.9 2.2-2.1 2.2z" />
                        <path d="m63.1 13.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2c1.2 0 2.1 1 2.1 2.2s-0.9 2.2-2.1 2.2z" />
                        <path d="m44.7 13.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2c1.2 0 2.1 1 2.1 2.2s-0.9 2.2-2.1 2.2z" />
                        <path d="m118.2 13.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2c1.2 0 2.1 1 2.1 2.2 0.1 1.2-0.9 2.2-2.1 2.2z" />
                        <path d="m7.9 13.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2c1.2 0 2.1 1 2.1 2.2 0.1 1.2-0.9 2.2-2.1 2.2z" />
                        <path d="m99.9 13.2c-1.2 0-2.1-1-2.1-2.2s1-2.2 2.1-2.2c1.2 0 2.1 1 2.1 2.2s-1 2.2-2.1 2.2z" />
                      </svg>
                    </figure>
                    <div
                      className="p-3 bg-primary d-inline-block rounded-4 shadow-lg text-center"
                      style={{
                        background:
                          "url(assets/images/pattern/02.png) no-repeat center center",
                        backgroundSize: "cover",
                      }}
                    >
                      {/* Info */}
                      <h5 className="text-white mb-0">4.8/5.0</h5>
                      {/* Rating */}
                      <ul className="list-inline mb-2">
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star-half-alt text-warning" />
                        </li>
                      </ul>
                      <p className="text-white mb-0">Based on 5,000+ ratings</p>
                    </div>
                  </div>
                  {/* Review */}
                  <div className="col-md-5 mt-n6 mb-0 mb-md-5">
                    <div className="bg-body shadow text-center p-4 rounded-3">
                      {/* Avatar */}
                      <div className="avatar  avatar-xl mb-3">
                        <img
                          className="avatar-img rounded-circle"
                          src="assets/images/avatar/178001_9333.jpg"
                          alt="avatar"
                        />
                      </div>
                      {/* Content */}
                      <blockquote>
                        <p>
                          <span className="me-1 small">
                            <i className="fas fa-quote-left" />
                          </span>
                          Great teaching skills! Love his practical approach and
                          the fact that you start building simple apps and end
                          up building a production-ready application!
                          <span className="ms-1 small">
                            <i className="fas fa-quote-right" />
                          </span>
                        </p>
                      </blockquote>
                      {/* Rating */}
                      <ul className="list-inline mb-2">
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                        <li className="list-inline-item me-0 small">
                          <i className="fas fa-star text-warning" />
                        </li>
                      </ul>
                      {/* Info */}
                      <h6 className="mb-0">Abel C</h6>
                    </div>
                  </div>
                </div>{" "}
                {/* Row END */}
              </div>
              <div className="col-xl-4 pe-lg-0 mt-lg-0 ps-lg-6 order-1 text-center text-xl-start">
                {/* Title */}
                <h2 className="fs-1">
                  Some valuable feedback from our students
                </h2>
                <a
                  href="/course-reviews"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-lg btn-info mb-0"
                >
                  View Reviews
                </a>
              </div>
            </div>{" "}
            {/* Row END */}
          </div>
        </section>
        {/* =======================
    Reviews END */}

        {/* ====================== Start About instructor =======================  */}
        <section>
          <div className="container">
            <div className="row g-lg-5 align-items-lg-center">
              {instructorDetail && (
                <>
                  <div className="col-md-8">
                    <h2 className="mb-0">{instructorDetail.name}</h2>
                    <h6 className="mb-3">{instructorDetail.designation}</h6>
                    <div
                      className="instructor-bio"
                      dangerouslySetInnerHTML={{ __html: instructorDetail.bio }}
                    />
                    <ul className="list-inline hstack flex-wrap gap-3 mb-0">
                      <li className="list-inline-item">
                        {" "}
                        <h5 className="mb-0">Follow me on:</h5>{" "}
                      </li>
                      {instructorDetail.facebook_link && (
                        <li className="list-inline-item">
                          {" "}
                          <a
                            className="text-facebook"
                            href={instructorDetail.facebook_link}
                          >
                            {" "}
                            <i className="fab fa-facebook-square"></i> Facebook
                          </a>{" "}
                        </li>
                      )}
                      {instructorDetail.linkedin_link && (
                        <li className="list-inline-item">
                          {" "}
                          <a
                            className="text-instagram-gradient"
                            href={instructorDetail.linkedin_link}
                          >
                            {" "}
                            <i className="fab fa-linkedin"></i> LinkedIn
                          </a>{" "}
                        </li>
                      )}
                      {instructorDetail.github_link && (
                        <li className="list-inline-item">
                          {" "}
                          <a
                            className="text-twitter"
                            href={instructorDetail.github_link}
                          >
                            {" "}
                            <i className="fab fa-github"></i> GitHub
                          </a>{" "}
                        </li>
                      )}
                      {instructorDetail.youtube_link && (
                        <li className="list-inline-item">
                          {" "}
                          <a
                            className="text-youtube"
                            href={instructorDetail.youtube_link}
                          >
                            {" "}
                            <i className="fab fa-youtube"></i> YouTube
                          </a>{" "}
                        </li>
                      )}
                    </ul>
                  </div>

                  <div className="col-md-4">
                    <img
                      src={
                        instructorDetail?.profile_picture?.startsWith("http") ||
                        instructorDetail?.profile_picture?.startsWith("https")
                          ? instructorDetail.profile_picture
                          : `${import.meta.env.VITE_BACKEND_ROOT_URL}${
                              instructorDetail?.profile_picture
                            }`
                      }
                      className="rounded-2"
                      alt={instructorDetail.name}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
        {/* ====================== End About instructor =======================  */}

        {/* ====================== Start About FAQ =======================  */}
        {/* <FAQComponent />
        <FAQPreExperienceComponent /> */}
      </main>
    </>
  );
};

export default Home;
