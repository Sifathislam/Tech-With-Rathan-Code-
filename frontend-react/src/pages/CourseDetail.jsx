import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Modal } from "react-bootstrap";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { v4 as uuidv4 } from "uuid";
import axiosInstance from "../../axiosInstance";
import spinner from "../../public/assets/images/loading-spinner-new.gif";
import { useCart } from "../CartContext";
import SEO from "../components/SEO";
import { useCourseDetail } from "../hooks/useCourseDetail";
import useUserIP from "../hooks/useUserIP";
import CourseDetailsRightSide from "./CourseLeftSide";
import GoogleLoginButton from "./GoogleLoginButton";

const CourseDetail = () => {
  const { slug } = useParams();
  //   const [course, setCourse] = useState(null);
  const navigate = useNavigate();
  const [cartId, setCartId] = useState("");
  const [addToCartBtn, setaddToCartBtn] = useState("Add to cart");
  const { setCartItemsCount } = useCart();
  const videoRef = useRef(null);
  const [EnrollmentStatus, setEnrollmentStatus] = useState("");
  // Add new state for selected preview video
  const [selectedPreviewVideo, setSelectedPreviewVideo] = useState("");
  const [selectedPreviewVideoLessonName, setselectedPreviewVideoLessonName] =
    useState("");
  // Create separate refs for both videos
  const lessonVideoRef = useRef(null);

  // States for the login
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );
  const handleClose = () => setShow(false);
  const handleShow = () => setShow(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadings, setLoadings] = useState(false);
  const ip = useUserIP();
  const { data, isLoading, isError } = useCourseDetail(slug, ip);
  const [course, setCourse] = useState(null);

  // Sync fetched course data into local state
  useEffect(() => {
    if (data) {
      setCourse(data);
    }
  }, [data]);

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchStudentCourses = async () => {
      if (course && isLoggedIn) {
        try {
          setLoading(true);
          const response = await axiosInstance.get(
            `/check-enrollment/${course.id}/`
          );
          if (response.data.course_status == "enrolled") {
            setEnrollmentStatus(response.data.course_status);
          }
        } catch (error) {
          // console.error("Something went wrong", error);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchStudentCourses();
  }, [course]);

  // Check if the course is in the cart and update the button text
  useEffect(() => {
    const checkIfCourseInCart = async () => {
      try {
        if (cartId && course) {
          const response = await axiosInstance.get(`/get-cart-items/${cartId}`);
          const items = response.data.items || [];
          const courseInCart = items.some(
            (item) => item.course_id === course.id
          );
          if (courseInCart) {
            setaddToCartBtn("Go to cart");
          }
        }
      } catch (error) {
        // console.error("Error checking cart items:", error);
      }
    };

    checkIfCourseInCart();
  }, [cartId, course]);

  // cartId generation and checking
  useEffect(() => {
    const storedCartId = localStorage.getItem("cartId");
    if (storedCartId) {
      setCartId(storedCartId);
    } else {
      const newCartId = uuidv4();
      localStorage.setItem("cartId", newCartId);
      setCartId(newCartId);
    }
  }, []);

  //  addToCart function
  const addToCart = async (courseId, action) => {
    setaddToCartBtn("Adding to cart");
    try {
      const payload = {
        course_id: courseId,
        cart_id: cartId,
      };

      const response = await axiosInstance.post("/add-to-cart/", payload);
      if (response.data.message === "already_in_cart") {
        navigate("/checkout");
      } else {
        setCartItemsCount((prevCount) => prevCount + 1);
        setaddToCartBtn("Go to cart");
        if (action === "enroll_now") {
          navigate("/checkout");
        }
      }
    } catch (error) {
      // console.error("Failed to add to cart:", error);
    }
  };

  // * ================ This function is for pause the video if the model is closed =================== * //
  const PauseVideoHandle = () => {
    if (videoRef.current) {
      let src = videoRef.current.src;
      videoRef.current.src = src;
    }
  };
  const pauseLessonVideo = () => {
    if (lessonVideoRef.current) {
      const src = lessonVideoRef.current.src;
      lessonVideoRef.current.src = src;
    }
  };

  // * ================ This function is for Get the embedurl from youtube to play the promo video =================== * //
  const getEmbedUrl = (url) => {
    if (url) {
      const videoIdMatch = url.match(
        /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=))([^&?]+)/
      );
      return videoIdMatch
        ? `https://www.youtube.com/embed/${videoIdMatch[1]}`
        : "";
    } else {
      return "";
    }
  };

  // * ================ This function is for enroll the free course in oneclick =================== * //
  const handleEnrollNow = async () => {
    if (course.course_type === "free" && isLoggedIn) {
      try {
        setLoadings(true);
        const response = await axiosInstance.post(`free-enroll/${course.id}/`);
        if (response.data.success) {
          setEnrollmentStatus(true);
          navigate(`/enrolled-courses/`);
          toast.success("Successfully enrolled in the course!");
        }
      } catch (error) {
        // console.error("Enrollment failed:", error);
        alert(error.response?.data?.error || "Enrollment failed");
      } finally {
        setLoadings(false);
      }
    } else {
      handleShow();
    }
  };

  // * ================ This function is for login with modal =================== * //

  const handleSubmit = async (event) => {
    event.preventDefault();

    const formData = {
      email: email,
      password: password,
    };

    try {
      const response = await axiosInstance.post("/token/", formData);
      localStorage.setItem("accessToken", response.data.access);
      localStorage.setItem("refreshToken", response.data.refresh);

      // Update axios instance with token
      axiosInstance.defaults.headers.common[
        "Authorization"
      ] = `Bearer ${response.data.access}`;
      // Close modal
      handleClose();
      window.location.reload();
    } catch (error) {
      if (error.response) {
        if (error.response.status === 401) {
          setErrorMessage("Invalid credentials. Please try again.");
          toast.error("Invalid credentials");
        } else {
          setErrorMessage("An error occurred. Please try again later.");
          toast.error("An error occurred. Please try again later.");
        }
      } else if (error.request) {
        setErrorMessage(
          "No response from the server. Check your network connection."
        );
        toast.error(
          "No response from the server. Check your network connection."
        );
      } else {
        setErrorMessage("An error occurred. Please try again later.");
        toast.error("An error occurred. Please try again later.");
      }
    }
  };

  //* ================= Student Course Complete Function   ============================ *//

  const handleCompleteCourse = async () => {
    try {
      const response = await axiosInstance.post(
        `course-complete/${course.slug}/${course.id}/`
      );
      navigate("/dashboard/");
    } catch (error) {
      // if (error.response) {
      //   console.error("Error completing course:", error.response.data);
      // } else {
      //   console.error("Unexpected error:", error.message);
      // }
    }
  };
  if (isLoading) {
    return (
      <div className="loading-container vh-100">
        <img src={spinner} alt="Loading..." className="spinner" />
      </div>
    );
  }
  if (isError) {
    return (
      <p className="text-center w-100">
        Failed to load course. Please try again.
      </p>
    );
  }

  //* ================== Student Course Restart Function Start  ============================ *//
  const handleRestartCourse = async (event, slug, id) => {
    event.preventDefault();

    try {
      const response = await axiosInstance.post(
        `course-restart/${slug}/${id}/`
      );

      if (response.status === 200) {
        // Use previous value (if needed, for example, to log or check it)
        setEnrollmentStatus("in_progress");
        // Update the local course object
        setCourse((prevCourse) => ({
          ...prevCourse,
          course_status: "in_progress",
          student_progress: 0,
          completed_total_lessons: 0,
        }));
      }
    } catch (error) {
      // if (error.response) {
      //   console.error("Error restarting course:", error.response.data);
      // } else {
      //   console.error("Unexpected error:", error.message);
      // }
    }
  };

  return (
    <main>
      <SEO
        title={course ? `${course.title} ` : "Loading Course..."}
        description="Join Tech with Rathan to explore high-quality online courses, interactive lessons, and expert-led training designed to boost your skills and career."
        keywords="online courses, e-learning, Freshperience LMS, education, training"
        url={`https://techwithrathan.com/courses/${course?.slug}`}
      />
      {/* =======================
    Page intro START */}
      {loadings && (
        <div
          style={{
            position: "fixed", // FIXED to viewport
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0, 0, 0, 0.2)", // light overlay
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
            pointerEvents: "none", // optional: allows clicks to pass through if needed
          }}
        >
          <img
            src={spinner}
            alt="Loading..."
            style={{ width: 60, height: 60, objectFit: "contain" }}
          />
        </div>
      )}

      <section className="bg-light py-0 py-sm-5">
        <div className="container">
          <div className="row">
            <div className="col-lg-8 col-md-8">
              {/* Badge */}
              <h6 className="mb-2  mt-4 font-base btn-info-soft badge text-white ms-0 py-2~ px-4 rounded-2 d-inline-block">
                {course?.category?.category_name}
              </h6>
              {/* Title */}
              <h1>{course?.title}</h1>
              <p>{course?.subtitle}</p>
              {/* Content */}
              <ul className="list-inline mb-0">
                <li className="list-inline-item h6 me-3 mb-1 mb-sm-0">
                  <i className="fas fa-star text-warning me-2" />
                  {course?.ratings}/5.0
                </li>
                <li className="list-inline-item h6 me-3 mb-1 mb-sm-0">
                  <i className="fas fa-user-graduate text-orange me-2" />
                  {course?.total_enrolled}
                </li>
                <li className="list-inline-item h6 me-3 mb-1 mb-sm-0">
                  <i className="fas fa-signal text-success me-2" />
                  {course?.complexity}
                </li>
                <li className="list-inline-item h6 me-3 mb-1 mb-sm-0">
                  <i className="bi bi-check-circle-fill text-success me-2" />
                  Last updated {course?.updated_at}
                </li>
                <li className="list-inline-item h6 mb-0">
                  <i className="fas fa-globe text-info me-2" />
                  English
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>
      {/* =======================
    Page intro END */}
      {/* =======================
    Page content START */}
      <section className="pb-0 pt-5 py-lg-3">
        <div className="container">
          <div className="row flex-column-reverse flex-lg-row position-relative">
            {/* Main content START */}
            <CourseDetailsRightSide
              course={course}
              setSelectedPreviewVideo={setSelectedPreviewVideo}
              setselectedPreviewVideoLessonName={
                setselectedPreviewVideoLessonName
              }
            />
            {/* Main content END */}
            {/* Right sidebar START */}
            {/* For large screen */}
            <div
              className="col-lg-4 pt-5 end-0 d-none d-lg-block position-absolute"
              style={{ top: "-280px" }}
            >
              <div className="row mb-5 mb-lg-0">
                <div className="col-md-6 col-lg-12">
                  {/* Video START */}
                  {/* Video END */}
                  {/* Course info START */}
                  <div className="card  border">
                    <div className="card shadow p-1  ">
                      <div className="overflow-hidden rounded-3">
                        <img
                          src={course?.course_image}
                          className="card-img"
                          alt="course image"
                        />

                        <div className="bg-overlay bg-dark opacity-2" />
                        <div className="card-img-overlay d-flex align-items-start flex-column p-3">
                          <div className="m-auto">
                            {course?.promo_video ? (
                              <Link
                                to={course?.promo_video}
                                className="btn btn-lg text-danger btn-round btn-white-shadow mb-0"
                                data-bs-toggle="modal"
                                data-bs-target="#courseIntroPreviewModal"
                              >
                                <i className="fas fa-play" />
                              </Link>
                            ) : (
                              ""
                              // <Link className="btn btn-lg text-danger btn-round btn-white-shadow mb-0">
                              //   <i className="fas fa-play" />
                              // </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div
                      className="card-body  p-4"
                      style={{ minHeight: "400px" }}
                    >
                      {loading ? (
                        <div
                          className="d-flex justify-content-center align-items-center"
                          style={{ minHeight: "300px" }}
                        >
                          <img
                            src={spinner}
                            alt="Loading..."
                            className="spinner"
                          />
                        </div>
                      ) : (
                        <>
                          <div className="d-flex gap-2">
                            <div
                              className="d-flex align-items-center justify-content-center"
                              style={{
                                width: "20px",
                                height: "20px",
                                borderRadius: "50%",
                                background: "white",
                              }}
                            >
                              <Check size={16} strokeWidth={3} />
                            </div>
                            <p>This Premium course is included in plans.</p>
                          </div>
                          <h4>Subscribe to our courses</h4>
                          <p>
                            Start learning today — get access to this course and
                            all other courses with a Tech With Rathan
                            Membership.
                          </p>
                          <button
                            className="btn btn-success  w-100"
                            onClick={() =>
                              navigate("/subscribe", {
                                state: { scrollTo: "subscribeplans" },
                              })
                            }
                          >
                            Subscribe
                          </button>
                          <p className="m-auto">
                            Become a member to access all premium courses at a
                            cost-effective price. Cancel anytime.
                          </p>
                          {/* <p className="m-auto">Cancel anytime</p> */}
                          <div className="d-flex align-items-center mt-3 mb-3">
                            <hr className="flex-grow-1" />
                            <span className="mx-2">or</span>
                            <hr className="flex-grow-1" />
                          </div>
                          {/* Course buttons depending on the Enrollment */}
                          {EnrollmentStatus !== "" ? (
                            <>
                            {course?.category?.slug === "interview-questions-course" ? (""):(
                            <>
                              {/* Enrolled Section */}
                              <h4 className="fw-bold mb-2 me-2">
                                Course Progress
                              </h4>
                              <div className="overflow-hidden">
                                <div className="d-flex justify-content-between mb-1">
                                  <h6 className="mb-0 text-end">
                                    {course?.completed_total_lessons}/
                                    {course?.total_lessons}
                                  </h6>
                                  <h6 className="mb-0 text-end">
                                    {Math.round(course?.student_progress)}%
                                  </h6>
                                </div>
                                <div className="progress progress-sm bg-primary bg-opacity-10">
                                  <div
                                    className="progress-bar bg-info aos"
                                    role="progressbar"
                                    data-aos="slide-right"
                                    data-aos-delay={200}
                                    data-aos-duration={1000}
                                    data-aos-easing="ease-in-out"
                                    style={{
                                      width: `${Math.round(
                                        course?.student_progress
                                      )}%`,
                                    }}
                                    aria-valuenow={course?.student_progress}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                  ></div>
                                </div>
                              </div>
                            </>
                            )}
                              <div className="mt-3 d-grid">
                                {/* Enrolled & no progress: Start Course */}
                                  {course?.category?.slug === "interview-questions-course" ? (
                                  /* Interview course → Download button ONLY */
                                  <a
                                    href="/Tech With Rathan - Django Backend Developer Interview Questions.pdf"
                                    download
                                    className="btn btn-primary"
                                  >
                                    <i className="bi bi-download me-1" />
                                    Download PDF
                                  </a>
                                ) : (
                                  <>
                                  {course?.course_status === "enrolled" &&
                                    course?.completed_total_lessons === 0 &&
                                    course?.student_progress === 0 ? (
                                  <Link
                                  className="btn btn-info"
                                  to={`/lesson/${course.slug}/`}
                                  >
                                    Start Course
                                  </Link>
                                ) : (
                                  <>
                                    {/* Show Continue button for all cases except initial */}
                                    <Link
                                      className="btn btn-info"
                                      to={`/lesson/${course.slug}/`}
                                    >
                                      Continue Course
                                    </Link>

                                    {/* Show Complete Course button if in_progress */}
                                    {/* {(course?.course_status === "in_progress" ||
                                      course?.course_status === "enrolled") && (
                                      <div
                                        className="btn btn-outline-success mt-1"
                                        onClick={(e) => handleCompleteCourse(e)}
                                      >
                                        Complete Course
                                      </div>
                                    )} */}

                                    {/* Show Restart button if completed */}
                                    {course?.course_status === "completed" && (
                                      <div
                                        className="btn btn-outline-warning mt-1"
                                        onClick={(e) =>
                                          handleRestartCourse(
                                            e,
                                            course.slug,
                                            course.id
                                          )
                                        }
                                      >
                                        Restart Course
                                      </div>
                                    )}
                                  </>
                                )}
                                </>
                                )}
                              </div>
                            </>
                          ) : (
                            <>
                              {/* Not Enrolled Section */}
                              <div className="d-flex justify-content-between align-items-center">
                                {course?.course_type === "free" ? (
                                  <h3 className="fw-bold mb-0 me-2">FREE</h3>
                                ) : (
                                  <div className="d-flex align-items-center gap-2">
                                    <h3 className="fw-bold mb-0">
                                      {course?.country_price?.symbol}
                                      {course?.country_price?.amount}
                                    </h3>
                                    {course?.country_price?.regular_amount ? (
                                      <h5
                                        className="fw-bold text-muted mb-0"
                                        style={{
                                          textDecoration: "line-through",
                                        }}
                                      >
                                        {course?.country_price?.symbol}
                                        {course?.country_price?.regular_amount}
                                      </h5>
                                    ):""}
                                  </div>
                                )}
                                <div className="dropdown">
                                  <a
                                    href="#"
                                    className="btn btn-sm btn-light rounded mb-0 small"
                                    role="button"
                                    id="dropdownShare"
                                    data-bs-toggle="dropdown"
                                    aria-expanded="false"
                                  >
                                    <i className="fas fa-fw fa-share-alt" />
                                  </a>
                                  <ul
                                    className="dropdown-menu dropdown-w-sm dropdown-menu-end min-w-auto shadow rounded"
                                    aria-labelledby="dropdownShare"
                                  >
                                    <li>
                                      <a
                                        className="dropdown-item"
                                        href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
                                          window.location.origin +
                                            "/courses/" +
                                            course?.slug
                                        )}&text=${encodeURIComponent(
                                          course?.title
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        <i className="fab fa-twitter-square me-2" />
                                        Twitter
                                      </a>
                                    </li>
                                    <li>
                                      <a
                                        className="dropdown-item"
                                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                                          window.location.origin +
                                            "/courses/" +
                                            course?.slug
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        <i className="fab fa-facebook-square me-2" />
                                        Facebook
                                      </a>
                                    </li>
                                    <li>
                                      <a
                                        className="dropdown-item"
                                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                                          window.location.origin +
                                            "/course/" +
                                            course?.slug
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        <i className="fab fa-linkedin me-2" />
                                        LinkedIn
                                      </a>
                                    </li>
                                    <li>
                                      <a
                                        className="dropdown-item"
                                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                                          window.location.origin +
                                            "/courses/" +
                                            course?.slug
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        <i className="fab fa-whatsapp me-2" />
                                        WhatsApp
                                      </a>
                                    </li>
                                    <li>
                                      <a
                                        className="dropdown-item"
                                        href="#"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          navigator.clipboard.writeText(
                                            window.location.origin +
                                              "/courses/" +
                                              course?.slug
                                          );
                                          alert("Link copied to clipboard!");
                                        }}
                                      >
                                        <i className="fas fa-copy me-2" />
                                        Copy link
                                      </a>
                                    </li>
                                  </ul>
                                </div>
                              </div>

                              <div className="mt-3 d-grid">
                                {course?.course_type !== "free" && (
                                  <>
                                    {addToCartBtn === "Add to cart" && (
                                      <button
                                        onClick={() =>
                                          addToCart(course.id, "add_to_cart")
                                        }
                                        className="btn btn-outline-info"
                                      >
                                        Add to cart
                                      </button>
                                    )}

                                    {addToCartBtn === "Go to cart" && (
                                      <Link
                                        to={"/checkout"}
                                        className="btn btn-outline-info"
                                      >
                                        <i className="fa fa-check"></i> Go to
                                        cart
                                      </Link>
                                    )}

                                    {addToCartBtn === "Adding to cart" && (
                                      <button
                                        disabled
                                        className="btn btn-outline-info"
                                      >
                                        <i className="fa fa-spinner fa-spin"></i>{" "}
                                        Adding to cart
                                      </button>
                                    )}
                                  </>
                                )}
                                {course?.course_type === "free" ? (
                                  <button
                                    onClick={handleEnrollNow}
                                    className="btn btn-success"
                                    disabled={loadings}
                                  >
                                    Enroll Now
                                  </button>
                                ) : (
                                  <button
                                    onClick={() =>
                                      addToCart(course.id, "enroll_now")
                                    }
                                    className="btn btn-success"
                                  >
                                    Enroll Now
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                          {/* Divider */}
                          <hr />
                          <h5 className="mb-3">This course includes</h5>
                          <ul className="list-group list-group-borderless border-0">
                            <li className="list-group-item px-0 d-flex justify-content-between">
                              <span className="h6 fw-light mb-0">
                                <i className="fas fa-fw fa-book-open text-primary" />{" "}
                                Lectures
                              </span>
                              <span>{course?.total_lessons}</span>
                            </li>
                            <li className="list-group-item px-0 d-flex justify-content-between">
                              <span className="h6 fw-light mb-0">
                                <i className="fas fa-fw fa-clock text-primary" />{" "}
                                Duration
                              </span>
                              <span>{course?.total_video_duration}</span>
                            </li>
                            <li className="list-group-item px-0 d-flex justify-content-between">
                              <span className="h6 fw-light mb-0">
                                <i className="fas fa-fw fa-signal text-primary" />{" "}
                                Complexity
                              </span>
                              <span>{course?.complexity}</span>
                            </li>
                            <li className="list-group-item px-0 d-flex justify-content-between">
                              <span className="h6 fw-light mb-0">
                                <i className="fas fa-fw fa-globe text-primary" />{" "}
                                Language
                              </span>
                              <span>English</span>
                            </li>
                            <li className="list-group-item px-0 d-flex justify-content-between">
                              <span className="h6 fw-light mb-0">
                                <i className="fas fa-fw fa-medal text-primary" />{" "}
                                Certificate
                              </span>
                              {course?.course_type === "paid" ? (
                                <span>Yes</span>
                              ) : (
                                <span>No</span>
                              )}
                            </li>
                          </ul>
                          {/* Divider */}
                          <hr />
                          <div className="d-sm-flex align-items-center">
                            <div className="avatar avatar-xl">
                              <img
                                className="avatar-img rounded-circle"
                                src={course?.instructor?.profile_picture}
                                alt="avatar"
                              />
                            </div>
                            <div className="ms-sm-3 mt-2 mt-sm-0">
                              <h5 className="mb-0">
                                <a href="#">By {course?.instructor?.name}</a>
                              </h5>
                              <p className="mb-0 small">
                                {course?.instructor?.designation}
                              </p>
                            </div>
                          </div>
                          <div className="d-sm-flex justify-content-sm-between align-items-center mt-0 mt-sm-2">
                            {course?.instructor?.facebook_link && (
                              <a
                                href={course.instructor.facebook_link}
                                className="text-facebook"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fab fa-facebook fa-2x"></i>
                              </a>
                            )}
                            {course?.instructor?.linkedin_link && (
                              <a
                                href={course.instructor.linkedin_link}
                                className="text-linkedIn"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fab fa-linkedin fa-2x"></i>
                              </a>
                            )}
                            {course?.instructor?.github_link && (
                              <a
                                href={course.instructor.github_link}
                                className="text-github"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fab fa-github fa-2x"></i>
                              </a>
                            )}
                            {course?.instructor?.youtube_link && (
                              <a
                                href={course.instructor.youtube_link}
                                className="text-youtube"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fab fa-youtube fa-2x"></i>
                              </a>
                            )}
                            {course?.instructor?.instagram_link && (
                              <a
                                href={course.instructor.instagram_link}
                                className="text-instagram"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fab fa-instagram fa-2x"></i>
                              </a>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  {/* Course info END */}
                </div>
              </div>
              {/* Row End */}
            </div>

            {/* for mobile screen */}
            <div className="col-12 d-block d-lg-none  pt-lg-0">
              <div className="row mb-5 mb-lg-0">
                <div className="col-md-6 col-lg-12">
                  {/* Video START */}
                  {/* Video END */}
                  {/* Course info START */}
                  <div className="card  border">
                    <div className="card shadow p-1  ">
                      <div className="overflow-hidden rounded-3">
                        <img
                          src={course?.course_image}
                          className="card-img"
                          alt="course image"
                        />

                        <div className="bg-overlay bg-dark opacity-2" />
                        <div className="card-img-overlay d-flex align-items-start flex-column p-3">
                          <div className="m-auto">
                            {course?.promo_video ? (
                              <Link
                                to={course?.promo_video}
                                className="btn btn-lg text-danger btn-round btn-white-shadow mb-0"
                                data-bs-toggle="modal"
                                data-bs-target="#courseIntroPreviewModal"
                              >
                                <i className="fas fa-play" />
                              </Link>
                            ) : (
                              <Link className="btn btn-lg text-danger btn-round btn-white-shadow mb-0">
                                <i className="fas fa-play" />
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div
                      className="card-body  p-4"
                      style={{ minHeight: "400px" }}
                    >
                      {loading ? (
                        <div
                          className="d-flex justify-content-center align-items-center"
                          style={{ minHeight: "300px" }}
                        >
                          <img
                            src={spinner}
                            alt="Loading..."
                            className="spinner"
                          />
                        </div>
                      ) : (
                        <>
                          <div className="d-flex gap-2">
                            <div
                              className="d-flex align-items-center justify-content-center"
                              style={{
                                width: "20px",
                                height: "20px",
                                borderRadius: "50%",
                                background: "white",
                              }}
                            >
                              <Check size={16} strokeWidth={3} />
                            </div>
                            <p>This Premium course is included in plans.</p>
                          </div>
                          <h3>Subscribe to our courses</h3>
                          <p>
                            Start learning today — get access to this course and
                            all other courses with a Tech With Rathan
                            Membership.
                          </p>
                          <button
                            className="btn btn-success  w-100"
                            onClick={() =>
                              navigate("/subscribe", {
                                state: { scrollTo: "subscribeplans" },
                              })
                            }
                          >
                            Subscribe
                          </button>
                          <p className="m-auto">
                            Become a member to access all premium courses at a
                            cost-effective price. Cancel anytime.
                          </p>
                          {/* <p className="m-auto">Cancel anytime</p> */}
                          <div className="d-flex align-items-center mt-3 mb-3">
                            <hr className="flex-grow-1" />
                            <span className="mx-2">or</span>
                            <hr className="flex-grow-1" />
                          </div>
                          {/* Course buttons depending on the Enrollment */}
                          {EnrollmentStatus !== "" ? (
                            <>
                              {/* Enrolled Section */}
                              <h4 className="fw-bold mb-2 me-2">
                                Course Progress
                              </h4>
                              <div className="overflow-hidden">
                                <div className="d-flex justify-content-between mb-1">
                                  <h6 className="mb-0 text-end">
                                    {course?.completed_total_lessons}/
                                    {course?.total_lessons}
                                  </h6>
                                  <h6 className="mb-0 text-end">
                                    {Math.round(course?.student_progress)}%
                                  </h6>
                                </div>
                                <div className="progress progress-sm bg-primary bg-opacity-10">
                                  <div
                                    className="progress-bar bg-info aos"
                                    role="progressbar"
                                    data-aos="slide-right"
                                    data-aos-delay={200}
                                    data-aos-duration={1000}
                                    data-aos-easing="ease-in-out"
                                    style={{
                                      width: `${Math.round(
                                        course?.student_progress
                                      )}%`,
                                    }}
                                    aria-valuenow={course?.student_progress}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                  ></div>
                                </div>
                              </div>

                              <div className="mt-3 d-grid">
                                {/* Enrolled & no progress: Start Course */}
                                {course?.course_status === "enrolled" &&
                                course?.completed_total_lessons === 0 &&
                                course?.student_progress === 0 ? (
                                  <Link
                                    className="btn btn-info"
                                    to={`/lesson/${course.slug}/`}
                                  >
                                    Start Course
                                  </Link>
                                ) : (
                                  <>
                                    {/* Show Continue button for all cases except initial */}
                                    <Link
                                      className="btn btn-info"
                                      to={`/lesson/${course.slug}/`}
                                    >
                                      Continue Course
                                    </Link>

                                    {/* Show Complete Course button if in_progress */}
                                    {/* {(course?.course_status === "in_progress" ||
                                      course?.course_status === "enrolled") && (
                                      <div
                                        className="btn btn-outline-success mt-1"
                                        onClick={(e) => handleCompleteCourse(e)}
                                      >
                                        Complete Course
                                      </div>
                                    )} */}

                                    {/* Show Restart button if completed */}
                                    {course?.course_status === "completed" && (
                                      <div
                                        className="btn btn-outline-warning mt-1"
                                        onClick={(e) =>
                                          handleRestartCourse(
                                            e,
                                            course.slug,
                                            course.id
                                          )
                                        }
                                      >
                                        Restart Course
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            </>
                          ) : (
                            <>
                              {/* Not Enrolled Section */}
                              <div className="d-flex justify-content-between align-items-center">
                                {course?.course_type === "free" ? (
                                  <h3 className="fw-bold mb-0 me-2">FREE</h3>
                                ) : (
                                  <div className="d-flex align-items-center gap-2">
                                    <h3 className="fw-bold mb-0">
                                      {course?.country_price?.symbol}
                                      {course?.country_price?.amount}
                                    </h3>
                                    {course?.country_price?.regular_amount ? (
                                      <h5
                                        className="fw-bold text-muted mb-0"
                                        style={{
                                          textDecoration: "line-through",
                                        }}
                                      >
                                        {course?.country_price?.symbol}
                                        {course?.country_price?.regular_amount}
                                      </h5>
                                    ):""}
                                  </div>
                                )}
                                <div className="dropdown">
                                  <a
                                    href="#"
                                    className="btn btn-sm btn-light rounded mb-0 small"
                                    role="button"
                                    id="dropdownShare"
                                    data-bs-toggle="dropdown"
                                    aria-expanded="false"
                                  >
                                    <i className="fas fa-fw fa-share-alt" />
                                  </a>
                                  <ul
                                    className="dropdown-menu dropdown-w-sm dropdown-menu-end min-w-auto shadow rounded"
                                    aria-labelledby="dropdownShare"
                                  >
                                    <li>
                                      <a
                                        className="dropdown-item"
                                        href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(
                                          window.location.origin +
                                            "/courses/" +
                                            course?.slug
                                        )}&text=${encodeURIComponent(
                                          course?.title
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        <i className="fab fa-twitter-square me-2" />
                                        Twitter
                                      </a>
                                    </li>
                                    <li>
                                      <a
                                        className="dropdown-item"
                                        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                                          window.location.origin +
                                            "/courses/" +
                                            course?.slug
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        <i className="fab fa-facebook-square me-2" />
                                        Facebook
                                      </a>
                                    </li>
                                    <li>
                                      <a
                                        className="dropdown-item"
                                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                                          window.location.origin +
                                            "/course/" +
                                            course?.slug
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        <i className="fab fa-linkedin me-2" />
                                        LinkedIn
                                      </a>
                                    </li>
                                    <li>
                                      <a
                                        className="dropdown-item"
                                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                                          window.location.origin +
                                            "/courses/" +
                                            course?.slug
                                        )}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
                                        <i className="fab fa-whatsapp me-2" />
                                        WhatsApp
                                      </a>
                                    </li>
                                    <li>
                                      <a
                                        className="dropdown-item"
                                        href="#"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          navigator.clipboard.writeText(
                                            window.location.origin +
                                              "/courses/" +
                                              course?.slug
                                          );
                                          alert("Link copied to clipboard!");
                                        }}
                                      >
                                        <i className="fas fa-copy me-2" />
                                        Copy link
                                      </a>
                                    </li>
                                  </ul>
                                </div>
                              </div>

                              <div className="mt-3 d-grid">
                                {course?.course_type !== "free" && (
                                  <>
                                    {addToCartBtn === "Add to cart" && (
                                      <button
                                        onClick={() =>
                                          addToCart(course.id, "add_to_cart")
                                        }
                                        className="btn btn-outline-info"
                                      >
                                        Add to cart
                                      </button>
                                    )}

                                    {addToCartBtn === "Go to cart" && (
                                      <Link
                                        to={"/checkout"}
                                        className="btn btn-outline-info"
                                      >
                                        <i className="fa fa-check"></i> Go to
                                        cart
                                      </Link>
                                    )}

                                    {addToCartBtn === "Adding to cart" && (
                                      <button
                                        disabled
                                        className="btn btn-outline-info"
                                      >
                                        <i className="fa fa-spinner fa-spin"></i>{" "}
                                        Adding to cart
                                      </button>
                                    )}
                                  </>
                                )}
                                {course?.course_type === "free" ? (
                                  <button
                                    onClick={handleEnrollNow}
                                    className="btn btn-success"
                                    disabled={loadings}
                                  >
                                    Enroll Now
                                  </button>
                                ) : (
                                  <button
                                    onClick={() =>
                                      addToCart(course.id, "enroll_now")
                                    }
                                    className="btn btn-success"
                                  >
                                    Enroll Now
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                          {/* Divider */}
                          <hr />
                          <h5 className="mb-3">This course includes</h5>
                          <ul className="list-group list-group-borderless border-0">
                            <li className="list-group-item px-0 d-flex justify-content-between">
                              <span className="h6 fw-light mb-0">
                                <i className="fas fa-fw fa-book-open text-primary" />{" "}
                                Lectures
                              </span>
                              <span>{course?.total_lessons}</span>
                            </li>
                            <li className="list-group-item px-0 d-flex justify-content-between">
                              <span className="h6 fw-light mb-0">
                                <i className="fas fa-fw fa-clock text-primary" />{" "}
                                Duration
                              </span>
                              <span>{course?.total_video_duration}</span>
                            </li>
                            <li className="list-group-item px-0 d-flex justify-content-between">
                              <span className="h6 fw-light mb-0">
                                <i className="fas fa-fw fa-signal text-primary" />{" "}
                                Complexity
                              </span>
                              <span>{course?.complexity}</span>
                            </li>
                            <li className="list-group-item px-0 d-flex justify-content-between">
                              <span className="h6 fw-light mb-0">
                                <i className="fas fa-fw fa-globe text-primary" />{" "}
                                Language
                              </span>
                              <span>English</span>
                            </li>
                            <li className="list-group-item px-0 d-flex justify-content-between">
                              <span className="h6 fw-light mb-0">
                                <i className="fas fa-fw fa-medal text-primary" />{" "}
                                Certificate
                              </span>
                              {course?.course_type === "paid" ? (
                                <span>Yes</span>
                              ) : (
                                <span>No</span>
                              )}
                            </li>
                          </ul>
                          {/* Divider */}
                          <hr />
                          <div className="d-sm-flex align-items-center">
                            <div className="avatar avatar-xl">
                              <img
                                className="avatar-img rounded-circle"
                                src={course?.instructor?.profile_picture}
                                alt="avatar"
                              />
                            </div>
                            <div className="ms-sm-3 mt-2 mt-sm-0">
                              <h5 className="mb-0">
                                <a href="#">By {course?.instructor?.name}</a>
                              </h5>
                              <p className="mb-0 small">
                                {course?.instructor?.designation}
                              </p>
                            </div>
                          </div>
                          <div className="d-sm-flex justify-content-sm-between align-items-center mt-0 mt-sm-2">
                            {course?.instructor?.facebook_link && (
                              <a
                                href={course.instructor.facebook_link}
                                className="text-facebook"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fab fa-facebook fa-2x"></i>
                              </a>
                            )}
                            {course?.instructor?.linkedin_link && (
                              <a
                                href={course.instructor.linkedin_link}
                                className="text-linkedIn"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fab fa-linkedin fa-2x"></i>
                              </a>
                            )}
                            {course?.instructor?.github_link && (
                              <a
                                href={course.instructor.github_link}
                                className="text-github"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fab fa-github fa-2x"></i>
                              </a>
                            )}
                            {course?.instructor?.youtube_link && (
                              <a
                                href={course.instructor.youtube_link}
                                className="text-youtube"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fab fa-youtube fa-2x"></i>
                              </a>
                            )}
                            {course?.instructor?.instagram_link && (
                              <a
                                href={course.instructor.instagram_link}
                                className="text-instagram"
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <i className="fab fa-instagram fa-2x"></i>
                              </a>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  {/* Course info END */}
                </div>
              </div>
              {/* Row End */}
            </div>
            {/* Right sidebar END */}
          </div>
          {/* Row END */}
        </div>
      </section>

      {/* Model for promo video  */}
      <div
        className="modal fade modal-lg"
        id="courseIntroPreviewModal"
        tabIndex={-1}
        aria-labelledby="courseIntroPreviewModal"
        data-bs-backdrop="static"
        data-bs-keyboard="false"
        aria-hidden="true"
      >
        <div className="modal-dialog">
          <div className="modal-content bg-light courseIntroPreview">
            <div className="modal-header">
              <h5 className="modal-title" id="courseTitle">
                {course?.title}
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
                onClick={PauseVideoHandle}
              />
            </div>
            <div className="modal-body">
              <div className="ratio ratio-16x9">
                <iframe
                  ref={videoRef}
                  width="100%"
                  height="100%"
                  src={getEmbedUrl(course?.promo_video)}
                  title="Course Intro Video"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* New lesson preview modal */}

      <div
        className="modal fade modal-lg"
        id="lessonPreviewModal"
        tabIndex={-1}
        aria-labelledby="lessonPreviewModalLabel"
        data-bs-backdrop="static"
        data-bs-keyboard="false"
        aria-hidden="true"
      >
        <div className="modal-dialog">
          <div className="modal-content bg-light courseIntroPreview">
            <div className="modal-header">
              <h5 className="modal-title">
                Lesson Preview - {selectedPreviewVideoLessonName}
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
                onClick={pauseLessonVideo}
              />
            </div>
            <div className="modal-body">
              <div className="ratio ratio-16x9">
                <iframe
                  ref={lessonVideoRef}
                  src={getEmbedUrl(selectedPreviewVideo)}
                  title={`Lesson Preview - ${selectedPreviewVideoLessonName}`}
                  allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal for login  */}
      <Modal show={show} centered onHide={handleClose}>
        <Modal.Header closeButton>
          <Modal.Title>Login for a quick checkout</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="col-12 col-lg-12 m-auto">
            <div className="row my-3">
              <div className="col-sm-12 col-xl-12 m-auto">
                {/* Title */}

                {/* Form START */}
                <form onSubmit={handleSubmit}>
                  {/* Email */}
                  <div className="mb-4">
                    <label htmlFor="exampleInputEmail1" className="form-label">
                      Email address *
                    </label>
                    <div className="input-group input-group-lg">
                      <span className="input-group-text bg-light rounded-start border-0 text-secondary px-3">
                        <i className="bi bi-envelope-fill" />
                      </span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="form-control border-0 bg-light rounded-end ps-1"
                        placeholder="Enter email address"
                        required
                      />
                    </div>
                  </div>
                  {/* Password */}
                  <div className="mb-4">
                    <label htmlFor="inputPassword5" className="form-label">
                      Password *
                    </label>
                    <div className="input-group input-group-lg">
                      <span className="input-group-text bg-light rounded-start border-0 text-secondary px-3">
                        <i className="fas fa-lock" />
                      </span>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="form-control border-0 bg-light rounded-end ps-1"
                        placeholder="Password"
                        id="inputPassword5"
                      />
                    </div>
                  </div>
                  {/* Check box */}
                  <div className="mb-4 d-flex justify-content-between mb-4">
                    <div className="text-primary-hover">
                      <Link to="/forget/password">
                        <u>Forgot password?</u>
                      </Link>
                    </div>
                  </div>

                  {errorMessage && (
                    <div className="alert alert-danger" role="alert">
                      {errorMessage}
                    </div>
                  )}

                  {/* Button */}
                  <div className="align-items-center mt-0">
                    <div className="d-grid">
                      <button className="btn btn-info mb-0" type="submit">
                        Login
                      </button>
                    </div>
                  </div>
                </form>
                {/* Form END */}
                {/* Social buttons and divider */}
                <div className="row">
                  {/* Divider with text */}
                  <div className="position-relative my-4">
                    <hr />
                    <p className="small position-absolute top-50 start-50 translate-middle bg-body px-5">
                      Or
                    </p>
                  </div>
                  {/* Social btn */}
                  <div className="col-xxl-6 d-grid">
                    <GoogleLoginButton fromCheckout={true} />
                  </div>
                  {/* Sign up link */}
                  <div className="mt-4 text-center">
                    <span>
                      Don't have an account?{" "}
                      <Link to="/register">Signup here</Link>
                    </span>
                  </div>
                </div>
              </div>
            </div>{" "}
            {/* Row END */}
          </div>
        </Modal.Body>
      </Modal>
    </main>
  );
};

export default CourseDetail;
