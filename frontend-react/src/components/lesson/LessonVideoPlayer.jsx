import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../../../public/assets/vendor/plyr/plyr.css";
import "../../../public/assets/vendor/plyr/plyr.js";

const LessonVideoPlayer = ({
  videoSource,
  lessonIdRef,
  onLessonComplete,
  premiumVideoDetect,
  allLessonsCompleted,
}) => {
  const playerRef = useRef(null);
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );
  const navigate = useNavigate();

  // Extract YouTube video ID from URL
  const getYouTubeVideoId = (url) => {
    const regExp =
      /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };

  useEffect(() => {
    // If all lessons are completed, do not play any video
    if (allLessonsCompleted) {
      if (
        playerRef.current &&
        typeof playerRef.current.stopVideo === "function"
      ) {
        playerRef.current.stopVideo(); // stop any currently playing video
      }
      return; // exit effect
    }
    if (premiumVideoDetect) return;

    const videoId = getYouTubeVideoId(videoSource);

    // Destroy previous player if exists
    if (playerRef.current && typeof playerRef.current.destroy === "function") {
      playerRef.current.destroy();
      playerRef.current = null;
    }

    // Load YouTube API if not loaded
    if (!window.YT) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(tag);
    }

    const onYouTubeIframeAPIReady = () => {
      playerRef.current = new window.YT.Player(
        `youtube-player-${lessonIdRef.current}`,
        {
          videoId: videoId,
          playerVars: {
            autoplay: 1,
            modestbranding: 1,
            rel: 0,
            controls: 1,
          },
          events: {
            // Detect when video finishes
            onStateChange: (event) => {
              if (event.data === window.YT.PlayerState.ENDED) {
                if (lessonIdRef.current) {
                  onLessonComplete(lessonIdRef.current);
                }
              }
            },
          },
        }
      );
    };

    if (window.YT && window.YT.Player) {
      onYouTubeIframeAPIReady();
    } else {
      window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;
    }
  }, [videoSource, premiumVideoDetect, lessonIdRef, onLessonComplete]);

  useEffect(() => {
    if (
      premiumVideoDetect &&
      playerRef.current &&
      typeof playerRef.current.stopVideo === "function"
    ) {
      playerRef.current.stopVideo(); // Stops playback immediately
    }
  }, [premiumVideoDetect]);

  return (
    <div>
      {/* Plyr player always exists, hide it when premium */}
      <div style={{ display: premiumVideoDetect ? "none" : "block" }}>
        <div
          id={`youtube-player-${lessonIdRef.current}`}
          style={{ width: "100%", height: "712px" }}
          // data-plyr-provider="youtube"
          // data-plyr-embed-id={videoSource}
        ></div>
      </div>

      {/* Premium overlay */}
      {premiumVideoDetect && (
        <div
          className="d-flex flex-column justify-content-center align-items-center text-center p-4"
          style={{ width: "100%", height: "800px" }}
        >
          {/* Big lock icon */}
          <div className="mb-1">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="149"
              height="200"
              viewBox="0 0 149 208"
              fill="none"
            >
              <path
                d="M144.383 173.892C146.411 173.892 148.07 172.233 148.07 170.205V107.519C148.07 98.6321 141.728 91.1835 133.32 89.4503V59.5825C133.32 27.0598 106.843 0.58252 74.3203 0.58252C41.7975 0.58252 15.3203 27.0598 15.3203 59.5825V66.9575C15.3203 68.9855 16.9797 70.645 19.0078 70.645C21.0359 70.645 22.6953 68.9856 22.6953 66.9575V59.5825C22.6953 31.117 45.8528 7.95752 74.3203 7.95752C102.788 7.95752 125.945 31.115 125.945 59.5825V89.0825H118.57V59.5825C118.57 35.1703 98.7306 15.3325 74.3203 15.3325C49.91 15.3325 30.0703 35.1723 30.0703 59.5825V89.0825H22.6953V81.7075C22.6953 79.6795 21.0359 78.02 19.0078 78.02C16.9797 78.02 15.3203 79.6794 15.3203 81.7075V89.4513C6.91282 91.1475 0.570312 98.5963 0.570312 107.52V188.645C0.570312 198.823 8.83032 207.083 19.0078 207.083H129.633C139.81 207.083 148.07 198.823 148.07 188.645V184.958C148.07 182.929 146.411 181.27 144.383 181.27C142.355 181.27 140.695 182.929 140.695 184.958V188.645C140.695 194.729 135.717 199.708 129.633 199.708H19.0078C12.9233 199.708 7.94532 194.729 7.94532 188.645V107.52C7.94532 101.436 12.9233 96.4575 19.0078 96.4575H129.633C135.717 96.4575 140.695 101.436 140.695 107.52V170.206C140.695 172.234 142.355 173.893 144.383 173.893V173.892ZM37.4473 59.5776C37.4473 39.26 54.0043 22.7026 74.3223 22.7026C94.6403 22.7026 111.197 39.2596 111.197 59.5776V89.0776H37.4473V59.5776Z"
                fill="#636363"
              ></path>
              <path
                d="M44.8203 107.513C44.8203 105.485 43.1609 103.826 41.1328 103.826H19.0078C16.9798 103.826 15.3203 105.485 15.3203 107.513C15.3203 109.541 16.9797 111.201 19.0078 111.201H41.1328C43.1608 111.201 44.8203 109.541 44.8203 107.513Z"
                fill="#636363"
              ></path>
              <path
                d="M129.633 103.828H107.508C105.48 103.828 103.82 105.487 103.82 107.515C103.82 109.543 105.48 111.203 107.508 111.203H129.633C131.661 111.203 133.32 109.543 133.32 107.515C133.32 105.487 131.661 103.828 129.633 103.828Z"
                fill="#636363"
              ></path>
              <path
                d="M96.4453 107.513C96.4453 105.485 94.7859 103.826 92.7578 103.826H89.0703C87.0423 103.826 85.3828 105.485 85.3828 107.513C85.3828 109.541 87.0422 111.201 89.0703 111.201H92.7578C94.7858 111.201 96.4453 109.541 96.4453 107.513Z"
                fill="#636363"
              ></path>
              <path
                d="M63.2578 107.513C63.2578 105.485 61.5984 103.826 59.5703 103.826H55.8828C53.8548 103.826 52.1953 105.485 52.1953 107.513C52.1953 109.541 53.8547 111.201 55.8828 111.201H59.5703C61.5983 111.201 63.2578 109.541 63.2578 107.513Z"
                fill="#636363"
              ></path>
              <path
                d="M19.0078 184.953C16.9798 184.953 15.3203 186.612 15.3203 188.64C15.3203 190.668 16.9797 192.328 19.0078 192.328H22.6953C24.7233 192.328 26.3828 190.668 26.3828 188.64C26.3828 186.612 24.7234 184.953 22.6953 184.953H19.0078Z"
                fill="#636363"
              ></path>
              <path
                d="M129.633 184.953H125.945C123.917 184.953 122.258 186.612 122.258 188.64C122.258 190.668 123.917 192.328 125.945 192.328H129.633C131.661 192.328 133.32 190.668 133.32 188.64C133.32 186.612 131.661 184.953 129.633 184.953Z"
                fill="#636363"
              ></path>
              <path
                d="M85.826 118.91C81.401 115.37 75.6485 114.116 70.0435 115.37C63.2585 116.919 57.8747 122.303 56.3629 129.125C54.9248 135.541 56.8792 141.994 61.4885 146.456L56.7315 172.526C56.3259 174.665 56.9159 176.877 58.3171 178.574C59.7184 180.27 61.7834 181.229 63.9959 181.229H84.6459C86.8584 181.229 88.8864 180.27 90.3246 178.574C91.7259 176.877 92.3159 174.702 91.9103 172.526L87.1533 146.456C90.7303 142.99 92.7583 138.306 92.7583 133.291C92.7583 127.649 90.2138 122.413 85.8258 118.873L85.826 118.91ZM79.5204 145.718L84.646 173.892H63.996L69.1215 145.718C69.3796 144.353 68.8265 142.952 67.7203 142.104C64.1803 139.449 62.5947 135.098 63.5533 130.747C64.4383 126.764 67.7203 123.445 71.6658 122.56C72.5508 122.339 73.4727 122.265 74.3208 122.265C76.8283 122.265 79.1883 123.077 81.1795 124.662C83.8345 126.764 85.3465 129.935 85.3465 133.328C85.3465 136.72 83.724 140.002 80.8845 142.141C79.7783 142.989 79.2252 144.39 79.4833 145.755L79.5204 145.718Z"
                fill="#636363"
              ></path>
            </svg>
          </div>

          {/* Main message */}
          <p className="text-light fs-4 mb-2">Premium Video Locked</p>

          {/* Additional info */}
          <div className="text-light">
            <p>
              This lecture is available exclusively for{" "}
              <strong>Tech with Rathan</strong> members.
            </p>
            {!isLoggedIn && (
              <p>
                If you're already a member,{" "}
                <Link
                  to="/login"
                  className="text-success text-decoration-underline fw-bold"
                >
                  you'll need to login
                </Link>
              </p>
            )}
          </div>

          {/* Subscribe button */}
          <div className="ms-2 me-2">
            <button
              onClick={() =>
                navigate("/subscribe", {
                  state: { scrollTo: "subscribeplans" },
                })
              }
              className="btn btn-info rounded-pill fw-semibold shiny-btn"
            >
              Join TECH WITH RATHAN To Unlock All Lectures
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LessonVideoPlayer;
