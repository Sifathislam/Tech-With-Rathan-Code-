import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import OnetimePurchaseCard from "./OnetimePurchaseCard";
import SubscriptionCard from "./SubscriptionCard";
import SubscriptionReviews from "./SubscriptionReview";


export default function Subscribe({
  plans = [],
  handleSubscribe,
  onSubscriptionPayment,
  planLoading,
}) {
  const location = useLocation();
  const planIdFromURL = new URLSearchParams(location.search).get("plan_id");
  const refs = useRef({});
  const navigate = useNavigate();

  // Scroll to the subscription card matching `plan_id` in URL after page load, then remove `plan_id` from URL for a clean address.
  useEffect(() => {
    if (plans.length === 0) return;

    const target = refs.current[planIdFromURL];
    if (planIdFromURL && target) {
      setTimeout(() => {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => {
          navigate(location.pathname, { replace: true });
        }, 800);
      }, 300);
    }
  }, [planIdFromURL, location.pathname, navigate, plans]);

  useEffect(() => {
    if (location.state?.scrollTo === "subscribeplans") {
      const section = document.getElementById("subscribeplans");
      if (section) {
        section.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [location]);

  return (
    <section className="py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-12 text-center">
            {/* Heading */}
            <h1
              className="fw-bold text-white mb-3"
              style={{ fontSize: "3rem", lineHeight: "1.2" }}
            >
              Master <span style={{ color: "#22d3ee" }}>Coding</span> with
              Rathan
            </h1>

            {/* Subheading */}
            <p
              className="text-light mb-4"
              style={{
                fontSize: "1.15rem",
                maxWidth: "700px",
                margin: "0 auto",
              }}
            >
              Join <strong>75,000+ developers</strong> and fast-track your
              journey with real-world projects, guided mentorship, and a
              supportive coding community.
            </p>

            {/* Decorative Divider */}
            <div
              className="mx-auto my-4"
              style={{
                width: "80px",
                height: "4px",
                background:
                  "linear-gradient(90deg, rgba(34,211,238,1) 0%, rgba(59,130,246,1) 100%)",
                borderRadius: "2px",
              }}
            ></div>

            {/* Trust Indicators */}
            <div  className="row text-light mb-5">
              <div className="col-6 col-md-3 mb-3">
                <h4 className="fw-bold mb-1" style={{ color: "#22d3ee" }}>
                  75K+
                </h4>
                <small>Active Students</small>
              </div>
              <div className="col-6 col-md-3 mb-3">
                <h4 className="fw-bold mb-1" style={{ color: "#10b981" }}>
                  4.9★
                </h4>
                <small>Average Rating</small>
              </div>
              <div className="col-6 col-md-3 mb-3">
                <h4 className="fw-bold mb-1" style={{ color: "#a855f7" }}>
                  100+
                </h4>
                <small>Hours of Content</small>
              </div>
              <div className="col-6 col-md-3 mb-3">
                <h4 className="fw-bold mb-1" style={{ color: "#ec4899" }}>
                  24/7
                </h4>
                <small>Community Help</small>
              </div>
            </div>

            {/* Subscription Card */}
            <div id="subscribeplans" className="d-flex flex-row flex-wrap justify-content-center align-items-stretch gap-4">
              {plans
                .slice()
                .sort((a, b) => a.id - b.id)
                .map((plan) =>
                  plan?.plan_type === "lifetime" ? (
                    <div
                      key={plan.id}
                      className="d-flex flex-column order-2 order-lg-1"
                      style={{
                        maxWidth: "340px",
                        width: "100%",
                        margin: "auto 0",
                      }}
                    >
                      <OnetimePurchaseCard
                        isPopular={true}
                        onSubscribe={handleSubscribe}
                        onSubscriptionPayment={onSubscriptionPayment}
                        plan={plan}
                        planLoading={planLoading}
                      />
                    </div>
                  ) : null
                )}
              <div
                className="d-flex justify-content-center order-1 order-lg-2"
                style={{ maxWidth: "640px", width: "100%" }}
              >
                <SubscriptionCard
                  plans={plans} // plans array [{plan_type: "monthly", price: 12, ...}, {plan_type: "yearly", price: 120, ...}]
                  isPopular={true}
                  onSubscribe={handleSubscribe}
                  onSubscriptionPayment={onSubscriptionPayment}
                  planLoading={planLoading}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      
    </section>
  );
}
