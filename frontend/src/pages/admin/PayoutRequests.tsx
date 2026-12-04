import { useEffect, useState } from "react";
import { FaCheck, FaTimes } from "react-icons/fa";
import apiClient from "../../lib/apiClient";
import Swal from "sweetalert2";

interface PayoutRequest {
  id: number;
  wallet_id: number;
  amount: number;
  transaction_type: string;
  description: string | null;
  reference_id: string | null;
  created_at: string | null;
  user_name?: string;
  status: "Pending" | "Approved" | "Declined";
}

const PayoutRequests = () => {
  const [requests, setRequests] = useState<PayoutRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPayouts = async () => {
      try {
        const token = localStorage.getItem("access_token");
        const res = await apiClient.get<Array<{
          id: number;
          wallet_id: number;
          amount: number;
          transaction_type: string;
          description: string | null;
          reference_id: string | null;
          created_at: string | null;
        }>("/wallet/transactions", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const withdrawals: PayoutRequest[] = res.data
          .filter((t) => t.transaction_type === "withdrawal")
          .map((t) => ({
            ...t,
            status: "Approved" as const,
          }));
        setRequests(withdrawals);
      } catch {
        console.error("Failed to load payout requests");
      } finally {
        setLoading(false);
      }
    };
    fetchPayouts();
  }, []);

  const handleStatusChange = (id: number, status: PayoutRequest["status"]) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    Swal.fire({ icon: "success", title: `Payout ${status}`, timer: 1500, showConfirmButton: false });
  };

  if (loading) return <p className="text-center mt-10 text-gray-500">Loading payout requests...</p>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h2 className="text-2xl font-bold text-indigo-600 mb-6">Payout Requests</h2>

      {requests.length === 0 ? (
        <div className="bg-white rounded-xl shadow p-10 text-center text-gray-500">
          No payout requests found.
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl shadow">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y text-gray-700">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-blue-50 transition">
                  <td className="px-4 py-3 font-medium">#{req.id}</td>
                  <td className="px-4 py-3">৳{Math.abs(req.amount).toFixed(2)}</td>
                  <td className="px-4 py-3">{req.description ?? "—"}</td>
                  <td className="px-4 py-3">
                    {req.created_at ? new Date(req.created_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        req.status === "Approved"
                          ? "bg-green-100 text-green-700"
                          : req.status === "Declined"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 flex gap-2">
                    {req.status === "Pending" ? (
                      <>
                        <button
                          onClick={() => handleStatusChange(req.id, "Approved")}
                          className="text-green-600 hover:text-green-800 flex items-center gap-1 text-sm cursor-pointer hover:underline"
                        >
                          <FaCheck /> Approve
                        </button>
                        <button
                          onClick={() => handleStatusChange(req.id, "Declined")}
                          className="text-red-600 hover:text-red-800 flex items-center gap-1 text-sm cursor-pointer hover:underline"
                        >
                          <FaTimes /> Decline
                        </button>
                      </>
                    ) : (
                      <span className="text-gray-400 italic text-sm">No action</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PayoutRequests;
