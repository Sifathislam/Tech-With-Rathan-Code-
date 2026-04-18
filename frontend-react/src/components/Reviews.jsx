import React,{useEffect} from "react";
import { Link } from "react-router-dom";

const Reviews = () => {
      //*============  Scroll to the top of the page when the component is mounted ==================
      useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    
  return (
    <div className="container-fluid p-0 m-0">
    {/* Fullwidth Section 0 */}
    <div className="row m-0 p-0">
      <div className="col-12 p-0 m-0">
        <img
          src="assets/images/reviews/reviews-new2-scaled.webp"
          alt="reviews new2 scaled rathank.com"
          title="reviews-new2"
          className="img-fluid"
        />
      </div>
    </div>

    {/* Fullwidth Section 1 */}
    <div className="row m-0 p-0">
      <div className="col-12 p-0 m-0">
        <img
          loading="lazy"
          src="assets/images/reviews/reviews3-scaled.webp"
          alt="reviews3 scaled rathank.com"
          title="reviews3"
          className="img-fluid"
        />
      </div>
    </div>

    {/* Fullwidth Section 2 */}
    <div className="row m-0 p-0">
      <div className="col-12 p-0 m-0">
        <img
          loading="lazy"
          src="assets/images/reviews/reviews4-scaled.webp"
          alt="reviews4 scaled rathank.com"
          title="reviews4"
          className="img-fluid"
        />
      </div>
      <div className="col-12 p-0 m-0">
        <img
          loading="lazy"
          src="assets/images/reviews/reviews5-scaled.webp"
          alt="reviews5 scaled rathank.com"
          title="reviews5"
          className="img-fluid"
        />
      </div>
      <div className="col-12 p-0 m-0">
        <img
          loading="lazy"
          src="assets/images/reviews/reviews1-scaled.webp"
          alt="reviews1 scaled rathank.com"
          title="reviews1"
          className="img-fluid"
        />
      </div>
    </div>

    {/* Call to Action Section */}
    <div className="row mx-7 my-8">
      <div className="col-12 text-center bg-dark text-white p-5">
        <h2>Be the next to join our community</h2>
        <p>
          My courses are designed with a project-based approach. This means
          that instead of just learning theory, you’ll be applying what
          you’ve learned by building real-world applications.
        </p>
        <Link to={'/courses'} className="btn btn-info">
          Show Courses
        </Link>
      </div>
    </div>
  </div>
  );
};

export default Reviews;
