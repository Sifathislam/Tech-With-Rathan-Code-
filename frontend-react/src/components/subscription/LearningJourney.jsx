import { Code, Lightbulb, Rocket } from "lucide-react";

const cardData = [
  {
    id: 1,
    icon: Lightbulb,
    iconColor: "#22d3ee",
    iconBg: "rgba(6, 182, 212, 0.1)",
    bgGradient:
      "linear-gradient(135deg, rgba(22, 78, 99, 0.2) 0%, rgba(30, 58, 138, 0.2) 100%)",
    borderColor: "rgba(6, 182, 212, 0.3)",
    title: "Learn",
    description:
      "Start with fundamentals and build your knowledge with interactive lessons and real examples.",
  },
  {
    id: 2,
    icon: Code,
    iconColor: "#10b981",
    iconBg: "rgba(16, 185, 129, 0.1)",
    bgGradient:
      "linear-gradient(135deg, rgba(6, 95, 70, 0.2) 0%, rgba(13, 148, 136, 0.2) 100%)",
    borderColor: "rgba(16, 185, 129, 0.3)",
    title: "Practice",
    description:
      "Apply your skills by building real projects that you can add to your portfolio.",
  },
  {
    id: 3,
    icon: Rocket,
    iconColor: "#a855f7",
    iconBg: "rgba(168, 85, 247, 0.1)",
    bgGradient:
      "linear-gradient(135deg, rgba(88, 28, 135, 0.2) 0%, rgba(219, 39, 119, 0.2) 100%)",
    borderColor: "rgba(168, 85, 247, 0.3)",
    title: "Deploy",
    description:
      "Launch your projects to the web and share them with the world. Build your online presence.",
  },
];

const stats = [
  { id: 1, value: "75K+", label: "Students Learning", color: "#22d3ee" },
  { id: 2, value: "10+", label: "Complete Courses", color: "#10b981" },
  { id: 3, value: "100+", label: "Hours of Content", color: "#a855f7" },
  { id: 4, value: "24/7", label: "Community Support", color: "#ec4899" },
];

export default function LearningJourney() {
  return (
    <section className="py-5">
      <div className="container">
        {/* Header */}
        <div className="text-center mb-5">
          <h2 className="display-3 fw-bold text-white mb-4" style={{ fontSize: "4rem" }}>
            Your <span style={{ color: "#a855f7" }}>Learning</span> Journey
          </h2>
          <p className="lead text-light" style={{ fontSize: "1rem", maxWidth: "450px", margin: "0 auto" }}>
            From beginner to expert, follow our structured path designed to take
            you step-by-step through modern web development.
          </p>
        </div>

        {/* Cards */}
        <div className="row mb-5">
          {cardData.map((card) => {
            const Icon = card.icon;
            return (
              <div className="col-md-4 mb-4" key={card.id}>
                <div
                  className="p-4 rounded-3 border text-center h-100"
                  style={{
                    background: card.bgGradient,
                    borderColor: card.borderColor,
                  }}
                >
                  <div
                    className="d-flex align-items-center justify-content-center mx-auto mb-4 rounded-circle"
                    style={{
                      width: "64px",
                      height: "64px",
                      backgroundColor: card.iconBg,
                    }}
                  >
                    <Icon style={{ color: card.iconColor }} size={32} />
                  </div>
                  <h3 className="h4 fw-bold text-white mb-3">{card.title}</h3>
                  <p className="text-light">{card.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Statistics */}
        <div className="text-center">
          <div className="row">
            {stats.map((stat) => (
              <div className="col-6 col-md-3 mb-3" key={stat.id}>
                <div className="h2 fw-bold mb-2" style={{ color: stat.color }}>
                  {stat.value}
                </div>
                <div className="text-light">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
