import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { MoreVertical, Star } from "lucide-react";
import { useEffect, useState } from "react";
import axiosInstance from "../../axiosInstance";
import CourseReviewModal from "./CoureReviewModal";

dayjs.extend(relativeTime);

export default function CourseReviews({ courseId }) {
  const [expandedReview, setExpandedReview] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalComments, setTotalComments] = useState(0);

  useEffect(() => {
    if (!courseId) return;
    const fetchReviews = async () => {
      setLoading(true);
      try {
        const response = await axiosInstance.get(
          `/reviews/?course_id=${courseId}`
        );
        setReviews(response.data.results.reviews);
        setTotalComments(response.data.results?.total_comments || 0);
      } catch (err) {
        console.error("Error fetching reviews:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, [courseId, showAll]);

  const toggleExpand = (id) => {
    setExpandedReview(expandedReview === id ? null : id);
  };

  const renderStars = (rating) => {
    return [...Array(5)].map((_, index) => (
      <Star
        key={index}
        size={16}
        fill={index < rating ? "#f4b400" : "none"}
        stroke={index < rating ? "#f4b400" : "#d1d5db"}
        strokeWidth={1.5}
      />
    ));
  };

  const formatTimeAgo = (date) => {
    return dayjs(date).fromNow();
  };

  return (
    <div id="review-show">
      <div className=" shadow-sm">
        <div className="d-flex align-items-center mb-4 pb-3 border-bottom">
          <Star size={24} fill="#f4b400" stroke="#f4b400" className="me-2" />
          <h4 className="mb-0 me-3">Course Reviews</h4>
          <span className="text-muted">• {totalComments} ratings</span>
        </div>

        {loading ? (
          <p>Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="text-center text-muted">
            There are no reviews for this course yet.
          </p>
        ) : (
          <div className="row g-4">
            {reviews.slice(0, 4).map((review) => (
              <div key={review.id} className="col-md-6">
                <div className="border rounded p-3 h-100">
                  <div className="d-flex justify-content-between mb-3">
                    <div className="d-flex align-items-start">
                      <div className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold me-3 reviewer-circle">
                        {review.reviewer_name
                          ? review.reviewer_name[0].toUpperCase()
                          : "U"}
                      </div>
                      <div>
                        <h6 className="mb-1">
                          {review.reviewer_name || "Anonymous"}
                        </h6>
                        <div className="d-flex flex-wrap align-items-center mb-1 mb-sm-0 gap-2">
                          {renderStars(review.rating)}
                          <small className="text-muted">
                            {formatTimeAgo(review.created)}
                          </small>
                        </div>
                      </div>
                    </div>
                    <button className="btn btn-link text-dark p-0 border-0">
                      <MoreVertical size={20} />
                    </button>
                  </div>

                  <p
                    className="mb-3"
                    style={{ fontSize: "14px", lineHeight: "1.6" }}
                  >
                    {expandedReview === review.id && review.content
                      ? review.content
                      : review.content?.slice(0, 150) +
                        (review.content?.length > 150 ? "..." : "")}
                  </p>

                  {review.content?.length > 150 && (
                    <button
                      className="btn btn-link text-primary p-0 mb-3 text-decoration-none fw-semibold"
                      style={{ fontSize: "14px" }}
                      onClick={() => toggleExpand(review.id)}
                    >
                      {expandedReview === review.id ? "Show less" : "Show more"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
        {reviews.length === 0 ? (
          ""
        ) : (
          <div className="mt-4 pt-3 border-top">
            <button
              className="btn btn-outline-primary mt-3"
              onClick={() => setShowAll(true)}
            >
              Show all reviews
            </button>
            <CourseReviewModal
              showAll={showAll}
              setShowAll={setShowAll}
              courseId={courseId}
              reviews={reviews}
              setReviews={setReviews}
            />
          </div>
        )}
      </div>
    </div>
  );
}
