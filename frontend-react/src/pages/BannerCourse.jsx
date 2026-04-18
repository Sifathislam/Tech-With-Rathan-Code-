import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { v4 as uuidv4 } from "uuid";
import axiosInstance from "../../axiosInstance";
import { useCart } from "../CartContext";
import useUserIP from "../hooks/useUserIP";

const BannerCourse = () => {
  const navigate = useNavigate();
  const ip = useUserIP();
  const { setCartItemsCount } = useCart();
  
  const [interviewCourse, setInterviewCourse] = useState(null);
  const [cartId, setCartId] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem("accessToken"));
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showBanner, setShowBanner] = useState(false);

  // Generate or get cart ID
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

  // Fetch interview questions course
  useEffect(() => {
    const fetchInterviewCourse = async () => {
      try {
        const response = await axiosInstance.get(`/courses/?ip=${ip}`);
        console.log(response)
        const courses = response.data;
        console.log(courses)
        
        // Find the first course with category slug "interview-questions-course"
        const interviewQuestionsCourse = courses.find(
          (course) => course?.category?.slug === "interview-questions-course"
        );

        if (interviewQuestionsCourse) {
          setInterviewCourse(interviewQuestionsCourse);
          setShowBanner(true);
          
          // Check if user is enrolled (only if logged in)
          if (isLoggedIn) {
            checkEnrollmentStatus(interviewQuestionsCourse.id);
          }
          console.log(isEnrolled)
        }
      } catch (error) {
        console.error("Failed~ to fetch interview course:", error);
      }
    };

    fetchInterviewCourse();
  }, [ip, isLoggedIn]);

  // Check enrollment status
  const checkEnrollmentStatus = async (courseId) => {
    try {
      const response = await axiosInstance.get(`/check-enrollment/${courseId}/`);
      console.log(response)
      if (response.data.course_status === "enrolled") {
        setIsEnrolled(true);
      }
    } catch (error) {
      console.error("Error checking enrollment:", error);
    }
  };

  // Handle banner click
  const handleBannerClick = async () => {
    if (!interviewCourse) return;

    setLoading(true);

    try {
      // If enrolled, redirect to lessons page
      if (isEnrolled) {
        return;
      }

      // If free course and logged in, enroll directly
      if (interviewCourse.course_type === "free" && isLoggedIn) {
        const response = await axiosInstance.post(`free-enroll/${interviewCourse.id}/`);
        if (response.data.success) {
          toast.success("Successfully enrolled in the course!");
          navigate(`/enrolled-courses/`);
        }
        return;
      }

      // If paid course or not logged in, add to cart and redirect to checkout
      const payload = {
        course_id: interviewCourse.id,
        cart_id: cartId,
      };

      const response = await axiosInstance.post("/add-to-cart/", payload);
      
      if (response.data.message === "already_in_cart") {
        navigate("/checkout");
      } else {

        setCartItemsCount((prevCount) => prevCount + 1);
        console.log("added to cart")
        navigate("/checkout");
      }
    } catch (error) {
      console.error("Banner action failed:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Don't show banner if no interview course found
  if (!showBanner || !interviewCourse) {
    return null;
  }

  return (
    <section className="pt-5 pb-0">
      <div className="container">
        <div className="row">
          <div className="col-12">
            <div
              onClick={handleBannerClick}
              className="p-4 text-center position-relative"
              style={{
                border: "3px dashed rgba(247, 222, 46, 0.96)",
                borderRadius: "12px",
                backgroundColor: "rgba(0, 217, 255, 0.05)",
                backdropFilter: "blur(10px)",
                cursor: loading ? "wait" : "pointer",
                transition: "all 0.3s ease",
                opacity: loading ? 0.7 : 1,
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.currentTarget.style.backgroundColor = "rgba(0, 217, 255, 0.1)";
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow = "0 4px 20px rgba(0, 217, 255, 0.3)";
                }
              }}
              onMouseLeave={(e) => {
                if (!loading) {
                  e.currentTarget.style.backgroundColor = "rgba(0, 217, 255, 0.05)";
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow = "none";
                }
              }}
            >
              {loading && (
                <div
                  className="position-absolute top-50 start-50 translate-middle"
                  style={{ zIndex: 10 }}
                >
                  <div className="spinner-border text-info" role="status">
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
              )}

              <div className="mb-3" style={{ fontSize: "2.5rem" }}>
                🎓
              </div>
              <h3 className="mb-2 text-white">
                {isEnrolled 
                  ? `Continue Learning: ${interviewCourse.title}` 
                  : `Special Offer: ${interviewCourse.title}`}
              </h3>
              <p className="mb-2 text-muted">
                {isEnrolled
                  ? "Click here to continue your learning journey"
                  : interviewCourse.course_type === "free"
                  ? "Click here to enroll for FREE!"
                  : "Click here to add to cart and checkout"}
              </p>
              
              {!isEnrolled && interviewCourse.course_type === "paid" && (
                <div className="mt-3">
                  {interviewCourse?.country_price?.amount ? (
                    <>
                      <span className="text-info fw-bold fs-4">
                        {interviewCourse.country_price?.symbol}
                        {Number(interviewCourse.country_price?.amount) % 1 === 0
                          ? Number(interviewCourse.country_price?.amount).toFixed(0)
                          : interviewCourse.country_price?.amount}
                      </span>
                      {interviewCourse?.country_price?.regular_amount && (
                        <span className="text-muted text-decoration-line-through ms-2 fs-5">
                          {interviewCourse?.country_price?.symbol}
                          {Number(interviewCourse.country_price?.regular_amount) % 1 === 0
                            ? Number(interviewCourse.country_price?.regular_amount).toFixed(0)
                            : interviewCourse.country_price?.regular_amount}
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="fw-bold fs-4 text-info">
                      {interviewCourse?.country_price?.symbol || "$"}
                      {Number(interviewCourse.country_price?.regular_amount || interviewCourse.regular_price) % 1 === 0
                        ? Number(interviewCourse.country_price?.regular_amount || interviewCourse.regular_price).toFixed(0)
                        : interviewCourse.country_price?.regular_amount || interviewCourse.regular_price}
                    </span>
                  )}
                </div>
              )}

              <div className="mt-3">
                <span className="badge bg-info bg-opacity-20 text-white px-3 py-2">
                  {isEnrolled ?  <a
                              href="\Tech With Rathan - Django Backend Developer Interview Questions.pdf"
                              download
                              className="text-decoration-none d-flex align-items-center gap-2 centered-text text-white"
                            >
                              <svg
                                width="16"
                                height="16"
                                fill="currentColor"
                                viewBox="0 0 16 16"
                                style={{ marginRight: "5px" }}
                              >
                                <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" />
                                <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" />
                              </svg>
                              Download PDF
                            </a>
                  
                  
                  : "Click to Continue →"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BannerCourse;