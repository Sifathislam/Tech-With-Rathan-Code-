import { Calendar, CalendarDays, Clock, Timer } from "lucide-react";

const BatchInfoSection = ({ liveClassData }) => {
  const today = new Date();
  const activeBatch = liveClassData?.batches?.find((batch) => {
  const endDate = new Date(batch.enrollment_end_date);
  return batch.active && endDate >= today;
  });
  return (
    <section className="py-5" style={{ background: "var(--bg-darker)" }}>
      <div className="container py-5">
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-3">
            Join the  <span className="gradient-text">Batch</span>
          </h2>
          <p className="lead" style={{ color: "var(--text-muted)" }}>
            {/* Learn and code live with me every weekend in a focused group of learners. */}
            Structured recordings for flexibility.
          </p>
        </div>

        <div className="row g-4">
            {/* <div className="col-lg-6">
            <div className="card-custom h-100">
              <div className="d-flex align-items-center mb-4">
                <div className="icon-feature me-3">
                  <CalendarDays size={24} color="white" />
                </div>
                <h3 className="mb-0">Weekday Batch</h3>
              </div>

              <div className="mb-4">
                <div
                  className="d-flex align-items-center justify-content-between mb-3"
                  style={{ color: "#00D9FF" }}
                >
                  <div className="d-flex align-items-center">
                    <Calendar size={20} color="currentColor" className="me-2" />
                    <span className="m-1">Monday and Wednesday</span>
                  </div>
                  <div className="d-flex align-items-center">
                    <Clock size={18} color="currentColor" className="me-2" />
                    <span>7 PM to 9 PM IST</span>
                  </div>
                </div>

                <div
                  className="d-flex align-items-center mb-3"
                  style={{ color: "#00D9FF" }}
                >
                  <Timer size={20} color="currentColor" className="me-2" />
                  <span>2 hours per session</span>
                </div>
              </div>
              <p className="text-white">
                Stay consistent and build momentum with a structured weekly live class schedule. New sessions unlock every Monday and Wednesday at 7 PM, giving you the perfect framework to learn, revise, and complete your assignments at your own pace throughout the week.
              </p>


              <div
                className="mt-4 p-3 rounded"
                style={{
                  background: "rgba(0, 217, 255, 0.1)",
                  border: "1px solid rgba(0, 217, 255, 0.2)",
                }}
              >
                <p
                  className="mb-0 text-center fw-semibold"
                  style={{ color: "white" }}
                >
                  Total: 6 hours/week • 48+ hours over 8 weeks
                </p>
              </div>
            </div>
          </div> */}

          <div className="col-lg-6 m-auto">
            <div className="card-custom h-100">
              <div className="d-flex align-items-center mb-4">
                <div className="icon-feature me-3">
                  <CalendarDays size={24} color="white" />
                </div>
                <h3 className="mb-0">Weekend Batch</h3>
              </div>
              <div className="mb-4">
                <div
                  className="d-flex align-items-center justify-content-between mb-3"
                  style={{ color: "#00D9FF" }}
                >
                  <div className="d-flex align-items-center">
                    <Calendar size={20} color="currentColor" className="me-2" />
                    <span className="m-1">Saturday & Sunday</span>
                  </div>
                  <div className="d-flex align-items-center">
                    <Clock size={18} color="currentColor" className="me-2" />
                    <span>7 PM to 9 PM IST</span>
                  </div>
                </div>

                <div className="d-flex align-items-center justify-content-between mb-3">
                  <div
                  className="d-flex align-items-center mb-3"
                  style={{ color: "#00D9FF" }}
                >
                  <Timer size={20} color="currentColor" className="me-2" />
                  <span>2 hours per session</span>
                </div>

                <div
                  className="d-flex align-items-center mb-3"
                  style={{ color: "#00D9FF" }}
                >
                  <Calendar size={20} color="currentColor" className="me-2" />
                  <span>Starts on Feb 07, 2026</span>
                </div>
                </div>
              </div>
              <p className="text-white">
                    Stay consistent and build momentum with a dedicated weekly release schedule. New sessions unlock at 7 PM every Saturday & Sunday, giving you the perfect structure to learn, revise, and complete your assignments at your own pace throughout the week.
              </p>   
              {/* <p className="text-white">
                Ideal for everyone — live sessions on Saturday and Sunday from 7 PM to 9 PM IST, designed to fit around your busy schedule. Use weekdays to practice concepts, complete assignments, and strengthen your understanding at your own pace.
              </p> */}

              <div
                className="mt-4 p-3 rounded"
                style={{
                  background: "rgba(0, 217, 255, 0.1)",
                  border: "1px solid rgba(0, 217, 255, 0.2)",
                }}
              >
                <p
                  className="mb-0 text-center fw-semibold"
                  style={{ color: "white" }}
                >
                  Total: 4 hours/week • 32+ hours over 8 weeks
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BatchInfoSection;
