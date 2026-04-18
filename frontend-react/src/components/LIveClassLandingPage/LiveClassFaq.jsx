import { HelpCircle, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const LiveClassFaq = () => {
  const [expandedFAQ, setExpandedFAQ] = useState(0);
  const navigate = useNavigate()

  const faqs = [
    {
      question: "What is the duration of this backend development program?",
      answer:
        "The program runs for 2 months (8 weeks) with recorded sessions every Saturday and Sunday from 7 PM to 9 PM IST — totaling 32+ hours of hands-on learning.",
    },
    {
      question: "Do I need prior programming experience to join?",
      answer:
        "Basic programming knowledge is recommended. You should be familiar with the basics of web technologies like HTML, CSS and JavaScript.",
    },
    {
      question: "Will I get access to recorded sessions?",
      answer:
        // "Yes! Recordings of the live class will be sent to you after the class so you can watch at your own pace, and you’ll have lifetime access to them for self-paced revision.",
        "Yes! All sessions are recorded, and you’ll have lifetime access to them for self-paced revision.",
    },
    {
      question: "Is there a certificate upon completion?",
      answer:
        "Yes, you’ll receive a certificate after successfully completing all assignments and the final project.",
    },
    {
      question: "What technologies will be covered?",
      answer:
        "The program covers Python, Django, and Django REST Framework (DRF) for backend development. Along the way, you’ll also strengthen your logic building, problem-solving, and real-world project development skills.",
    },
    {
      question: "Will this program help me get a job?",
      answer:
        "Yes. The program focuses on practical backend development with career guidance, resume help, and interview prep support.",
    },
        {
      question: "What is the refund policy for this program?",
      answer:
        "You can request a full refund up to 72 hours (3 days) before the batch starts. Once the program begins, or if you do not attend after enrolling, no refunds will be provided. If the batch is canceled or rescheduled by me, a full refund will be issued.",
    },
  ];

  const toggleFAQ = (index) => {
    setExpandedFAQ(expandedFAQ === index ? null : index);
  };

  return (
    <section className="py-5" style={{ background: "var(--bg-darker)" }}>
      <div className="container py-5">
        <div className="text-center mb-5">
          <div className="d-flex align-items-center justify-content-center mb-3">
            <div
              style={{
                width: "56px",
                height: "56px",
                background:
                  "linear-gradient(135deg, var(--accent-teal) 0%, var(--accent-blue) 100%)",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <HelpCircle size={32} color="white" />
            </div>
          </div>
          <h2 className="display-5 fw-bold mb-3">
            Frequently Asked <span className="gradient-text">Questions</span>
          </h2>
          <p className="lead" style={{ color: "var(--text-muted)" }}>
            Everything you need to know about the program
          </p>
        </div>

        <div className="row justify-content-center">
          <div className="col-lg-9">
            {faqs.map((faq, index) => {
              const isExpanded = expandedFAQ === index;

              return (
                <div
                  key={index}
                  className="mb-3"
                  style={{
                    animation: `fadeInUp 0.5s ease-out ${index * 0.05}s both`,
                  }}
                >
                  <div
                    className="card-custom"
                    style={{
                      cursor: "pointer",
                      border: isExpanded
                        ? "2px solid var(--accent-teal)"
                        : "1px solid rgba(255, 255, 255, 0.1)",
                      background: isExpanded
                        ? "linear-gradient(135deg, rgba(0, 217, 255, 0.05) 0%, rgba(9, 105, 218, 0.05) 100%)"
                        : "var(--card-bg)",
                      transition: "all 0.3s ease",
                    }}
                    onClick={() => toggleFAQ(index)}
                  >
                    <div className="d-flex align-items-start justify-content-between">
                      <div className="d-flex align-items-start flex-grow-1">
                        <div
                          style={{
                            width: "32px",
                            height: "32px",
                            background: isExpanded
                              ? "linear-gradient(135deg, var(--accent-teal) 0%, var(--accent-blue) 100%)"
                              : "rgba(255, 255, 255, 0.05)",
                            borderRadius: "8px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            marginRight: "1rem",
                            flexShrink: 0,
                            transition: "all 0.3s ease",
                          }}
                        >
                          {isExpanded ? (
                            <Minus size={18} color="white" />
                          ) : (
                            <Plus size={18} color="white" />
                          )}
                        </div>

                        <div className="flex-grow-1">
                          <h5
                            className="mb-0 text-white"
                            style={{
                              color: isExpanded
                                ? "var(--accent-teal)"
                                : "var(--text-light)",
                              transition: "color 0.3s ease",
                            }}
                          >
                            {faq.question}
                          </h5>

                          {isExpanded && (
                            <div
                              className="mt-3 pt-3"
                              style={{
                                borderTop: "1px solid rgba(255, 255, 255, 0.1)",
                                animation: "fadeIn 0.3s ease-in-out",
                              }}
                            >
                              <p
                                className="mb-0"
                                style={{
                                  color: "var(--text-muted)",
                                  lineHeight: "1.8",
                                }}
                              >
                                {faq.answer}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </section>
  );
};

export default LiveClassFaq;
