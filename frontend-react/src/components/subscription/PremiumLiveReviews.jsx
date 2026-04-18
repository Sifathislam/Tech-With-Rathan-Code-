import React, { useEffect, useState, useRef, useCallback } from "react";
import { Star, Quote, CheckCircle, Award, MapPin, Linkedin, ChevronLeft, ChevronRight } from "lucide-react";
import axiosInstance from "../../../axiosInstance";
import { FormControl } from "react-bootstrap";

export default function PremiumLiveReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [expandedReviews, setExpandedReviews] = useState({});
  const [visibleCards, setVisibleCards] = useState(3);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const sliderRef = useRef(null);
  const contentRefs = useRef({});

  // Calculate visible cards based on window width
  const getVisibleCards = useCallback(() => {
    if (typeof window !== 'undefined') {
      const width = window.innerWidth;
      if (width >= 992) return 3.22;
      if (width >= 768) return 2;
      return 1;
    }
    return 3;
  }, []);

  // Update visible cards on resize
  useEffect(() => {
    const handleResize = () => {
      const cards = getVisibleCards();
      setVisibleCards(cards);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [getVisibleCards]);

  useEffect(() => {
    const fetchLiveReviews = async () => {
      try {
        setLoading(true);
        const response = await axiosInstance.get("live-classes/reviews/");
        setReviews(response.data || []);
      } catch (err) {
        console.error("Error fetching live reviews:", err);
        setReviews([]);
      } finally {
        setLoading(false);
      }
    };

    fetchLiveReviews();
  }, []);

  // Initialize to middle set when reviews load
  useEffect(() => {
    if (reviews.length > 0) {
      setCurrentIndex(reviews.length);
      setIsTransitioning(false);
      setTimeout(() => setIsTransitioning(true), 50);
    }
  }, [reviews.length]);

  const renderStars = (rating) => {
    return [...Array(5)].map((_, index) => (
      <Star
        key={index}
        size={18}
        fill={index < rating ? "#FFD700" : "none"}
        stroke={index < rating ? "#FFD700" : "#4a5568"}
        strokeWidth={2}
      />
    ));
  };

  // Create infinite loop array by duplicating reviews
  const infiniteReviews = reviews.length > 0 ? [...reviews, ...reviews, ...reviews] : [];

  const nextSlide = () => {
    if (reviews.length === 0) return;
    setIsTransitioning(true);
    setCurrentIndex(prev => prev + 1);
  };

  const prevSlide = () => {
    if (reviews.length === 0) return;
    setIsTransitioning(true);
    setCurrentIndex(prev => prev - 1);
  };

  // Handle infinite loop reset
  useEffect(() => {
    if (reviews.length === 0) return;

    const handleTransitionEnd = () => {
      // When we reach the end of second set, jump to start of second set
      if (currentIndex >= reviews.length * 2) {
        setIsTransitioning(false);
        setCurrentIndex(reviews.length);
        setTimeout(() => setIsTransitioning(true), 50);
      }

      // When we reach before first set, jump to end of first set
      if (currentIndex < reviews.length) {
        setIsTransitioning(false);
        setCurrentIndex(reviews.length * 2 - 1);
        setTimeout(() => setIsTransitioning(true), 50);
      }
    };

    if (!isTransitioning) return;

    const timer = setTimeout(handleTransitionEnd, 500);
    return () => clearTimeout(timer);
  }, [currentIndex, reviews.length, isTransitioning]);

  const truncateText = (text, charLimit = 200) => {
    if (!text) return { truncated: '', needsMore: false };
    
    if (text.length <= charLimit) {
      return { truncated: text, needsMore: false };
    }

    return {
      truncated: text.slice(0, charLimit),
      needsMore: true
    };
  };

  const toggleExpanded = (reviewId) => {
    setExpandedReviews(prev => ({
      ...prev,
      [reviewId]: !prev[reviewId]
    }));
  };

  if (loading) {
    return (
      <div className="text-center py-5" style={{ background: "linear-gradient(135deg, #02101c 0%, #0d1118 100%)" }}>
        <div className="spinner-border text-light" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!reviews || reviews.length === 0) {
    return null;
  }

  // Calculate card width percentage
  const cardWidthPercent = 100 / visibleCards;
  const gapPercent = 1.5; // Gap between cards

  return (
    <div className="premium-reviews-section">
      <div className="container">
      <div className="mb-4">
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-1">
            8-Week Program <span className="gradient-text">Success Stories</span>
          </h2>
          <p className="lead" style={{ color: "var(--text-muted)" }}>
           Proof that consistent learning, the right guidance, and structured learning can change someone's future.
          </p>
        </div>
        </div>
        <div className="slider-container">
          <button 
            className="slider-button slider-button-prev"
            onClick={prevSlide}
            aria-label="Previous reviews"
          >
            <ChevronLeft size={24} />
          </button>

          <div className="slider-wrapper" ref={sliderRef}>
            <div 
              className="slider-track"
              style={{
                transform: `translateX(-${currentIndex * (cardWidthPercent + gapPercent)}%)`,
                transition: isTransitioning ? 'transform 0.5s ease-in-out' : 'none',
                display: 'flex',
                gap: '1.5%'
              }}
            >
              {infiniteReviews.map((review, index) => (
                <div 
                  key={`${review.id}-${index}`} 
                  className="slider-item"
                  style={{
                    minWidth: `${cardWidthPercent}%`,
                    maxWidth: `${cardWidthPercent}%`
                  }}
                >
                  <div className="review-card-premium">
                    <Quote className="quote-icon" size={60} />
                    
                    {review.photo_url && (
                      <img 
                        src={review.photo_url} 
                        alt={review.full_name || 'Reviewer'}
                        className="reviewer-photo"
                      />
                    )}

                    <div className="reviewer-info">
                      <div className="d-flex align-items-center">
                      <h5 className="reviewer-name">{review.full_name || 'Anonymous'}</h5>    
                      <span className="meta-badge verified-badge m-2 mt-1">
                        <CheckCircle size={14} />
                        <span>Verified</span>
                      </span>
                      </div>
                    
                      {(review.city || review.country) && (
                        <div className="reviewer-location">
                          <MapPin size={14} />
                          <span>
                            {review.city}{review.city && review.country ? ', ' : ''}{review.country}
                          </span>
                        </div>
                      )}

                      {review.linkedin_url && (
                        <a 
                          href={review.linkedin_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="linkedin-link"
                        >
                          <i className="bi bi-linkedin"></i>
                          <span>Connect on LinkedIn</span>
                        </a>
                      )}
                    </div>

                    <div className="stars-container">
                      {renderStars(5)}
                    </div>

                    <div className="review-content-wrapper">
                      {!expandedReviews[review.id] ? (
                        <>
                          <p className="review-content">
                            "{truncateText(review.feedback).truncated}
                            {truncateText(review.feedback).needsMore && '...'}
                          </p>
                          {truncateText(review.feedback).needsMore && (
                            <button 
                              className="read-more-btn"
                              onClick={() => toggleExpanded(review.id)}
                            >
                              Read more
                            </button>
                          )}
                        </>
                      ) : (
                        <div className="expanded-content-container">
                          <div 
                            className="review-content-scrollable"
                            ref={el => contentRefs.current[review.id] = el}
                          >
                            <p className="review-content">
                              "{review.feedback}"
                            </p>
                          </div>
                          <button 
                            className="read-less-btn"
                            onClick={() => toggleExpanded(review.id)}
                          >
                            Show less
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button 
            className="slider-button slider-button-next"
            onClick={nextSlide}
            aria-label="Next reviews"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </div>
    </div>
  );
}