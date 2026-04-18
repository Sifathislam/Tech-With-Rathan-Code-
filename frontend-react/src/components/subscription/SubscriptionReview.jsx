import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { MoreVertical, Star } from "lucide-react";
import { useEffect, useState } from "react";
import axiosInstance from "../../../axiosInstance";
import SubscriptonReviewModal from "./SubscriptionModalReview";

dayjs.extend(relativeTime);

export default function SubscriptionReviews() {
  const [expandedReview, setExpandedReview] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalComments, setTotalComments] = useState(0);

  useEffect(() => {
    const fetchReviews = async () => {
      setLoading(true);
      try {
        const response = await axiosInstance.get("reviews-subscription-page/");
        setReviews(response.data.results.reviews);
        setTotalComments(response.data.results?.total_comments || 0);
      } catch (err) {
        console.error("Error fetching reviews:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, [showAll]);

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
    <div className="container" style={{ maxWidth: "1030px", width: "100%" }}>
      <div className="d-flex align-items-center mb-4 pb-3 ">
        {/* <Star size={24} fill="#f4b400" stroke="#f4b400" className="me-2" />
        <h4 className="mb-0 me-3">Reviews</h4> */}
        {/* <span className="text-muted">• {totalComments} ratings</span> */}
      </div>

      {loading ? (
        <p>Loading reviews...</p>
      ) : reviews.length === 0 ? (
        ""
      ) : (
        <div className="row g-4">
          {reviews.slice(0, 6).map((review) => (
            <div key={review.id} className="col-md-6">
              <div className="border rounded p-3 h-100">
                <div className="d-flex justify-content-between mb-3">
                  <div className="d-flex align-items-start">
                    <div
                      className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold me-3 reviewer-circle"

                    >
                      {review.reviewer_name
                        ? review.reviewer_name[0].toUpperCase()
                        : "U"}
                    </div>
                    <div>
                      <h6 className="mb-1">
                        {review.reviewer_name || "Anonymous"}
                      </h6>
                      <div className="d-flex align-items-center mb-1 gap-2">
                        {renderStars(review.rating)}
                        <small className="text-muted">
                          {formatTimeAgo(review.created)}
                        </small>
                      </div>
                      <p
                        className="mb-2 text-muted fst-italic"
                        style={{ fontSize: "13px" }}
                      >
                        {review.course_title}
                      </p>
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
        <div className="mt-4 pt-3 ">
          <button
            className="btn btn-outline-primary mt-3"
            onClick={() => setShowAll(true)}
          >
            Show all reviews
          </button>
          <SubscriptonReviewModal
            showAll={showAll}
            setShowAll={setShowAll}
            reviews={reviews}
            setReviews={setReviews}
          />
        </div>
      )}
    </div>
  );
}
