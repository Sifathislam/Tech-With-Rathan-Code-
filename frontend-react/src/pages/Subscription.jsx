import { useEffect, useRef, useState } from "react";

import axiosInstance from "../../axiosInstance";
import "../../public/assets/css/skeleton.css";
import SEO from "../components/SEO";
import LearningJourney from "../components/subscription/LearningJourney";
import Master from "../components/subscription/Master";
import Subscribe from "../components/subscription/SubscribesSection";
import SubscriptionHero from "../components/subscription/SubscriptionHero";
import SubscriptionReviews from "../components/subscription/SubscriptionReview";
import PaymentToast from "../components/subscription/Toast";
import useUserIP from "../hooks/useUserIP";

function Subscription() {
  const [toastOpen, setToastOpen] = useState(false);
  const [subscriptionPayment, setSubscriptionPayment] = useState("");
  const [selectedPlan, setSelectedPlan] = useState();
  const [plans, setPlans] = useState([]);
  const [planLoading, setPlanLoading] = useState(false)
  const plansRef = useRef(null); //when click subscribe then scroll to subscribe card section
  const ip = useUserIP();
  const handleSubscribe = (plan) => {
    setSelectedPlan(plan);
    setToastOpen(true);
  };

  const scrollToPlans = () => {
    plansRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    const fetchSubscriptionPlan = async () => {
       setPlanLoading(true)
      try {
        if (!ip) return;
        const response = await axiosInstance.get(`/membership-plan/?ip=${ip}`);
        const plan = response.data || [];
        setPlans(plan); // save to state
      } catch (error) {
        // console.error("Error fetching countries:", error);
      } finally{
        setPlanLoading(false)
      }
    };

    fetchSubscriptionPlan(); // call the function inside useEffect
  }, [ip]);



  return (
    <>
      <SEO
        title="Subscribe"
        description="Subscribe now to unlock premium project-based Python, Django, DRF, and Machine Learning courses with lifetime access."
        keywords="subscribe, premium django course, python membership, machine learning premium"
        url="https://www.techwithrathan.com/subscribe"
      />
      <div style={{ minHeight: "100vh" }}>
        {/*  Hero Section */}
        <SubscriptionHero onSubscribeClick={scrollToPlans} />
        <div ref={plansRef}>
          <Subscribe
            onSubscriptionPayment={setSubscriptionPayment}
            handleSubscribe={handleSubscribe}
            plans={plans}
            planLoading={planLoading}
          />
        </div>
        <SubscriptionReviews />

        <LearningJourney />

        {/* What You'll Learn Section */}
        <Master />

        <PaymentToast
          isOpen={toastOpen}
          onClose={() => setToastOpen(false)}
          selectedPlan={selectedPlan}
          subscriptionPayment={subscriptionPayment}
        />
      </div>
    </>
  );
}

export default Subscription;
