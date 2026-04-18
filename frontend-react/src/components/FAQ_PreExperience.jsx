import React from 'react';

const FAQPreExperienceComponent = () => {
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
        
        /* Extra responsive adjustments */
        @media (max-width: 575.98px) {
          .custom-badge {
            width: 20px;
            height: 20px;
            font-size: 12px;
          }
        }
      `}</style>
      
      <div className="custom-bg min-vh-100 py-3 py-md-5 pt-0">
        <div className="container px-3 px-md-4">
          <div className="row justify-content-center">
            <div className="col-lg-12 p-xl-0 p-md-0 px-sm-3 px-3">
              <h2 className="text-white text-center fw-bold mb-4 mb-md-5 display-7 display-md-5">
                FAQ <span className="custom-accent">Pre-Experience Letter</span>
              </h2>
              
              <div className="row g-3 g-md-4">
                {/* Left Column */}
                <div className="col-12 col-md-6">
                  {/* Question 1 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0 lh-sm">
                        What is a pre-experience letter?
                      </h5>
                    </div>
                    <p className="text-muted mb-0 ms-4 ms-md-5 lh-sm">
                      A pre-experience letter is a certificate confirming that you have successfully completed a verified real-world project. It validates your practical experience in Django and machine learning.
                    </p>
                  </div>
                  
                  {/* Question 2 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0 lh-sm">
                        How do I qualify for the pre-experience letter?
                      </h5>
                    </div>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      You must complete the project assigned in the course and submit it for review. Our expert team will verify your work to ensure it meets the required standards.
                    </p>
                  </div>
                  
                  {/* Question 3 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0 lh-sm">
                        Is the pre-experience letter equivalent to job experience?
                      </h5>
                    </div>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      While it's not a formal work experience letter, it demonstrates your ability to build real-world projects. Employers value it as proof of your skills and practical experience.
                    </p>
                  </div>
                  
                  {/* Question 4 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0 lh-sm">
                        How does the verification process work?
                      </h5>
                    </div>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      After you submit your project, our team reviews your code, implementation, and overall functionality. Once verified, we issue the pre-experience letter.
                    </p>
                  </div>
                </div>
                
                {/* Right Column */}
                <div className="col-12 col-md-6">
                  {/* Question 5 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0 lh-sm">
                        Will employers recognize this pre-experience letter?
                      </h5>
                    </div>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      Yes, the letter highlights your practical skills and project-based experience, which employers highly value. It can significantly strengthen your portfolio.
                    </p>
                  </div>
                  
                  {/* Question 6 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0 lh-sm">
                        Can I use the pre-experience letter on my resume or LinkedIn?
                      </h5>
                    </div>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      Absolutely! You can showcase it as proof of your project-based experience under your skills or portfolio section.
                    </p>
                  </div>
                  
                  {/* Question 7 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0 lh-sm">
                        Is there an additional cost for the pre-experience letter?
                      </h5>
                    </div>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      No, it's included as part of the course, provided you successfully complete and submit the project.
                    </p>
                  </div>
                  
                  {/* Question 8 */}
                  <div className="mb-3 mb-md-4">
                    <div className="d-flex align-items-start mb-2">
                      <div className="custom-badge rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0">
                        <span className="text-white fw-bold">?</span>
                      </div>
                      <h5 className="text-white fw-bold mb-0 lh-sm">
                        What happens if my project is not approved?
                      </h5>
                    </div>
                    <p className="text-muted  mb-0 ms-4 ms-md-5 lh-sm">
                      Don't worry! We provide feedback and allow you to resubmit your project after making the necessary corrections.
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

export default FAQPreExperienceComponent;