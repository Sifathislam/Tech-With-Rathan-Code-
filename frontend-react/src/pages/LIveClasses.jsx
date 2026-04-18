import { useEffect, useState } from "react";
import axiosInstance from "../../axiosInstance";
import "../../public/assets/css/liveclass.css";
import BatchInfoSection from "../components/LIveClassLandingPage/BatchInfoSection";
import CurriculumSection from "../components/LIveClassLandingPage/Carriculam";
import LiveClassFaq from "../components/LIveClassLandingPage/LiveClassFaq";
import LiveHeroSection from "../components/LIveClassLandingPage/LIveHero";
import PricingLive from "../components/LIveClassLandingPage/PricingLive";
import PricingLiveCard from "../components/LIveClassLandingPage/PricingLiveCard";
import WhyChooseLive from "../components/LIveClassLandingPage/WhyChoose";
import SEO from "../components/SEO";
import SubscriptionReviews from "../components/subscription/SubscriptionReview";
import useUserIP from "../hooks/useUserIP";
import LiveClassVideo from "./LiveClassVideo";
import useLiveClasses from "../hooks/useLiveClasses";
import PremiumLiveReviews from "../components/subscription/PremiumLiveReviews";
import NotForYouSection from "../components/LIveClassLandingPage/NotForYouSection";

const LiveClass = () => {
  const { liveClassData, loading, error } = useLiveClasses();

  return (
    <div>
      <SEO
        title="8-Week Live Backend Developer Program | Become a Professional Backend Developer"
        description="Kickstart your backend development career with our 8-week live program. Learn Python, Django, APIs, and databases through hands-on projects, live mentorship, and real-world challenges. By the end, you’ll have the skills and confidence to build and deploy powerful backend systems."
        keywords="backend developer course, python backend training, django developer roadmap, backend development bootcamp, learn backend development, python programming path"
        url="https://www.techwithrathan.com/django-live"
      />

      <LiveHeroSection liveClassData={liveClassData} />
      <PremiumLiveReviews />
      <LiveClassVideo />
      <NotForYouSection />
      <BatchInfoSection liveClassData={liveClassData} />
      
      <WhyChooseLive liveClassData={liveClassData} />
      
      <CurriculumSection />
      <PricingLive liveClassData={liveClassData} />
      <PremiumLiveReviews />
      <div>
        <div className="text-center">
          <h2 className="display-5 fw-bold mb-1">
            What Our <span className="gradient-text">Students Say</span>
          </h2>
          <p className="lead" style={{ color: "var(--text-muted)" }}>
            Hear real stories from learners who built their backend development
            skills with us.
          </p>
        </div>
        {/* <SubscriptionReviews /> */}
      </div>
      <LiveClassFaq />
      <div className="container">
        <PricingLiveCard liveClassData={liveClassData}/>
      </div>
    </div>
  );
};

export default LiveClass;
