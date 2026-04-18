import { Calendar, Clock, History, Video } from "lucide-react";
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import useLiveClasses from "../../hooks/useLiveClasses";
import CountdownDays from "../CountdownDays";
import JoinList from "../JoinList";
const LiveClassTab = () => {
  const navigate = useNavigate();
  const [enrolledClasses, setEnrolledClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  console.log(enrolledClasses)


  useEffect(() => {
    fetchEnrolledClasses();
  }, []);

  const fetchEnrolledClasses = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get(
        "live-classes/enrolled-classes/"
      );

      if (response.data.success) {
        setEnrolledClasses(response.data.data);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to fetch enrolled classes"
      );
      console.error("Error fetching enrolled classes:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="text-center p-5">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <Helmet>
        <title>Live Classes - Tech With Rathan</title>
      </Helmet>
      {/* Header */}
      <div className="card-header bg-transparent border-bottom mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          {/* Left: Title */}
          <div className="d-flex align-items-center gap-2">
            <div
              className="d-flex align-items-center justify-content-center rounded-3"
              style={{
                width: "38px",
                height: "38px",
                background: "linear-gradient(135deg, #00d9ff 0%, #0969da 100%)",
              }}
            >
              <Video size={24} color="white" />
            </div>
            <h2 className="fs-5 fw-bold mb-0 text-white">Live Classes</h2>
          </div>

          {/* Right: History */}
          <div
            className="d-flex align-items-center gap-1 fw-semibold text-info"
            style={{ cursor: "pointer" }}
            onClick={() => navigate("/live-class/order/history/")}
          >
            <History size={18} />
            <span>History</span>
          </div>
        </div>
      </div>

    {/* Enrolled Class List */}
    <div className="d-flex flex-column gap-4">
      {enrolledClasses.length > 0 ? (
        enrolledClasses.map((cls) => {
          // Check if class has started
          const startDate = new Date(cls.start_date);
          const currentDate = new Date();
          const hasStarted = currentDate >= startDate;

          return (
            <div
              key={cls.id}
              className="p-4 rounded-4"
              style={{
                background: "rgba(26, 31, 46, 0.9)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                backdropFilter: "blur(10px)",
                boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
              }}
            >
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-start">
                <div>
                  <h4 className="text-white fw-semibold mb-2">{cls.title}</h4>
                  <p className="text-secondary mb-2">
                    Instructor:{" "}
                    <span className="text-info">{cls.instructor}</span>
                  </p>
                  <p className="text-light small opacity-75 mb-2">
                    Batch:{" "}
                    <span className="fw-semibold text-white">{cls.batch}</span>
                  </p>
                  <div className="d-flex flex-wrap gap-3 text-light small opacity-75">
                    <div className="d-flex align-items-center gap-2">
                      <Calendar size={16} color="#00d9ff" />
                      <span>
                        {cls.start_date} → {cls.end_date}
                      </span>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <Clock size={16} color="#00d9ff" />
                      <span>{cls.schedule}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 mt-md-0 text-md-end">
                  <button
                    className="btn btn-sm mt-3 text-white d-flex align-items-center justify-content-center gap-2"
                    style={{"background": "linear-gradient(135deg, #00d9ff 0%, #0969da 100%)",  "borderRadius": "10px"}}
                    onClick={() => hasStarted && navigate("/live-class/view",{state: { batch_id: cls.batch_id }})}
                    disabled={!hasStarted}
                  >
                    <Video size={16} />
                    View Class
                  </button>
                </div>
              </div>
            </div>
          );
        })
        ) : /* No Enrollments */
        (
          /* No Enrollments */
          <JoinList />
        )}
      </div>
    </div>
  );
};

export default LiveClassTab;
