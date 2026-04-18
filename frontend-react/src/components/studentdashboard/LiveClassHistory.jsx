import { CreditCard, Copy, Check } from "lucide-react";
import { useState, useEffect } from "react";
import axios from "axios";
import axiosInstance from "../../../axiosInstance";
import { Helmet } from "react-helmet";
const LiveClassOrderHistory = () => {
  const [copiedId, setCopiedId] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchOrderHistory();
  }, []);

  const fetchOrderHistory = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get('live-classes/order-history/');
      
      if (response.data.success) {
        setOrders(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch order history');
      console.error('Error fetching order history:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Mask the transaction ID (e.g., TXN-DJ•••134)
  const maskTransactionId = (id) => {
    if (!id || id.length < 8) return id;
    return `${id.slice(0, 6)}•••${id.slice(-3)}`;
  };

  if (loading) {
    return (
      <section className="container p-0">
        <div className="text-center p-5">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="container p-0">
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      </section>
    );
  }

  return (
    <section className="container p-0">
       <Helmet>
        <title>Live Classes Enroll History - Tech With Rathan</title>
      </Helmet>
      <div className="row justify-content-center">
        <div
          className="card shadow-sm border-1"
          style={{ backgroundColor: "transparent" }}
        >
          {/* Header */}
          <div className="card-body flex justify-between items-center">
            <h2 className="text-3xl font-bold">
              Live Class Order <span className="text-cyan-400">History</span>
            </h2>
            <hr />
          </div>

          {/* History Table */}
          {orders.length > 0 ? (
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th className="p-3 text-left rounded-l-lg">#</th>
                    <th className="p-3 text-left">Class Title</th>
                    <th className="p-3 text-left">Batch</th>
                    <th className="p-3 text-left">Payment</th>
                    <th className="p-3 text-left">Status</th>
                    <th className="p-3 text-left">Amount</th>
                    <th className="p-3 text-left">Date</th>
                    <th className="p-3 text-left rounded-r-lg">Transaction ID</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order, idx) => (
                    <tr
                      key={order.id}
                      className="bg-[#12161d] hover:bg-[#1a1f27] transition"
                    >
                      <td className="p-3 text-gray-400">{idx + 1}</td>
                      <td className="p-3 font-semibold">{order.class_title}</td>
                      <td className="p-3 text-gray-400">{order.batch}</td>
                      <td className="p-3 flex items-center gap-2 text-gray-300">
                        <CreditCard size={14} />
                        {order.payment_method}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            order.status === "success"
                              ? "bg-green-500/20 text-green-400"
                              : order.status === "pending"
                              ? "bg-yellow-500/20 text-yellow-300"
                              : "bg-red-500/20 text-red-400"
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="p-3 text-cyan-400 font-semibold">
                        {order.amount}
                      </td>
                      <td className="p-3 text-gray-400">{order.date}</td>

                      {/* Transaction ID */}
                      <td className="p-3 text-gray-300">
                        <div className="flex justify-between items-center w-48 bg-[#1a1f27] px-3 py-1 rounded-md border border-[#2a2f38]">
                          <span className="font-mono text-sm">
                            {maskTransactionId(order.transaction_id)}
                          </span>
                          <button
                            onClick={() =>
                              handleCopy(order.transaction_id, order.order_number)
                            }
                            className="bg-transparent hover:text-cyan-400 transition border"
                            title="Copy full Transaction ID"
                          >
                            {copiedId === order.order_number ? (
                              <Check size={16} className="text-green-400" />
                            ) : (
                              <Copy size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center p-5">
              <p className="text-gray-400">No order history found</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default LiveClassOrderHistory;