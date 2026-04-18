import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { MoreVertical, Search, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import axiosInstance from "../../../axiosInstance";

dayjs.extend(relativeTime);

const SubscriptonReviewModal = ({ showAll, setShowAll }) => {
  const [reviews, setReviews] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    next: null,
    previous: null,
    count: 0,
  });
  const [totalComments, setTotalComments] = useState(0);
  const [ratingDistribution, setRatingDistribution] = useState([]);
  const [selectedRating, setSelectedRating] = useState(null);

  const fetchReviews = async (url) => {
    setLoading(true);
    try {
      let apiUrl = url || "reviews-subscription-page/";

      if (searchText) apiUrl += `?search=${searchText}`;
      if (selectedRating) apiUrl += `?rating=${selectedRating}`;

      const response = await axiosInstance.get(apiUrl);
      const data = response.data;

      // Handle pagination
      if (url) {
        setReviews((prev) => [...prev, ...data.results.reviews]);
      } else {
        setReviews(data.results.reviews);
      }

      setPagination({
        next: data.next,
        previous: data.previous,
        count: data.count,
      });

      setTotalComments(data.results.total_comments);
      setRatingDistribution(data.results.rating_distribution);
    } catch (err) {
      console.error("Error fetching reviews:", err);
      setReviews([]);
      setPagination({ next: null, previous: null, count: 0 });
      setTotalComments(0);
      setRatingDistribution([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (showAll) {
      fetchReviews();
    }
  }, [showAll, selectedRating]); // refresh when modal opens or rating filter changes

  useEffect(() => {
    if (showAll) {
      // Stop background scrolling
      document.body.style.overflow = "hidden";
    } else {
      // Restore background scrolling
      document.body.style.overflow = "";
    }

    return () => {
      // Reset if component unmounts
      document.body.style.overflow = "";
    };
  }, [showAll]);

  const handleShowMore = () => {
    if (pagination.next) fetchReviews(pagination.next);
  };

  const handleSearch = () => {
    fetchReviews();
  };

  const renderStars = (rating, maxStars = 5) => (
    <div className="d-flex gap-1">
      {[...Array(maxStars)].map((_, index) => (
        <Star
          key={index}
          size={16}
          fill={index < rating ? "#f59e0b" : "none"}
          className={index < rating ? "star-icon" : "star-icon-gray"}
        />
      ))}
    </div>
  );

  if (!showAll) return null;

  return createPortal(
    <div
      className="modal d-block"
      style={{
        backgroundColor: "rgba(0,0,0,0.5)",
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        overflowY: "auto",
        zIndex: 1050,
      }}
    >
      <div
        className="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable"
        style={{ maxWidth: "90%", width: "1200px" }}
      >
        <div className="modal-content">
          {/* Header */}
          <div className="modal-header border-0 pb-0 flex-wrap">
            <div className="d-flex align-items-center gap-2 flex-grow-1 flex-wrap">
              <Star size={24} fill="#f59e0b" className="star-icon" />
              <h5 className="modal-title fw-bold mb-0">Course Reviews</h5>
              <span className="text-muted">• {totalComments} ratings</span>
            </div>
            <button
              type="button"
              className="btn-close"
              onClick={() => setShowAll(false)}
            ></button>
          </div>

          {/* Body */}
          <div className="modal-body">
            <div className="row g-4">
              {/* Left: Rating Distribution & Search */}
              <div className="col-12 col-md-5 border-end border-md-end-1 border-0">
                <div className="pe-md-4">
                  {ratingDistribution.map((item) => (
                    <div
                      key={item.stars}
                      className="d-flex align-items-center gap-3 mb-2 flex-wrap"
                      style={{ cursor: "pointer" }}
                      onClick={() => setSelectedRating(item.stars)}
                    >
                      <div
                        className="flex-grow-1"
                        style={{ minWidth: "100px" }}
                      >
                        <div className="progress" style={{ height: "8px" }}>
                          <div
                            className="progress-bar bg-warning"
                            role="progressbar"
                            style={{ width: `${item.percentage}%` }}
                            aria-valuenow={item.percentage}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          ></div>
                        </div>
                      </div>
                      <div className="d-flex align-items-center gap-2 flex-shrink-0">
                        {renderStars(item.stars)}
                        <span className="text-primary small">
                          {item.percentage}%
                        </span>
                      </div>
                    </div>
                  ))}
                  {/* Optional: Clear Filters */}
                  {(selectedRating || searchText) && (
                    <div className="mt-2">
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => {
                          setSelectedRating(null);
                          setSearchText("");
                          fetchReviews();
                        }}
                      >
                        Clear Filters
                      </button>
                    </div>
                  )}

                  <div className="mt-4">
                    <div className="input-group">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Search reviews"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                      />
                      <button
                        className="btn btn-outline-secondary"
                        type="button"
                        onClick={handleSearch}
                      >
                        <Search size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Reviews */}
              <div className="col-12 col-md-7">
                <div className="ps-md-4">
                  {loading && reviews.length === 0 ? (
                    <p className="text-center text-muted">Loading reviews...</p>
                  ) : reviews.length === 0 ? (
                    <p className="text-center text-muted">No reviews found.</p>
                  ) : (
                    <>
                      {reviews.map((review) => (
                        <div key={review.id} className="review-card mb-4">
                          <div className="d-flex gap-3">
                            <div
                              className="avatar-circle flex-shrink-0"
                              style={{
                                backgroundColor: "#6c757d",
                                width: "40px",
                                height: "40px",
                                borderRadius: "50%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#fff",
                                fontWeight: "bold",
                              }}
                            >
                              {review?.reviewer_name?.[0]?.toUpperCase() || "U"}
                            </div>
                            <div className="flex-grow-1">
                              <div className="d-flex justify-content-between align-items-start flex-wrap mb-2">
                                <div>
                                  <h6 className="mb-1 fw-semibold">
                                    {review?.reviewer_name || "Anonymous"}
                                  </h6>
                                  <div className="d-flex flex-column">
                                    <div className="d-flex align-items-center gap-2 flex-wrap">
                                      {renderStars(review?.rating)}
                                      <span className="text-muted small">
                                        {dayjs(review?.created).fromNow()}
                                      </span>
                                    </div>
                                    <p
                                      className="mb-0 text-muted fst-italic"
                                      style={{ fontSize: "13px" }}
                                    >
                                      {review.course_title}
                                    </p>
                                  </div>
                                </div>

                                <button className="btn btn-sm btn-link text-muted p-0">
                                  <MoreVertical size={18} />
                                </button>
                              </div>

                              <p
                                className="text-muted mb-3"
                                style={{ whiteSpace: "pre-line" }}
                              >
                                {review?.content}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}

                      {pagination.next && (
                        <div className="text-center">
                          <button
                            className="btn btn-outline-primary"
                            onClick={handleShowMore}
                            disabled={loading}
                          >
                            {loading ? "Loading..." : "Show more reviews"}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default SubscriptonReviewModal;
