import {
  Brain,
  Cloud,
  Globe,
  HeartHandshake,
  TrendingUp,
  Users,
} from "lucide-react";
const industries = [
  {
    icon: <HeartHandshake className="w-12 h-12" />,
    title: "Healthcare",
    description:
      "HIPAA-compliant solutions for medical practices and health tech startups",
  },
  {
    icon: <Globe className="w-12 h-12" />,
    title: "E-commerce",
    description:
      "Scalable online stores and marketplace platforms with payment integration",
  },
  {
    icon: <Brain className="w-12 h-12" />,
    title: "EdTech",
    description:
      "Learning management systems and educational mobile applications",
  },
  {
    icon: <TrendingUp className="w-12 h-12" />,
    title: "FinTech",
    description:
      "Secure financial applications with advanced analytics and compliance",
  },
  {
    icon: <Cloud className="w-12 h-12" />,
    title: "SaaS",
    description: "Multi-tenant cloud applications with subscription management",
  },
  {
    icon: <Users className="w-12 h-12" />,
    title: "Logistics",
    description: "Supply chain management and fleet tracking solutions",
  },
];

export default function IndustrySolution() {
  return (
    <section className="py-5">
      <div className="container">
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-3">
            Tailored Solutions Across Industries
          </h2>
          <p className="fs-5 text-muted">
            We understand the unique challenges of different sectors
          </p>
        </div>

        <div className="row g-4">
          {industries.map((industry, index) => (
            <div key={index} className="col-md-6 col-lg-4">
              <div className="industry-card h-100 text-center p-4">
                <div className="industry-icon mb-4">{industry.icon}</div>
                <h3 className="h5 fw-semibold mb-3">{industry.title}</h3>
                <p className="text-muted small">{industry.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
