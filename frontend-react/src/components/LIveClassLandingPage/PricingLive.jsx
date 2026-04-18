import { useNavigate } from "react-router-dom"; 
import PricingLiveCard from "./PricingLiveCard";
const PricingLive = ({ liveClassData }) => {
  const navigate = useNavigate();

  const originalPrice = liveClassData?.country_price?.weekend_regular_amount;
  const discountedPrice = liveClassData?.country_price?.weekend_amount;
  const savePercentage =
    originalPrice && discountedPrice
      ? Math.round(((originalPrice - discountedPrice) / originalPrice) * 100)
      : 0;

  const formatPrice = (amount) => {
    if (amount == null) return "";
    const num = Number(amount); // convert to number
    return num % 1 === 0 ? num : num.toFixed(2);
  };
  return (
    <section className="py-5">
      <div className="container py-5">    
        <div className="text-center mb-5">
          <h2 className="display-5 fw-bold mb-3">
            Join the <span className="gradient-text">Intensive Program</span>
          </h2>
          <p className="lead" style={{ color: "var(--text-muted)" }}>
            8-Week Backend Development Program
          </p>
        </div>
      <PricingLiveCard liveClassData={liveClassData}/>
      </div>
    </section>
  );
};

export default PricingLive;
