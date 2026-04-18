import React from 'react';
import { Link } from "react-router-dom";
const FAQComponent = () => {
  return (
    <>
      <style>{`
        .custom-bg {
          background-color: #0d1118;
        }
        .custom-accent {
          color: #17a2b8;
        }
        .custom-badge {
          width: 24px;
          height: 24px;
          background-color: #17a2b8;
          font-size: 14px;
        }
        .custom-link {
          color: #17a2b8;
          text-decoration: none;
        }
        .custom-link:hover {
          color: #17a2b8;
          text-decoration: underline;
        }
      `}</style>
      
      <div className="custom-bg  py-5 mt-5">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-12">
              <h2 className="text-white text-center fw-bold mb-5 display-7">
                Frequently <span className="custom-accent">Asked Questions</span>
              </h2>
              
              <div className="row g-4">
                {/* Left Column */}
                <div className="col-12 col-md-6">
                  {/* Question 1 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0 lh-sm">
                        Do I need any prior experience of Django REST Framework, React and Machine Learning to take this course?
                      </h5>
                    </div>
                    <p className="text-muted  mb-2 ms-4 ms-md-5 lh-sm">
                      No, this course is also for absolute beginners, you don't need to have any prior knowledge of Django REST Framework or React or Machine Learning.
                    </p>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      However, as a prerequisite, basic knowledge of Python and a little bit of HTML/CSS are required to get started with this course.
                    </p>
                  </div>
                  
                  {/* Question 2 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0  fs-md-5 lh-sm">
                        How much does the course cost?
                      </h5>
                    </div>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      The original cost of this course is $50. Occasionally, we announce limited period discounts of up to 40%.
                    </p>
                  </div>
                  
                  {/* Question 3 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0  fs-md-5 lh-sm">
                        Is there a certificate of completion?
                      </h5>
                    </div>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      No, we do not provide any course completion certificates. Instead, you can earn a special "Pre-experience" letter upon successful project completion.
                    </p>
                  </div>
                  

                </div>
                
                {/* Right Column */}
                <div className="col-12 col-md-6">
                  {/* Question 6 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0  fs-md-5 lh-sm">
                        What kind of support will I receive during the course?
                      </h5>
                    </div>
                    <p className="text-muted  mb-2 ms-4 ms-md-5 lh-sm">
                      You will receive support from the instructor and course assistants throughout the course. You can also get help from the course's <a href="#" className="custom-link">Q&A platform</a>.
                    </p>
                  </div>
                  
                  {/* Question 7 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0  fs-md-5 lh-sm">
                        Is there a money-back guarantee for this online Django course?
                      </h5>
                    </div>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      Yes, we offer a 30-day money-back guarantee for this online Django course. If you are not satisfied with the course for any reason, you can request a refund within 30 days of your purchase.
                    </p>
                  </div>
                {/* Question 4 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0  fs-md-5 lh-sm">
                        How do I request a refund?
                      </h5>
                    </div>
                    <p className="text-muted mb-0 ms-4 ms-md-5 lh-sm">
                    To request a refund, simply contact our customer support team within 30 days of your purchase. 
                    We will ask you for some information about why you are requesting a refund, but we will never ask any questions that make you uncomfortable. 
                    <Link to="/cancellation-refund-policy" className="custom-link">
                        Read more about our refund policy.
                    </Link>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default FAQComponent;