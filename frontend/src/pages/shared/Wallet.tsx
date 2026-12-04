import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { FaWallet, FaArrowUp, FaArrowDown, FaHistory } from "react-icons/fa";
import apiClient, { isAxiosError } from "../../lib/apiClient";
import Swal from "sweetalert2";
import useAuth from "../../hooks/useAuth";
import type { WalletData, WalletTransaction } from "../../types";

const Wallet = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [depositAmount, setDepositAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawMethod, setWithdrawMethod] = useState("bKash");
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("access_token");
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  // Handle deposit result from SSLCommerz redirect
  useEffect(() => {
    const depositResult = searchParams.get("deposit");
    if (depositResult) {
      // Clear the query param so refreshing doesn't re-trigger
      setSearchParams({}, { replace: true });
      if (depositResult === "success") {
        Swal.fire({ icon: "success", title: "Deposit Successful!", text: "Your wallet has been topped up.", timer: 3000, showConfirmButton: false });
      } else if (depositResult === "failed") {
        Swal.fire({ icon: "error", title: "Deposit Failed", text: "The payment could not be completed. Please try again." });
      } else if (depositResult === "cancelled") {
        Swal.fire({ icon: "info", title: "Deposit Cancelled", text: "You cancelled the payment. No money was charged." });
      }
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const fetchWallet = async () => {
      try {
        const [walletRes, txnRes] = await Promise.all([
          apiClient.get<WalletData>("/wallet/", authHeaders),
          apiClient.get<WalletTransaction[]>("/wallet/transactions", authHeaders),
        ]);
        setWallet(walletRes.data);
        setTransactions(txnRes.data);
      } catch (err) {
        console.error("Failed to load wallet:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchWallet();
  }, []);

  const handleDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (!amount || amount < 10) {
      Swal.fire({ icon: "warning", title: "Invalid Amount", text: "Please enter at least 10 BDT." });
      return;
    }
    try {
      const res = await apiClient.post<{ gateway_url: string }>(
        "/wallet/deposit/init",
        { amount },
        authHeaders
      );
      window.location.href = res.data.gateway_url;
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : "Failed to initiate deposit.";
      Swal.fire({ icon: "error", title: "Deposit Failed", text: message });
    }
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount <= 0) {
      Swal.fire({ icon: "warning", title: "Invalid Amount", text: "Please enter a valid amount." });
      return;
    }
    if (wallet && amount > wallet.balance) {
      Swal.fire({ icon: "warning", title: "Insufficient Balance", text: "You do not have enough balance." });
      return;
    }
    try {
      const res = await apiClient.post<{ detail: string; new_balance: number }>(
        "/wallet/withdraw",
        { amount, method: withdrawMethod },
        authHeaders
      );
      setWallet((prev) => (prev ? { ...prev, balance: res.data.new_balance } : prev));
      setWithdrawAmount("");
      Swal.fire({ icon: "success", title: "Withdrawal Submitted", text: res.data.detail, timer: 2000, showConfirmButton: false });
      // Refresh transactions
      const txnRes = await apiClient.get<WalletTransaction[]>("/wallet/transactions", authHeaders);
      setTransactions(txnRes.data);
    } catch (err) {
      const message =
        isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : "Withdrawal failed.";
      Swal.fire({ icon: "error", title: "Withdrawal Failed", text: message });
    }
  };

  if (loading) return <p className="text-center mt-10 text-gray-500">Loading wallet...</p>;

  return (
    <motion.div
      className="max-w-4xl mx-auto space-y-8"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <h2 className="text-2xl font-bold text-indigo-600">My Wallet</h2>

      {/* Balance Card */}
      <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 text-white rounded-xl p-8 shadow-lg">
        <div className="flex items-center gap-3 mb-2">
          <FaWallet className="text-2xl" />
          <span className="text-sm opacity-80">Available Balance</span>
        </div>
        <p className="text-4xl font-extrabold">৳{wallet?.balance.toFixed(2) ?? "0.00"}</p>
        <p className="text-xs opacity-60 mt-1">{user?.name}&apos;s wallet</p>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Deposit — buyers and admins only */}
        {user?.role !== "freelancer" && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <FaArrowDown className="text-green-500" /> Deposit Funds
          </h3>
          <p className="text-xs text-gray-500 mb-3">Add money via SSLCommerz (min. 10 BDT)</p>
          <input
            type="number"
            value={depositAmount}
            onChange={(e) => setDepositAmount(e.target.value)}
            placeholder="Enter amount (BDT)"
            min="10"
            className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-3"
          />
          <button
            onClick={handleDeposit}
            className="w-full bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-lg font-semibold cursor-pointer transition-all"
          >
            Deposit via SSLCommerz
          </button>
        </div>
        )}

        {/* Withdraw — freelancers and admins */}
        {user?.role !== "buyer" && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <FaArrowUp className="text-red-500" /> Withdraw Funds
          </h3>
          <p className="text-xs text-gray-500 mb-3">Withdraw to your preferred method</p>
          <input
            type="number"
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            placeholder="Enter amount"
            min="1"
            className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-3"
          />
          <select
            value={withdrawMethod}
            onChange={(e) => setWithdrawMethod(e.target.value)}
            className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-3"
          >
            <option value="bKash">bKash</option>
            <option value="Nagad">Nagad</option>
            <option value="Bank Transfer">Bank Transfer</option>
          </select>
          <button
            onClick={handleWithdraw}
            className="w-full bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-lg font-semibold cursor-pointer transition-all"
          >
            Request Withdrawal
          </button>
        </div>
        )}

        {/* Info box for freelancers */}
        {user?.role === "freelancer" && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <FaArrowDown className="text-indigo-500" /> How You Earn
          </h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            Your wallet is credited automatically when a buyer accepts your proposal and pays for the project.
            You can then withdraw your earnings using the methods above.
          </p>
        </div>
        )}

        {/* Info box for buyers */}
        {user?.role === "buyer" && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <FaArrowUp className="text-indigo-500" /> How Payments Work
          </h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            Deposit funds into your wallet, then when you accept a freelancer's proposal,
            the bid amount is automatically deducted and paid to the freelancer.
          </p>
        </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="bg-white rounded-xl shadow p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <FaHistory className="text-indigo-500" /> Transaction History
        </h3>
        {transactions.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-4">No transactions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
                <tr>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {transactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold capitalize ${
                          txn.transaction_type === "deposit"
                            ? "bg-green-100 text-green-700"
                            : txn.transaction_type === "earning"
                            ? "bg-blue-100 text-blue-700"
                            : txn.transaction_type === "payment"
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {txn.transaction_type}
                      </span>
                    </td>
                    <td className={`px-4 py-3 font-medium ${txn.amount >= 0 ? "text-green-600" : "text-red-600"}`}>
                      {txn.amount >= 0 ? "+" : ""}৳{Math.abs(txn.amount).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{txn.description ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {txn.created_at ? new Date(txn.created_at).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default Wallet;
