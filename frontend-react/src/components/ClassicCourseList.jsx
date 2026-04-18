import { Link } from "react-router-dom";
import { useCourses } from "../hooks/useCourses";
import useUserIP from "../hooks/useUserIP";
import SkeletonLoaderCourseList from "./SkeletonLoaderCourseList";

const ClassicCourseList = ({ title, course_type, subtitle }) => {
  const ip = useUserIP();
  const { data: courses = [], isLoading, isError } = useCourses(ip);

  // Filter courses based on type
  let filteredCourses;
  if (course_type == "popular") {
    filteredCourses = courses.filter((course) => course.course_type === "paid");
  } else {
    filteredCourses = courses.filter(
      (course) => course.course_type === course_type
    );
  }
  if (isError) {
    return (
      <p className="text-center w-100">
        Failed to load courses. Please try again.
      </p>
    );
  }
  return (
    <section className="pt-4">
      <div className="container">
        {/* Title */}
        <div className="row mb-4">
          <div className="col-lg-8 mx-auto text-center">
            <h2 className="fs-1">{title}</h2>
            <div className="title-underline-classicCourseList"></div>
          </div>
        </div>

        <div className="tab-content" id="course-pills-tabContent">
          {/* Content START */}
          <div
            className="tab-pane fade show active"
            id="course-pills-tabs-1"
            role="tabpanel"
            aria-labelledby="course-pills-tab-1"
          >
            <div className="row g-4">
              {isLoading
                ? [...Array(4)].map((_, index) => (
                    <div className="col-sm-6 col-lg-4 col-xl-3" key={index}>
                      <SkeletonLoaderCourseList />
                    </div>
                  ))
                : filteredCourses.length > 0
                ? filteredCourses.map((course) => (
                    <div className="col-sm-6 col-lg-4 col-xl-3" key={course.id}>
                      <div className="card shadow h-100">
                        {/* Image */}
                        <Link to={`/courses/${course.slug}`}>
                          <img
                            src={course.course_image}
                            className="card-img-top"
                            alt={course.title}
                          />
                        </Link>
                        {/* Card body */}
                        <div className="card-body pb-0">
                          {/* Badge and favorite */}
                          <div className="d-flex justify-content-between mb-2">
                            <span className="badge bg-info bg-opacity-10 text-info">
                              {course.complexity}
                            </span>
                          </div>
                          {/* Title */}
                          <h5 className="card-title fw-normal">
                            <Link to={`/courses/${course.slug}`}>
                              {course.title}
                            </Link>
                          </h5>
                          <p className="mb-2 text-truncate-2">
                            {course.subtitle}
                          </p>
                        </div>
                        {/* Card footer */}
                        <div className="card-footer pt-0 pb-3">
                          {/* Price */}
                          <p className="mb-0">
                            {course.course_type === "free" ? (
                              <span className="text-success fw-bold">Free</span>
                            ) : course?.country_price?.amount ? (
                              <>
                                <span className="text-info fw-bold">
                                  {course.country_price?.symbol}
                                  {Number(course.country_price?.amount) % 1 ===
                                  0
                                    ? Number(
                                        course.country_price?.amount
                                      ).toFixed(0)
                                    : course.country_price?.amount}
                                </span>
                                {course?.country_price?.regular_amount && (
                                  <span className="text-muted text-decoration-line-through ms-2">
                                    {course?.country_price?.symbol}
                                    {Number(
                                      course.country_price?.regular_amount
                                    ) %
                                      1 ===
                                    0
                                      ? Number(
                                          course.country_price?.regular_amount
                                        ).toFixed(0)
                                      : course.country_price?.regular_amount}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="fw-bold">
                                {course?.country_price?.symbol}
                                {Number(course.country_price?.regular_amount) %
                                  1 ===
                                0
                                  ? Number(
                                      course.country_price?.regular_amount
                                    ).toFixed(0)
                                  : course.country_price?.regular_amount}
                              </span>
                            )}
                          </p>
                          <hr />
                          <div className="d-flex justify-content-between">
                            <span className="h6 fw-light mb-0">
                              <i className="far fa-clock text-success me-2" />
                              {course.total_video_duration}
                            </span>
                            {/* Rating star */}
                            <ul className="list-inline mb-0">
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
                              <li className="list-inline-item ms-2 h6 fw-light mb-0">
                                {course?.ratings}/5.0
                              </li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                : [...Array(4)].map((_, index) => (
                    <div className="col-sm-6 col-lg-4 col-xl-3" key={index}>
                      <SkeletonLoaderCourseList />
                    </div>
                  ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ClassicCourseList;
