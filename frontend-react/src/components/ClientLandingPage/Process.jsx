import { CheckCircle, Code, Palette, Target, Zap } from "lucide-react";

const processSteps = [
  {
    icon: <Target className="w-8 h-8" />,
    title: "Discovery & Consultation",
    description: "We analyze your requirements and define project scope",
  },
  {
    icon: <Palette className="w-8 h-8" />,
    title: "Design & Planning",
    description: "Design & Planning — We show how your app looks and works",
  },
  {
    icon: <Code className="w-8 h-8" />,
    title: "Agile Development",
    description: "Build your solution with regular updates and feedback",
  },
  {
    icon: <CheckCircle className="w-8 h-8" />,
    title: "QA & Testing",
    description: "Rigorous testing to ensure quality and performance",
  },
  {
    icon: <Zap className="w-8 h-8" />,
    title: "Launch & Support",
    description: "Deploy your solution and provide ongoing maintenance",
  },
];

export default function Process() {
  return (
    <section className="py-5">
      <div className="container">
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-3">Our Process</h2>
          <p className="fs-5 text-muted">
            A proven methodology that delivers exceptional results
          </p>
        </div>

        {/* Desktop Horizontal Timeline */}
        <div className="d-none d-lg-block position-relative">
          <div className="timeline-line"></div>
          <div className="row g-0">
            {processSteps.map((step, index) => (
              <div key={index} className="col text-center position-relative">
                {/* Dot aligned under icon */}
                <div className="timeline-dot"></div>
                <div className="timeline-step">
                  <div className="timeline-icon">{step.icon}</div>
                  <div className="timeline-content mt-3">
                    <h3 className="h6 fw-semibold mb-2">{step.title}</h3>
                    <p className="text-muted small mb-0">{step.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile Vertical Timeline */}
        <div className="d-lg-none position-relative mobile-timeline mt-4">
          {processSteps.map((step, index) => (
            <div key={index} className="d-flex align-items-start mb-5 position-relative">
              <div className="timeline-icon-sm me-3">{step.icon}</div>
              <div>
                <h3 className="h6 fw-semibold mb-1">{step.title}</h3>
                <p className="text-muted small mb-0">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
