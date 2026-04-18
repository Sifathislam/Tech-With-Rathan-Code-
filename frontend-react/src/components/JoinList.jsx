import { useEffect, useState } from "react";
import useLiveClasses from "../hooks/useLiveClasses";
import CountdownDays from "./CountdownDays";
import WaitList from "./Waitlist";

export default function JoinList() {
  const { liveClassData } = useLiveClasses();
  
  const activeBatch = liveClassData?.batches?.find((batch) => batch.active);
  const enrollment_start_date = activeBatch?.enrollment_start_date;
  const enrollment_end_date = activeBatch?.enrollment_end_date;

  const enrollment_start_date_time = enrollment_start_date
    ? `${enrollment_start_date}T00:00:00`
    : null;
  const enrollment_end_date_time = enrollment_end_date
    ? `${enrollment_end_date}T00:00:00`
    : null;

  const [isExpired, setIsExpired] = useState(false);
  const [notStarted, setNotStarted] = useState(false);

  useEffect(() => {
    if (!enrollment_start_date_time || !enrollment_end_date_time) {
      setIsExpired(true);
      return;
    }

    const checkStatus = () => {
      const now = new Date();
      const startDate = new Date(enrollment_start_date_time);
      const endDate = new Date(enrollment_end_date_time);

      // Check if enrollment has expired (past end date)
      if (now > endDate) {
        setIsExpired(true);
        setNotStarted(false);
        return;
      }

      // Check if enrollment hasn't started yet (before start date)
      if (now < startDate) {
        setNotStarted(true);
        setIsExpired(false);
        return;
      }

      // Enrollment is active
      setIsExpired(false);
      setNotStarted(false);
    };

    checkStatus();
    
    // Recheck every minute
    const interval = setInterval(checkStatus, 60000);
    
    return () => clearInterval(interval);
  }, [enrollment_start_date_time, enrollment_end_date_time]);

  return (
    <div className="text-center">
      {isExpired || notStarted ? (
        <WaitList />
      ) : (
        <>
          <h4 className="fw-semibold mb-3 mt-4">
            🎯 Backend Developer Batch (8-Week Intensive)
          </h4>

          <p className="text-muted mb-4">
            Learn Python, Django, REST API, and real-world projects through high quality recorded classes with weekly live doubt clearing sessions.
            <br />
            I'll push you to work hard, learn deeply, and stay consistent. The
            goal is to be a Backend Developer. Period.
            <br />
            Limited seats only!
          </p>

          <div className="mb-3 d-flex align-item-center justify-content-center">
            <CountdownDays liveClassData={liveClassData} />
          </div>

          <a
            href="/django-live/"
            rel="noopener noreferrer"
            className="btn btn-lg px-5 py-3"
            style={{
              background: "linear-gradient(90deg, #22b5cd 0%, #1a9fb4 100%)",
              color: "white",
              border: "none",
              fontWeight: "600",
              borderRadius: "8px",
            }}
          >
            Join Now
          </a>

          <p className="mb-0 fw-semibold responsive-text">
            {activeBatch && liveClassData?.active ? (
              <>
                ⚡ Classes start on:{" "}
                <span className="gradient-text responsive-date">
                  {new Date(activeBatch.start_date).toLocaleDateString(
                    "en-US",
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    }
                  )}
                </span>
              </>
            ) : (
              <>
                ⚠ Enrollment is currently closed. Next batch starting very soon!
              </>
            )}
          </p>
        </>
      )}
    </div>
  );
}