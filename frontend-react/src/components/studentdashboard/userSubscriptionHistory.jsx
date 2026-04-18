import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import axiosInstance from "../../../axiosInstance";
import spinner from "../../../public/assets/images/loading-spinner-new.gif";
import { Helmet } from "react-helmet";

export default function UserSubscriptionHistory() {
  const [history, setHistory] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // Replace with real API call
    const fetchHistory = async () => {
      try {
        setLoading(true)
        const response = await axiosInstance.get("/subscription-history");
        setHistory(response.data);
      } catch (err) {
        setError("Failed to load subscription history. Please try again.");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const getStatusBadge = (status) => {
    const baseClasses = "px-3 py-1  fw-semibold text-capitalize small";
    const statusStyles = {
      created: "text-primary border-primary",
      active: "text-success border-success",
      cancelled: "text-danger border-danger",
      expired: "text-warning border-warning",
      failed: "text-danger border-danger",
      renewed: "text-info border-info",
    };

    const className =
      baseClasses +
      " " +
      (statusStyles[status] || "text-secondary border-secondary");

    return <span className={className}>{status}</span>;
  };

  const copyTransactionId = async (transactionId) => {
    try {
      await navigator.clipboard.writeText(transactionId);
      setCopiedId(transactionId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      // console.error("Failed to copy:", err);
    }
  };

  return (
    <div className="container mb-2">
      <Helmet>
        <title>Subscription History - Tech With Rathan</title>
      </Helmet>
      <div className="row justify-content-center">
        <div
          className="card shadow-sm border-1"
          style={{ backgroundColor: "transparent" }}
        >
          <div className="card-body p-4">
            <h2 className="mb-4">Subscription History</h2>
            <hr />
            {!loading &&  history.length === 0 ? (
              <p>No subscription history found.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Plan</th>
                      <th>Method</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Transaction ID</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan="100%">
                          <div
                            className="d-flex justify-content-center align-items-center"
                            style={{ height: "200px" }} // Adjust height as needed
                          >
                            <img
                              src={spinner}
                              alt="Loading..."
                              className="spinner"
                            />
                          </div>
                        </td>
                      </tr>
                    ) : (
                      history.map((item, idx) => (
                        <tr key={item.id}>
                          <td>{idx + 1}</td>
                          <td>{item.plan_name}</td>
                          <td>{item.payment_method}</td>
                          <td>
                            {item.currency} {item.amount}
                          </td>
                          <td>{getStatusBadge(item.status)}</td>
                          <td>{formatDate(item.created_at)}</td>
                          <td className="d-flex align-items-center">
                            {item.transaction_id || "—"}
                            {item.transaction_id && (
                              <button
                                className="btn btn-sm btn-outline-light ms-2"
                                onClick={() =>
                                  copyTransactionId(item.transaction_id)
                                }
                              >
                                {copiedId === item.transaction_id ? (
                                  <Check size={16} />
                                ) : (
                                  <Copy size={16} />
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
