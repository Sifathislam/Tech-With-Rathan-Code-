import { ServerCog, Target, Zap } from "lucide-react";

const cardData = [
  {
    id: 1,
    icon: ServerCog,
    iconColor: "#22d3ee",
    iconBg: "rgba(6, 182, 212, 0.1)",
    title: "Backend Engineering",
    description:
      "Master backend technologies using Python and Django to build secure and scalable APIs.",
    points: [
      "Advanced Python Concepts",
      "RESTful API Design with DRF",
      "Scalable Django Architecture",
      "Asynchronous Tasks with Celery",
    ],
  },

  {
    id: 2,
    icon: Zap,
    iconColor: "#3b82f6",
    iconBg: "rgba(59, 130, 246, 0.1)",
    title: "Django Mastery",
    description:
      "Build powerful web applications with Python's most popular framework.",
    points: [
      "Django Fundamentals",
      "REST API Development",
      "Authentication & Security",
      "Deployment Strategies",
    ],
  },
  {
    id: 3,
    icon: Target,
    iconColor: "#10b981",
    iconBg: "rgba(16, 185, 129, 0.1)",
    title: "Real Projects",
    description:
      "Build portfolio-worthy projects that showcase your skills to employers.",
    points: [
      "E-commerce Platform",
      "Social Media App",
      "Task Management System",
      "Portfolio Website",
    ],
  },
];

export default function Master() {
  return (
    <section className="py-5 master-section">
      <div className="container">
        <div className="text-center mb-5">
          <h2
            className="fw-bold text-white mb-2 master-heading"
            style={{ fontSize: "4rem" }}
          >
            What You'll Master
          </h2>
          <p
            className="text-light master-subtitle"
            style={{ fontSize: "1rem", maxWidth: "450px", margin: "0 auto" }}
          >
            Comprehensive curriculum designed for real-world success
          </p>
        </div>

        <div className="row">
          {cardData.map(
            ({
              id,
              icon: Icon,
              iconColor,
              iconBg,
              title,
              description,
              points,
            }) => (
              <div key={id} className="col-lg-4 mb-4">
                <div
                  className="p-4 rounded-3 border h-100 card-hover"
                  style={{ "--icon-color": iconColor, "--icon-bg": iconBg }}
                >
                  <div className="icon-container mb-4 rounded-3">
                    <Icon className="icon" size={32} />
                  </div>
                  <h3 className="h4 fw-bold text-white mb-3">{title}</h3>
                  <p className="text-light mb-3">{description}</p>
                  <ul className="list-unstyled small text-muted">
                    {points.map((point, i) => (
                      <li key={i}>• {point}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}
