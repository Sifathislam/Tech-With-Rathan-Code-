export default function WaitList() {
  return (
    <div
      className=" text-center bg-danger bg-opacity-25 border border-danger"
      style={{
        borderRadius: "0.75rem",
        padding: "20px 24px",
        color: "white",
        maxWidth: "600px",
        margin: "0 auto",
        lineHeight: 1.5,
      }}
    >
      <h4
        className="fw-bold mb-2"
        style={{ fontSize: "1.25rem", letterSpacing: "0.3px" }}
      >
        Enrollment Window Closed
      </h4>
      <p
        className="mb-3"
        style={{
          color: "rgba(255,255,255,0.85)",
          fontSize: "0.95rem",
        }}
      >
        The enrollment window has been closed. Join the waitlist for the next
        batch.
      </p>
      <a
        href="https://forms.gle/5JJoJvPxrv9XnzAQ9"
        target="_blank"
        rel="noopener noreferrer"
        className="fw-semibold btn btn-danger"
      >
        Join the Waitlist
      </a>
    </div>
  );
}
