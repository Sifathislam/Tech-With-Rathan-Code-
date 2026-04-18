const caseStudies = [
  {
    title: "E-Commerce Platform",
    image:
      "https://images.pexels.com/photos/230544/pexels-photo-230544.jpeg?w=400&h=250&fit=crop",
    result: "Increased sales by 40%",
    description: "Modern React-based platform with advanced analytics",
  },
  {
    title: "Mobile Banking App",
    image:
      "https://images.pexels.com/photos/1181467/pexels-photo-1181467.jpeg?w=400&h=250&fit=crop",
    result: "1M+ downloads in 6 months",
    description: "Secure Flutter app with biometric authentication",
  },
  {
    title: "AI-Powered CRM",
    image:
      "https://images.pexels.com/photos/3184325/pexels-photo-3184325.jpeg?w=400&h=250&fit=crop",
    result: "Reduced processing time by 75%",
    description: "Machine learning automation for sales workflows",
  },
];

export default function CaseStudies() {
  return (
    <section className="py-5">
      <div className="container">
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-3">Success Stories</h2>
          <p className="fs-5 text-muted">
            Real projects, real results - see how we've helped businesses grow
          </p>
        </div>

        <div className="row g-4">
          {caseStudies.map((study, index) => (
            <div key={index} className="col-md-6 col-lg-4">
              <div className="card h-100 bg-dark bg-opacity-50 border border-secondary hover-border-primary overflow-hidden transition-all">
                <div className="position-relative overflow-hidden">
                  <img
                    src={study.image}
                    alt={study.title}
                    className="card-img-top object-fit-cover"
                    height="200"
                  />
                </div>
                <div className="card-body">
                  <h3 className="h5 fw-semibold mb-2">{study.title}</h3>
                  <p className="text-primary fw-semibold mb-2">
                    {study.result}
                  </p>
                  <p className="text-muted small mb-3">{study.description}</p>
                  <a
                    href="#"
                    className="text-primary text-decoration-none fw-medium"
                  >
                    View Case Study →
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
