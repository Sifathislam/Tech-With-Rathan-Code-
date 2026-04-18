import { ChevronDown, ChevronUp,FileText } from "lucide-react";
import { useEffect, useState } from "react";
import axiosInstance from "../../../axiosInstance";
import spinner from "/assets/images/loading-spinner-new.gif";

const CurriculumSection = () => {
  const [expandedWeek, setExpandedWeek] = useState(1);
  const [curriculums, setCurriculums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCurriculum = async () => {
      setLoading(true);
      try {
        const response = await axiosInstance.get(`live-classes/curriculum/1`);
        setCurriculums(response.data);
      } catch (err) {
        console.error(err);
        setError("Failed to load curriculum.");
      } finally {
        setLoading(false);
      }
    };

    fetchCurriculum();
  }, []);


  const toggleWeek = (week) =>
    setExpandedWeek(expandedWeek === week ? null : week);

    if (loading) {
      return (
        <div className="loading-container ">
          <img src={spinner} alt="Loading..." className="spinner" />
        </div>
      );
    }

  return (
    <section className="py-2 text-white">
      <div className="container py-5">
        
        {/* Header */}
        <div className="text-center mb-5">
          <h2 className="display-6 fw-bold mb-2">
            Complete <span className="text-gradient">8-Week Curriculum</span>
          </h2>
          <p className="lead text-muted fs-5">
            From Python basics to advanced Django REST Framework Development
          </p>
        </div>

        {/* Curriculum Cards */}
        <div className="row justify-content-center">
          <div className="col-lg-10 position-relative">
            {/* Vertical Line */}
            <div
              className="position-absolute start-0 top-0 bottom-0"
              style={{
                left: "24px",
                width: "3px",
                background: "linear-gradient(180deg, #00D9FF 0%, #0969DA 100%)",
                opacity: 0.25,
              }}
            />

            {curriculums.map((item, index) => {
              const isExpanded = expandedWeek === item.week_number;

              return (
                <div key={item.id} className=" position-relative mb-2">
                  <div
                    className={`card drf-curriculum-card p-4 shadow-lg transition-all ${
                      isExpanded ? "border-2 border-info" : "border-secondary "
                    }`}
                    style={{ cursor: "pointer", borderRadius: "12px" }}
                    onClick={() => toggleWeek(item.week_number)}
                  >
                    <div className="d-flex align-items-start gap-3">
                      {/* Title & Topics */}
                      <div className="flex-grow-1">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <div>
                            <div className="d-flex align-items-center gap-2 mb-1">
                              <span className="badge bg-info text-dark fs-7">
                                Week {item.week_number}
                              </span>
                              {index === 0 && (
                                <span className="badge bg-success bg-opacity-25 text-success fs-7">
                                  Start Here
                                </span>
                              )}
                            </div>
                            <h5 className="mb-0 fw-semibold">{item.title}</h5>
                          </div>
                          <div>
                            {isExpanded ? (
                              <ChevronUp size={24} color="#00D9FF" />
                            ) : (
                              <ChevronDown size={24} color="#6c757d" />
                            )}
                          </div>
                        </div>

                        {/* Topics */}
                        {isExpanded && (
                          <div className="mt-3 pt-3 border-top border-secondary">
                            <p className="mb-3 text-muted small fw-medium">
                              What you'll learn:
                            </p>
                            <div
                              className="text-white-75 "
                              dangerouslySetInnerHTML={{
                                __html: item.curriculum_info,
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Bonuses */}
            <div
              className="card drf-curriculum-card text-center mt-5 p-4 border-info bg-gradient shadow-lg"
              style={{ borderRadius: "12px" }}
            >
              <h5 className="mb-3 fw-bold">Plus Additional Bonuses</h5>
              <div className="row text-start">
                {[
                  "Weekly coding assignments",
                  "Real-world project scenarios",
                  "Code review sessions",
                  "Industry best practices",
                ].map((bonus, i) => (
                  <div
                    key={i}
                    className="col-md-6 mb-2 d-flex align-items-start"
                  >
                    <div
                      className="me-2 mt-1 rounded-circle flex-shrink-0"
                      style={{ width: 7, height: 7, background: "#00D9FF" }}
                    />
                    <span className="text-white-75">{bonus}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    <div
        className="d-flex justify-content-center"
        style={{ width: "100%" }}
      >
        <a
          href="/Curriculum_ 8-Week_Backend_Developer_Program.pdf"
          download
          className="btn btn-primary"
          style={{
            background: "linear-gradient(100deg, #0f293ffa 0%, #096ada 100%)", 
            border: "none",
            color: "#fff",
            fontWeight: "600",
            padding: "10px 20px",
            borderRadius: "8px",
            textDecoration: "none",
          }}
        >
          <FileText size={20} strokeWidth={2.5} color="white" />{" "}
          Download Curriculum
        </a>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .text-gradient {
          background: linear-gradient(90deg, #00D9FF, #0969DA);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .bg-gradient {
          background: linear-gradient(135deg, rgba(0, 217, 255, 0.1), rgba(9, 105, 218, 0.1));
        }
      `}</style>
    </section>
  );
};

export default CurriculumSection;
