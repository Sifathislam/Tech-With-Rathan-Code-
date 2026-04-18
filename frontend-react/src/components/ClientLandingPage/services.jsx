import { Brain, Cloud, Code, Globe, Palette, Smartphone } from "lucide-react";

const services = [
  {
    icon: <Code className="w-12 h-12" />,
    title: "Custom Software Development",
    description:
      "Tailored enterprise solutions built with modern technologies to solve your unique business challenges.",
  },
  {
    icon: <Globe className="w-12 h-12" />,
    title: "Web Application Development",
    description:
      "Scalable, responsive web applications using Python, React, Next.js, and other cutting-edge frameworks.",
  },
  {
    icon: <Smartphone className="w-12 h-12" />,
    title: "Mobile App Development",
    description:
      "Native and cross-platform mobile apps for iOS and Android using React Native and Flutter.",
  },
  {
    icon: <Brain className="w-12 h-12" />,
    title: "AI & Machine Learning Solutions",
    description:
      "Intelligent automation, predictive analytics, and AI-powered features to transform your business.",
  },
  {
    icon: <Palette className="w-12 h-12" />,
    title: "UI/UX Design",
    description:
      "User-centered design that creates intuitive experiences and drives engagement.",
  },
  {
    icon: <Cloud className="w-12 h-12" />,
    title: "Cloud Infrastructure & DevOps",
    description:
      "Scalable cloud architecture and automated deployment pipelines on AWS, Linode, and Azure.",
  },
];

export default function Services() {
  return (
    <section className="py-5">
      <div className="container">
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-3">Our Services</h2>
          <p className="fs-5 text-muted">
            We offer comprehensive software development services to transform
            your ideas into reality
          </p>
        </div>

        <div className="row g-4">
          {services.map((service, index) => (
            <div key={index} className="col-md-6 col-lg-4">
              <div className="service-card card h-100 border border-light shadow-sm">
                <div className="card-body p-4 d-flex flex-column align-items-center text-center">
                  <div className="service-icon mb-4 d-flex justify-content-center align-items-center">
                    {service.icon}
                  </div>
                  <h3 className="h5 fw-semibold mb-3">{service.title}</h3>
                  <p className="text-muted">{service.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
