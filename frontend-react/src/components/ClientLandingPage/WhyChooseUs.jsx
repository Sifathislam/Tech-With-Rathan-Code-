import { HeartHandshake, Shield, Users, Zap } from "lucide-react";

const primaryColor = "#17a2b8";

const features = [
  {
    icon: <Users className="w-10 h-10 text-primary" />,
    title: "Expert Engineering Team",
    description:
      "Senior developers with 5+ years experience in modern tech stacks",
  },
  {
    icon: <Shield className="w-10 h-10 text-primary" />,
    title: "Transparent & Agile Process",
    description:
      "Regular updates, code reviews, and collaborative development approach",
  },
  {
    icon: <Zap className="w-10 h-10 text-primary" />,
    title: "Scalable & Secure Solutions",
    description:
      "Enterprise-grade security and architecture that grows with your business",
  },
  {
    icon: <HeartHandshake className="w-10 h-10 text-primary" />,
    title: "Dedicated Post-Launch Support",
    description:
      "Ongoing maintenance, updates, and technical support for your peace of mind",
  },
];

export default function WhyChooseUs() {
  return (
    <section className="py-5">
      <div className="container">
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-3">Why Choose Us</h2>
          <p className="fs-5 text-muted">
            We combine technical expertise with business understanding to
            deliver exceptional results
          </p>
        </div>

        <div className="row g-4">
          {features.map((feature, index) => (
            <div key={index} className="col-md-6 col-lg-3">
              <div
                className="p-4 rounded-4 shadow-sm h-100 d-flex flex-column align-items-center text-center transition-transform"
                style={{
                  border: `1.5px solid ${primaryColor}22`, // subtle border with opacity
                  cursor: "default",
                }}
              >
                <div
                  className="mb-3 rounded-circle d-flex justify-content-center align-items-center"
                  style={{
                    backgroundColor: `${primaryColor}20`, // transparent primary
                    width: 70,
                    height: 70,
                  }}
                >
                  {feature.icon}
                </div>

                <h3
                  className="h5 fw-semibold mb-2"
                  style={{ color: primaryColor }}
                >
                  {feature.title}
                </h3>
                <p className="text-muted small flex-grow-1">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>


    </section>
  );
}
