import ClientLandingHero from "../../../public/assets/images/ClientLandingHero.jpeg";

export default function Hero() {
  return (
    <section className="hero-section d-flex align-items-center min-vh-100 overflow-hidden">
      <div className="container position-relative">
        <div className="row align-items-center">
          <div className="col-lg-6 text-center text-lg-start mb-5 mb-lg-0">
            <h1 className="display-4 fw-bold mb-4 animate-fadeup">
              Custom <span className="text-highlight">Software Solutions</span>{" "}
              Tailored to Your Business
            </h1>
            <p
              className="lead mb-4 animate-fadeup"
              style={{ animationDelay: "0.2s" }}
            >
              We build scalable{" "}
              <span className="text-highlight">Web & Mobile Apps</span>, AI
              integrations, and more — with industry-leading technologies.
            </p>
            <ul
              className="list-unstyled mb-4 animate-fadeup"
              style={{ animationDelay: "0.3s" }}
            >
              <li className="mb-2">
                <i className="bi bi-check-circle-fill text-highlight me-2"></i>{" "}
                End-to-End Software Development
              </li>
              <li className="mb-2">
                <i className="bi bi-check-circle-fill text-highlight me-2"></i>{" "}
                Cloud & DevOps Expertise
              </li>
              <li>
                <i className="bi bi-check-circle-fill text-highlight me-2"></i>{" "}
                AI & ML Integrations
              </li>
            </ul>
            <div
              className="d-flex flex-column flex-sm-row gap-3 justify-content-center justify-content-lg-start animate-fadeup"
              style={{ animationDelay: "0.4s" }}
            >
              <div className="d-flex flex-wrap justify-content-center gap-3">
                <a href="/contact">
                  <button className="custom-primary-btn btn-lg responsive-btn">
                    Get a Free Consultation
                  </button>
                </a>
                <button
                  onClick={() => {
                    document.getElementById("services")?.scrollIntoView({
                      behavior: "smooth",
                    });
                  }}
                  className="custom-outline-btn btn-lg responsive-btn"
                >
                  View Our Services
                </button>
              </div>
            </div>
          </div>

          <div
            className="col-lg-6 position-relative text-center animate-fadeup"
            style={{ animationDelay: "0.6s" }}
          >
            <div className="image-frame mx-auto">
              <img
                src={ClientLandingHero}
                alt="Development team collaboration"
                className="img-fluid rounded-4"
              />
            </div>

            <div className="tech-tag position-absolute top-0 end-0">React</div>
            <div className="tech-tag position-absolute top-50 start-0 translate-middle-y">
              Python
            </div>
            <div className="tech-tag position-absolute bottom-0 start-50 translate-middle-x">
              AWS
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
