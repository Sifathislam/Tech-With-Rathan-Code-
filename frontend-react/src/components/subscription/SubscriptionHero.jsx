import { CheckCircle, Play } from "lucide-react";
import { useState } from "react";

const features = [
  "Build production-ready projects",
  "Get code reviews from industry experts",
  "Deploy your projects to the cloud",
];

export default function SubscriptionHero({ onSubscribeClick }) {
  const [isPlaying, setIsPlaying] = useState(false);

  const handlePlayVideo = () => {
    setIsPlaying(true);
  };

  const videoSrc = isPlaying
    ? "https://www.youtube.com/embed/5FFqW7D5W20?autoplay=1&rel=0"
    : "https://www.youtube.com/embed/5FFqW7D5W20?rel=0";

  return (
    <section className="d-flex align-items-center subscription-hero">
      <div className="container">
        <div className="row align-items-center">
          {/* LEFT SIDE */}
          <div className="col-lg-6 mb-5 mb-lg-0 text-center text-lg-start">
            <h1 className="fw-bold mb-4 subscription-title">
              Learn by <span className="subscription-highlight">Building</span>{" "}
              Real Projects
            </h1>

            <p className="mb-4 subscription-subtext">
              Don’t just watch tutorials. Build real-world apps, solve
              meaningful problems, and make your portfolio stand out to
              employers.
            </p>

            <div className="mb-5">
              {features.map((text, i) => (
                <div
                  key={i}
                  className="d-flex align-items-center mb-3 justify-content-center justify-content-lg-start"
                >
                  <CheckCircle className="me-3" color="#10b981" size={20} />
                  <span className="feature-item">{text}</span>
                </div>
              ))}
            </div>

            <div className="d-flex flex-column flex-sm-row gap-3 justify-content-center justify-content-lg-start">
              <button
                className="btn  fw-semibold px-4 py-2 subscribe-btn"
                onClick={handlePlayVideo}
              >
                <Play size={20} className="me-2" />
                Watch Course Preview
              </button>
              <button
                className="btn fw-semibold px-4 py-2 subscribe-btn"
                onClick={onSubscribeClick}
              >
                Subscribe Now
              </button>
            </div>
          </div>

          {/* RIGHT SIDE - VIDEO PREVIEW CARD */}
          <div className="col-lg-6 text-center">
            <div className="position-relative mx-auto preview-card">
              <div className="preview-box">
                <div className="video-frame">
                  <iframe
                    width="100%"
                    height="100%"
                    src={videoSrc}
                    title="React JS Introduction"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    style={{ border: "none" }}
                  ></iframe>
                </div>
                <h3 className="preview-title">Course Preview</h3>
                <p className="preview-subtext">
                  Get a glimpse into how you’ll build and learn by doing.
                </p>
              </div>

              <span className="position-absolute badge rounded-pill fw-semibold shadow badge-rating">
                ⭐ 4.9 Rating
              </span>
              <span className="position-absolute badge rounded-pill fw-semibold shadow badge-success">
                🚀 95% Success Rate
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
