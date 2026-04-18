import ClientTestimonials from "../components/ClientLandingPage/ClientTestmonial";
import Hero from "../components/ClientLandingPage/Hero";
import IndustrySolution from "../components/ClientLandingPage/IndustrySolution";
import Process from "../components/ClientLandingPage/Process";
import Services from "../components/ClientLandingPage/services";
import TrustedBussiness from "../components/ClientLandingPage/TrustedBussiness";
import WhyChooseUs from "../components/ClientLandingPage/WhyChooseUs";
import SEO from "../components/SEO";

const techStack = [
  "React",
  "Next.js",
  "Node.js",
  "Python",
  "Django",
  "Flutter",
  "React Native",
  "AWS",
  "GCP",
  "Docker",
  "Kubernetes",
  "MongoDB",
  "PostgreSQL",
  "Redis",
  "OpenAI",
  "TensorFlow",
  "Stripe",
  "Firebase",
];

const stats = [
  { number: "50+", label: "Successful Projects Delivered" },
  { number: "30+", label: "Global Clients" },
  { number: "4.9/5", label: "Average Rating" },
  { number: "1M+", label: "End Users Served" },
];

function ClientLanding() {
  return (
    <>
    <SEO
        title="Services"
        description="We specialize in Python backend development, Django REST APIs, and Machine Learning solutions. Explore our completed projects, client reviews, and see how we can deliver scalable and secure systems for your business."
        keywords="backend development, python developer, django rest framework, api development, machine learning solutions, software development services, hire django developer, python backend projects"
        url="https://www.techwithrathan.com/services"
      />
    <div className="text-white overflow-hidden">
      <Hero />

      <section id="services">
        <Services />
      </section>
      <Process />

      <IndustrySolution />

      <TrustedBussiness />

      <WhyChooseUs />

      <ClientTestimonials />

      {/* <CaseStudies /> */}

      {/* Tech Stack Section */}
      <section className="py-5 bg-opacity-20">
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="display-5 fw-bold mb-3">
              We Build Using the Newest Technologies
            </h2>
            <p className="fs-5 text-muted">
              Modern tech stack to ensure your project is built for the future
            </p>
          </div>

          <div className="row g-4 justify-content-center">
            {techStack.map((tech, index) => (
              <div key={index} className="col-6 col-sm-4 col-md-3 col-lg-2">
                <div
                  className="p-3 rounded-3 text-center border transition-shadow"
                  style={{
                    borderColor: "rgba(23, 162, 184, 0.4)",
                    boxShadow: "0 4px 8px rgba(23, 162, 184, 0.1)",
                    cursor: "default",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = `0 6px 15px rgba(23, 162, 184, 0.4)`;
                    e.currentTarget.style.borderColor = "#17a2b8";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow =
                      "0 4px 8px rgba(23, 162, 184, 0.1)";
                    e.currentTarget.style.borderColor =
                      "rgba(23, 162, 184, 0.4)";
                  }}
                >
                  <div
                    className="fw-semibold small"
                    style={{ color: "#17a2b8", userSelect: "none" }}
                  >
                    {tech}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-5">
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="display-5 fw-bold mb-3">Our Achievements</h2>
            <p className="fs-5 text-muted">
              Numbers that speak to our commitment to excellence
            </p>
          </div>

          <div className="row g-4 g-md-5 justify-content-center">
            {stats.map((stat, index) => (
              <div key={index} className="col-6 col-md-4 col-lg-3">
                <div
                  className="p-4 rounded-4 text-center border"
                  style={{
                    borderColor: "rgba(23, 162, 184, 0.3)",
                    backgroundColor: "rgba(23, 162, 184, 0.05)",
                    transition: "transform 0.3s ease, box-shadow 0.3s ease",
                    cursor: "default",
                  }}
                >
                  <div
                    className="display-4 fw-bold mb-2"
                    style={{ color: "#17a2b8" }}
                  >
                    {stat.number}
                  </div>
                  <p className="mb-0 fw-medium text-secondary">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-5 bg-opacity-20">
        <div className="container">
          <div className="text-center">
            <h2 className="display-5 fw-bold mb-4">
              Ready to Transform Your Business?
            </h2>
            <p className="fs-5 text-muted mb-4">
              Let's discuss your project and see how we can help you achieve
              your goals. Get a free consultation today.
            </p>
            <div className="d-flex flex-column flex-sm-row gap-3 justify-content-center">
              <a href="/contact">
                <button className="btn-start-project btn btn-lg px-4 py-3 fw-semibold shadow-sm">
                  Start Your Project
                </button>
              </a>

              <a href="/contact">
                <button className="btn-schedule-call btn btn-lg px-4 py-3 fw-semibold shadow-sm">
                  Schedule a Call
                </button>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
    </>
  );
}

export default ClientLanding;
