import { useEffect, useRef, useState } from "react";
import ReportUserButton from "../../components/ReportUserButton";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { FaPaperPlane } from "react-icons/fa";
import apiClient from "../../lib/apiClient";
import useAuth from "../../hooks/useAuth";
import type { Conversation, MessageItem } from "../../types";

const Messages = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeUserId, setActiveUserId] = useState<number | null>(null);
  const [activeUserName, setActiveUserName] = useState("");
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const token = localStorage.getItem("access_token");
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  // Load conversations on mount
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await apiClient.get<Conversation[]>("/messages/conversations", authHeaders);
        setConversations(res.data);
      } catch (err) {
        console.error("Failed to load conversations:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchConversations();
  }, []);

  // Handle ?to=userId&name=Name from Contact Freelancer button
  useEffect(() => {
    const toId = searchParams.get("to");
    const toName = searchParams.get("name");
    if (toId) {
      setActiveUserId(parseInt(toId));
      setActiveUserName(toName || `User #${toId}`);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Load conversation when active user changes
  useEffect(() => {
    if (!activeUserId) return;
    const fetchMessages = async () => {
      try {
        const res = await apiClient.get<MessageItem[]>(
          `/messages/conversation/${activeUserId}`,
          authHeaders
        );
        setMessages(res.data);
        // Update unread count in sidebar
        setConversations((prev) =>
          prev.map((c) => (c.user_id === activeUserId ? { ...c, unread_count: 0 } : c))
        );
      } catch (err) {
        console.error("Failed to load messages:", err);
      }
    };
    fetchMessages();
  }, [activeUserId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim() || !activeUserId) return;
    setSending(true);
    try {
      const res = await apiClient.post<MessageItem>(
        "/messages/",
        { receiver_id: activeUserId, content: newMessage.trim() },
        authHeaders
      );
      setMessages((prev) => [...prev, res.data]);
      setNewMessage("");

      // Update conversations list
      setConversations((prev) => {
        const existing = prev.find((c) => c.user_id === activeUserId);
        if (existing) {
          return prev.map((c) =>
            c.user_id === activeUserId
              ? { ...c, last_message: res.data.content, last_message_at: res.data.created_at }
              : c
          );
        }
        return [
          {
            user_id: activeUserId,
            user_name: activeUserName,
            last_message: res.data.content,
            last_message_at: res.data.created_at,
            unread_count: 0,
          },
          ...prev,
        ];
      });
    } catch (err) {
      console.error("Failed to send message:", err);
    } finally {
      setSending(false);
    }
  };

  const selectConversation = (conv: Conversation) => {
    setActiveUserId(conv.user_id);
    setActiveUserName(conv.user_name);
  };

  if (loading) return <p className="text-center mt-10 text-gray-500">Loading messages...</p>;

  return (
    <motion.div
      className="flex h-[calc(100vh-80px)] bg-white rounded-xl shadow overflow-hidden"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* Conversations sidebar */}
      <div className="w-80 border-r border-slate-200 flex flex-col shrink-0">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-800">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 && !activeUserId ? (
            <p className="text-sm text-slate-400 text-center py-8">No conversations yet</p>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.user_id}
                onClick={() => selectConversation(conv)}
                className={`w-full text-left px-5 py-3.5 border-b border-slate-100 hover:bg-slate-50 transition cursor-pointer ${
                  activeUserId === conv.user_id ? "bg-indigo-50" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm text-slate-800 truncate">{conv.user_name}</p>
                  {conv.unread_count > 0 && (
                    <span className="bg-indigo-600 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shrink-0">
                      {conv.unread_count}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 truncate mt-0.5">{conv.last_message}</p>
                {conv.last_message_at && (
                  <p className="text-[10px] text-slate-300 mt-1">
                    {new Date(conv.last_message_at).toLocaleDateString()}
                  </p>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {activeUserId ? (
          <>
            {/* Chat header */}
            <div className="px-6 py-4 border-b border-slate-200 bg-white flex items-center justify-between gap-3">
              <h3 className="font-semibold text-slate-800">{activeUserName}</h3>
              <ReportUserButton reportedUserId={activeUserId} reportedUserName={activeUserName} />
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 bg-slate-50">
              {messages.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-8">
                  No messages yet. Start the conversation!
                </p>
              )}
              {messages.map((msg) => {
                const isMe = msg.sender_id === user?.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                        isMe
                          ? "bg-indigo-600 text-white rounded-br-md"
                          : "bg-white text-slate-800 border border-slate-200 rounded-bl-md"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                      {msg.created_at && (
                        <p
                          className={`text-[10px] mt-1 ${
                            isMe ? "text-indigo-200" : "text-slate-400"
                          }`}
                        >
                          {new Date(msg.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="px-6 py-4 border-t border-slate-200 bg-white">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300"
                />
                <button
                  onClick={handleSend}
                  disabled={sending || !newMessage.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  <FaPaperPlane size={14} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-400">
            <p className="text-sm">Select a conversation or contact a freelancer to start messaging</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default Messages;
