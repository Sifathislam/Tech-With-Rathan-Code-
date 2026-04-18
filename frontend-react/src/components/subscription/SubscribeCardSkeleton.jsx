const SubscriptionCardSkeleton = ({number=0}) => {
  return (
    <div className="loading-skeleton position-relative">
      <div className="box_shadow_for_subsbar">
        <div className="box_shadow_for_subsbar_inner_blur" />
      </div>

      <p
        className="intro-price-text position-absolute shimmer-bg"
        style={{ width: "70%", height: "10px", top: "15px", left: "15px" }}
      ></p>

      <div className="subs-card-content new-price-section">
        {/* Toggle Plans */}
        <div className="subs-card-toggle-wrapper">
          <div className="subs-card-plan-box shimmer-bg" />
          <div className="subs-card-plan-box shimmer-bg" />
        </div>

        {/* Ebook banner */}
        <div className="subs-card-promptbook shimmer-bg" />

        {/* Features */}
        <ul className="subs-card-feature-list">
          {[...Array(number)].map((_, i) => (
            <li key={i} className="subs-card-feature-item">
              <div className="skeleton-icon shimmer-bg" />
              <div className="skeleton-text shimmer-bg" />
            </li>
          ))}
        </ul>

        {/* Button */}
        <div className="subs-card-btn shimmer-bg" style={{ height: "50px" }} />

        {/* Secure Text */}
        <div
          className="shimmer-bg"
          style={{
            width: "70%",
            height: "12px",
            margin: "10px auto",
            borderRadius: "6px",
          }}
        ></div>
      </div>
    </div>
  );
};
export default SubscriptionCardSkeleton;
