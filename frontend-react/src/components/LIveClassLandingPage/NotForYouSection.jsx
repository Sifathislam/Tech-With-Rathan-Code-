import React from "react";

const NotForYouSection = () => {
  return (
    <section className="py-5 bg-light">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-8 text-center">
            <h2 className="fw-bold mb-4">❌ This program is <span className="text-danger">NOT</span> for you if:</h2>
          </div>
        </div>

        <div className="row justify-content-center">
          <div className="col-lg-6">
            <ul className="list-group list-group-flush shadow-sm rounded bg-dark">
              <li className="list-group-item d-flex align-items-start">
                <span className="me-2 text-danger fw-bold">✗</span>
                <span>You want shortcuts</span>
              </li>
              <li className="list-group-item d-flex align-items-start">
                <span className="me-2 text-danger fw-bold">✗</span>
                <span>You want ChatGPT to solve everything</span>
              </li>
              <li className="list-group-item d-flex align-items-start">
                <span className="me-2 text-danger fw-bold">✗</span>
                <span>You’re not willing to think before coding</span>
              </li>
              <li className="list-group-item d-flex align-items-start">
                <span className="me-2 text-danger fw-bold">✗</span>
                <span>You want recorded-only courses</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

export default NotForYouSection;
