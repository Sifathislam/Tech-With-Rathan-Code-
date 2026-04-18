import { useEffect, useState } from "react";
import WaitList from "./Waitlist";

export default function CountdownDays({ liveClassData }) {
  const [timeLeft, setTimeLeft] = useState({
    months: 0,
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  
  const [isExpired, setIsExpired] = useState(false);
  const [notStarted, setNotStarted] = useState(false);

  const activeBatch = liveClassData?.batches?.find((batch) => batch.active);
  const enrollment_start_date = activeBatch?.enrollment_start_date;
  const enrollment_end_date = activeBatch?.enrollment_end_date;
  const is_enrollment_open = liveClassData?.is_enrollment_open;
  
  const enrollment_start_date_time = enrollment_start_date
    ? `${enrollment_start_date}T00:00:00`
    : null;

  const enrollment_end_date_time = enrollment_end_date
    ? `${enrollment_end_date}T00:00:00`
    : null;

  /* -------- Countdown timer -------- */
  useEffect(() => {
    if (!enrollment_start_date_time || !enrollment_end_date_time) return;

    const startDate = new Date(enrollment_start_date_time).getTime();
    const endDate = new Date(enrollment_end_date_time).getTime();

    const timer = setInterval(() => {
      const now = Date.now();

      // Check if enrollment has expired (past end date)
      if (now > endDate) {
        clearInterval(timer);
        setIsExpired(true);
        setNotStarted(false);
        setTimeLeft({
          months: 0,
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
        });
        return;
      }

      // Check if enrollment hasn't started yet (before start date)
      if (now < startDate) {
        setNotStarted(true);
        setIsExpired(false);
        setTimeLeft({
          months: 0,
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
        });
        return;
      }
     if(!is_enrollment_open){
        setNotStarted(true);
        setIsExpired(false);
        setTimeLeft({
          months: 0,
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
        });
        return
      }

      // We're within enrollment period - calculate countdown to end date
      setNotStarted(false);
      setIsExpired(false);

      const distance = endDate - now;

      if (distance <= 0) {
        clearInterval(timer);
        setIsExpired(true);
        setTimeLeft({
          months: 0,
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
        });
        return;
      }

      // Calculate time components
      const current = new Date(now);
      const end = new Date(endDate);

      let months =
        end.getFullYear() * 12 +
        end.getMonth() -
        (current.getFullYear() * 12 + current.getMonth());

      let temp = new Date(current);
      temp.setMonth(temp.getMonth() + months);

      if (temp > end) {
        months--;
        temp.setMonth(temp.getMonth() - 1);
      }

      const remaining = end - temp;

      setTimeLeft({
        months: Math.max(months, 0),
        days: Math.floor(remaining / (1000 * 60 * 60 * 24)),
        hours: Math.floor((remaining / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((remaining / (1000 * 60)) % 60),
        seconds: Math.floor((remaining / 1000) % 60),
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [enrollment_start_date_time, enrollment_end_date_time]);

  return (
    <>
      {isExpired ? (
        <WaitList />
      ) : notStarted ? (
       <WaitList />
      ) : (
        <div className="row row-cols-2 row-cols-lg-4 g-3">
          {[
            ...(timeLeft.months > 0
              ? [{ label: "Months", value: timeLeft.months }]
              : []),
            { label: "Days", value: timeLeft.days },
            { label: "Hours", value: timeLeft.hours },
            { label: "Minutes", value: timeLeft.minutes },
            ...(timeLeft.months === 0
              ? [{ label: "Seconds", value: timeLeft.seconds }]
              : []),
          ].map((item, i) => (
            <div className="col" key={i}>
              <div
                className="countdown-box"
                style={{
                  backgroundColor: "rgba(255,255,255,0.06)",
                  borderRadius: "0.75rem",
                  padding: "10px 14px",
                  textAlign: "center",
                }}
              >
                <h4
                  className="fw-bold text-white mb-1"
                  style={{ fontSize: "1.6rem", letterSpacing: "0.5px" }}
                >
                  {item.value.toString().padStart(2, "0")}
                </h4>
                <p
                  className="small mb-0"
                  style={{
                    color: "rgba(255,255,255,0.65)",
                    fontSize: "0.8rem",
                    textTransform: "uppercase",
                  }}
                >
                  {item.label}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}