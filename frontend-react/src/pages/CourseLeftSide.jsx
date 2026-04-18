import { useState } from "react";
import CourseCurriculum from "../components/CourseCurriculum";
import CourseReviews from "../components/CourseReview";

const CourseDetailsRightSide = ({
  course,
  setSelectedPreviewVideo,
  setselectedPreviewVideoLessonName,
}) => {
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  console.log(isDescriptionExpanded)

  return (
    <div className="col-lg-8">
      <div className="card shadow rounded-2 p-0">
        {/* Tabs START */}
        <div className="card-header border-bottom px-4 py-3">
          <ul
            className="nav nav-pills nav-tabs-line py-0"
            id="course-pills-tab"
            role="tablist"
          >
            {/* Tab item */}
            <li className="nav-item me-2 me-sm-4" role="presentation">
              <button className="btn btn-info-soft" id="course-pills-tab-1">
                What you'll learn
              </button>
            </li>
            {course?.course_type === "free" ? (
              ""
            ) : (
              <li className="nav-item me-2 me-sm-4" role="presentation">
                <button
                  className="btn btn-glow"
                  id="course-pills-tab-2"
                  onClick={() => {
                    const element = document.getElementById("review-show");
                    element?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Reviews
                </button>
              </li>
            )}
          </ul>
        </div>
        {/* Tabs END */}

        {/* Tab contents START */}
        <div className="card-body p-4">
          <div className="tab-content pt-2">
            {/* Content START */}
            <div className="course-details">
              <div
                className="tab-pane fade show text-light"
                id="course-pills-1"
              >
                {/* Course detail START */}
                {/* <div> */}
                <div className="course_description">
                  <div
                    className={`description-text ${
                      isDescriptionExpanded ? "expanded" : ""
                    }`}
                    dangerouslySetInnerHTML={{
                      __html: course?.course_description || "",
                    }}
                  />

                  {/* Target audience section - hidden until expanded */}
                  {isDescriptionExpanded && (
                    <div
                      className="target_audience mt-3"
                      dangerouslySetInnerHTML={{
                        __html: course?.target_audience || "",
                      }}
                    />
                  )}

                  {/* Show button BELOW target audience */}
                  {course?.course_description && (
                    <div className="d-flex justify-content-start mt-2">
                      <button
                        onClick={() =>
                          setIsDescriptionExpanded(!isDescriptionExpanded)
                        }
                        className="btn btn-outline-primary rounded-pill px-3 py-1 fw-bold text-uppercase d-flex align-items-center gap-2"
                      >
                        {isDescriptionExpanded ? "Show Less" : "Show More"}
                        <i
                          className={`bi bi-chevron-down ${
                            isDescriptionExpanded ? "rotate-180" : ""
                          }`}
                          style={{ transition: "transform 0.3s" }}
                        ></i>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Course curriculum START */}
              <CourseCurriculum
                sections={course?.sections}
                setSelectedPreviewVideo={setSelectedPreviewVideo}
                setselectedPreviewVideoLessonName={
                  setselectedPreviewVideoLessonName
                }
              />
              {/* Course curriculum END */}
              {course?.course_type === "free" ? (
                ""
              ) : (
                <CourseReviews courseId={course?.id} />
              )}

              {/* Instructor section START */}
              <div id="instructor-section" className="pt-5">
                <h5>Instructor</h5>
                <div>
                  <div className="card mb-0 mb-md-4">
                    <div className="row g-0 align-items-center">
                      <div className="col-md-3">
                        <img
                          src={course?.instructor?.profile_picture}
                          className="img-fluid rounded-3"
                          alt="instructor-image"
                        />
                      </div>
                      <div className="col-md-7">
                        <div className="card-body">
                          <h3 className="card-title mb-0">
                            {course?.instructor?.name}
                          </h3>
                          <p className="mb-2">
                            {course?.instructor?.designation}
                          </p>
                          <ul className="list-inline mb-3">
                            {course?.instructor?.facebook_link && (
                              <li className="list-inline-item me-3">
                                <a
                                  href={course?.instructor?.facebook_link}
                                  target="_blank"
                                  className="fs-5 text-facebook"
                                >
                                  <i className="fab fa-facebook-square" />
                                </a>
                              </li>
                            )}
                            {course?.instructor?.linkedin_link && (
                              <li className="list-inline-item me-3">
                                <a
                                  href={course?.instructor?.linkedin_link}
                                  target="_blank"
                                  className="fs-5 text-linkedin"
                                >
                                  <i className="fab fa-linkedin" />
                                </a>
                              </li>
                            )}
                            {course?.instructor?.github_link && (
                              <li className="list-inline-item me-3">
                                <a
                                  href={course?.instructor?.github_link}
                                  target="_blank"
                                  className="fs-5 text-white"
                                >
                                  <i className="fab fa-github" />
                                </a>
                              </li>
                            )}
                            {course?.instructor?.youtube_link && (
                              <li className="list-inline-item me-3">
                                <a
                                  href={course?.instructor?.youtube_link}
                                  target="_blank"
                                  className="fs-5 text-youtube"
                                >
                                  <i className="fab fa-youtube" />
                                </a>
                              </li>
                            )}
                            {course?.instructor?.instagram_link && (
                              <li className="list-inline-item">
                                <a
                                  href={course?.instructor?.instagram_link}
                                  target="_blank"
                                  className="fs-5 text-instagram"
                                >
                                  <i className="fab fa-instagram" />
                                </a>
                              </li>
                            )}
                          </ul>

                          <ul className="list-inline">
                            <li className="list-inline-item">
                              <div className="d-flex align-items-center me-3 mb-2">
                                <span className="icon-md bg-orange bg-opacity-10 text-orange rounded-circle">
                                  <i className="fas fa-user-graduate" />
                                </span>
                                <span className="h6 fw-light mb-0 ms-2">
                                  75K
                                </span>
                              </div>
                            </li>
                            <li className="list-inline-item">
                              <div className="d-flex align-items-center me-3 mb-2">
                                <span className="icon-md bg-warning bg-opacity-15 text-warning rounded-circle">
                                  <i className="fas fa-star" />
                                </span>
                                <span className="h6 fw-light mb-0 ms-2">
                                  4.8
                                </span>
                              </div>
                            </li>
                            <li className="list-inline-item">
                              <div className="d-flex align-items-center me-3 mb-2">
                                <span className="icon-md bg-danger bg-opacity-10 text-danger rounded-circle">
                                  <i className="fas fa-play" />
                                </span>
                                <span className="h6 fw-light mb-0 ms-2">
                                  10+ Courses
                                </span>
                              </div>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>

                  <h5 className="mb-3">About Instructor</h5>
                  <div
                    className="instructor-bio"
                    dangerouslySetInnerHTML={{
                      __html: course?.instructor?.bio,
                    }}
                  />
                  <div className="col-12">
                    <ul className="list-group list-group-borderless mb-0">
                      <li className="list-group-item pb-0">
                        Business Inquiry:
                        <a href="#" className="ms-2">
                          developer.rathan@gmail.com
                        </a>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
              {/* Instructor section ends */}
            </div>
            {/* Content END */}
          </div>
        </div>
        {/* Tab contents END */}
      </div>
    </div>
  );
};

export default CourseDetailsRightSide;
