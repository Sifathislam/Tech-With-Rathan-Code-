import { useEffect, useState } from "react";

const features = [
  {
    title: "Access",
    offline: "❌ Not available outside class",
    // online: "✅ Live classes + recordings available",
    online: "✅ Structured sessions - pause, rewind, replay anytime.",
  },
  {
    title: "Mentorship",
    offline: "❌ Limited teacher help",
    online: "✅ Get guidance, feedback & career advice",
  },
  {
    title: "Doubt Support",
    offline: "❌ Limited teacher time",
    online: "✅ Weekly Live + 24/7 email support",
  },
  {
    title: "Team of Developers",
    offline: "❌ Not available",
    online: "✅ Interact with real senior developers",
  },
  {
    title: "Flexibility",
    offline: "❌ Fixed schedule",
    online: "✅ Choose your batch & timing",
  },
  {
    title: "Community",
    offline: "❌ None",
    online: "✅ Active peer group & projects",
  },
  {
    title: "Career Guidance",
    offline: "❌ Limited",
    online: "✅ Interview tips & industry insights",
  },
];
 const formatPrice = (amount) => {
    if (amount == null) return "";
    const num = Number(amount);
    if (num % 1 === 0) {
      return num.toLocaleString("en-US");
    } else {
      return num.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
  };
const WhyChooseLive = ({ liveClassData }) => {
   const activeBatch = liveClassData?.batches?.find((batch) => batch.active);
      const enrollment_start_date = activeBatch?.enrollment_start_date;
      const enrollment_end_date = activeBatch?.enrollment_end_date;
      
      const enrollment_start_date_time = enrollment_start_date
        ? `${enrollment_start_date}T00:00:00`
        : null;
      const enrollment_end_date_time = enrollment_end_date
        ? `${enrollment_end_date}T00:00:00`
        : null;
  
      const [notStarted, setNotStarted] = useState(false);
      const is_enrollment_open = liveClassData?.is_enrollment_open;

      useEffect(() => {

        const checkStatus = () => {
          const now = new Date();
          const startDate = new Date(enrollment_start_date_time);
          const endDate = new Date(enrollment_end_date_time);
  
          // Check if enrollment has expired (past end date)
          if (now > endDate) {
            setNotStarted(false);
            return;
          }
  
          // Check if enrollment hasn't started yet (before start date)
          if (now < startDate) {
            setNotStarted(true);
            return;
          }
        if(!is_enrollment_open){
          setNotStarted(true);
          return
        }

          // Enrollment is active
          setNotStarted(false);
        };
  
        checkStatus();
        
        // Recheck every minute
        const interval = setInterval(checkStatus, 60000);
        
        return () => clearInterval(interval);
      }, [enrollment_start_date_time, enrollment_end_date_time]);
const formatDateWithSuffix = (dateString) => {
  if (!dateString) return "";

  const date = new Date(dateString);
  const day = date.getDate();

  // Day suffix
  let suffix = "th";
  if (day < 11 || day > 13) {
    switch (day % 10) {
      case 1:
        suffix = "st";
        break;
      case 2:
        suffix = "nd";
        break;
      case 3:
        suffix = "rd";
        break;
    }
  }

  const month = date.toLocaleString("en-US", { month: "short" });

  return `${day}${suffix} ${month}`;
};
  return (
    <section className="py-5 why-modern">
      <div className="container py-5">
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-3">
            {/* Why Our <span className="gradient-text">Live Classes</span> Are */}
            Why Our <span className="gradient-text">Classes</span> Are
            Smarter
          </h2>
          <p className="lead text-muted">
            See how we outshine traditional offline coaching
          </p>
        </div>

        {/* Comparison Grid */}
        <div className="comparison-grid card-custom p-0 overflow-hidden">
          {/* Header Row */}
          <div className="comparison-header d-md-grid">
            <div className="comparison-col feature-title text-white">
              FEATURES
            </div>
            <div className="comparison-col text-white fw-semibold">
              OFFLINE COACHING
            </div>
            <div className="comparison-col text-white fw-semibold">
              {/* TECH WITH RATHAN - LIVE CLASSES */}
              TECH WITH RATHAN 
            </div>
          </div>

          {/* Features */}
          {features.map((item, i) => (
            <div key={i} className="comparison-row">
              <div className="comparison-col feature-title text-white">
                {item.title}
              </div>
              <div className="comparison-col text-danger">{item.offline}</div>
              <div className="comparison-col text-success">{item.online}</div>
            </div>
          ))}
        </div>

        {/* Pricing Summary */}
        <div className="row mt-5 g-4 justify-content-center text-center">
          <div className="col-md-5">
            <div className="card-custom py-4">
              <h5 className="text-danger fw-bold mb-2">Offline Coaching</h5>
              <h3 className="text-danger mb-0">
                {liveClassData?.country_price?.symbol === "$"
                  ? "$500 - $600"
                  : "₹20,000 - ₹25,000"}
              </h3>
            </div>
          </div>

          <div className="col-md-5">
            <div className="card-custom border-highlight py-4 position-relative">
              <div className="best-badge">BEST VALUE</div>
              <h5 className="gradient-text fw-bold mb-2">
                Tech With Rathan - 8-Week Intensive Class
                {/* Tech With Rathan | Live Class */}
              </h5>
              <h3 className="mb-0">
                {notStarted ? (
                <span className="gradient-text fs-6">
                  Launching on {formatDateWithSuffix(enrollment_start_date)}. Stay tuned!
                  </span>
                ) : (
                  <>
                  <span className="gradient-text fs-3">
                    {liveClassData?.country_price?.symbol}
                    {formatPrice(liveClassData?.country_price?.weekend_amount)}
                  </span>
                  <span className="text-light fs-6 fst-italic fw-light">
                  <br />(Founding batch price. Future batches will be higher)
                </span>

                  </>
                )}

              </h3>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyChooseLive;
