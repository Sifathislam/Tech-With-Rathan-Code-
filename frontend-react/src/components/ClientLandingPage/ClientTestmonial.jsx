import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import axiosInstance from "../../../axiosInstance";
import spinner from "../../../public/assets/images/loading-spinner-new.gif"
export default function ClientTestimonials() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchInstructor = async () => {
      try {
        setLoading(true);
        const response = await axiosInstance.get("/client-reviews/");
        setReviews(response.data.results);
      } catch (error) {
        // console.error("Something went wrong", error);
      } finally {
        setLoading(false);
      }
    };
    fetchInstructor();
  }, []);

    if (loading) {
      return (
        <div className="loading-container ">
          <img src={spinner} alt="Loading..." className="spinner" />
        </div>
      );
    }
  return (
    <section className="py-5 bg-opacity-20">
      <div className="container">
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-3">What Our Clients Say</h2>
          <p className="fs-5 text-muted">
            Don't just take our word for it - hear from our satisfied clients
          </p>
        </div>

        <div className="row g-4">
          {reviews?.map((review, index) => (
            <div key={index} className="col-md-6 col-lg-4">
              <div className="card h-100 bg-dark bg-opacity-50 border border-secondary hover-border-primary transition-all">
                <div className="card-body p-4">
                  <div className="d-flex align-items-center mb-3">
                    <img
                      src={review?.client_thumb}
                      alt={review?.name}
                      className="rounded-circle me-3"
                      width="48"
                      height="48"
                    />
                    <div>
                      <h4 className="fw-semibold mb-0">{review?.name}</h4>
                      <small className="text-muted">{review?.company}</small>
                    </div>
                  </div>
                  <div className="d-flex mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`me-1 ${
                          i < review?.rating ? "text-warning" : "text-secondary"
                        }`}
                        size={16}
                        fill={i < review?.rating ? "currentColor" : "none"} // Fill if rated, else outline
                      />
                    ))}
                  </div>

                  <p className="text-muted mb-0">"{review?.review}"</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
