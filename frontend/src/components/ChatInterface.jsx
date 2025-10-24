import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import ConfirmationModal from "./ConfirmationModal";

const ChatInterface = ({ sessionId, api }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const scrollRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    // Prefer scrolling the endRef element into view for better compatibility
    if (endRef && endRef.current) {
      try { endRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch(e) { /* ignore */ }
      return;
    }
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const loadHistory = async () => {
    try {
      const response = await axios.get(`${api}/chat/history`, {
        params: { session_id: sessionId }
      });
      setMessages(response.data.messages || []);
    } catch (error) {
      console.error("Failed to load history", error);
    }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = { role: "user", content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await axios.post(`${api}/chat/send`, {
        text: input,
        session_id: sessionId,
        context: {}
      });

      const assistantMessage = {
        role: "assistant",
        content: response.data.response
      };
      setMessages(prev => [...prev, assistantMessage]);

      // Check if confirmation needed
      if (response.data.requires_confirmation && response.data.plan) {
        setPendingAction({
          task_id: response.data.task_id,
          plan: response.data.plan
        });
      }
    } catch (error) {
      toast.error("Failed to send message");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="chat-interface">
      <div className="chat-header">
        <div className="header-content">
          <Sparkles className="header-icon" size={24} />
          <div>
            <h2 className="header-title">Jhaji.ai</h2>
            <p className="header-subtitle">Your AI Copilot</p>
          </div>
        </div>
      </div>

      <ScrollArea className="chat-messages" ref={scrollRef}>
        <div className="messages-container">
          {messages.length === 0 ? (
            <div className="empty-state">
              <Sparkles size={48} className="empty-icon" />
              <p className="empty-text">Start a conversation with Jhaji</p>
              <p className="empty-subtext">I can help you search the web, manage files, and more</p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={idx}
                className={`message ${msg.role}`}
                data-testid={`message-${msg.role}-${idx}`}
              >
                <div className="message-content">
                  {msg.content}
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="message assistant">
              <div className="message-content loading">
                <Loader2 className="spinner" size={16} />
                Thinking...
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </ScrollArea>

      <div className="chat-input-container">
        <Input
          data-testid="chat-input"
          placeholder="Ask Jhaji anything..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          disabled={loading}
          className="chat-input"
        />
        <Button
          data-testid="send-message-btn"
          onClick={sendMessage}
          disabled={loading || !input.trim()}
          className="send-button"
        >
          <Send size={18} />
        </Button>
      </div>

      {pendingAction && (
        <ConfirmationModal
          api={api}
          plan={pendingAction.plan}
          taskId={pendingAction.task_id}
          onClose={() => setPendingAction(null)}
        />
      )}

      <style jsx>{`
        .chat-interface {
          display: flex;
          flex-direction: column;
          height: 100%;
        }

        .chat-header {
          padding: 1.5rem;
          border-bottom: 1px solid rgba(0, 150, 136, 0.1);
        }

        .header-content {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .header-icon {
          color: #00897b;
        }

        .header-title {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.5rem;
          font-weight: 700;
          color: #00695c;
          margin: 0;
        }

        .header-subtitle {
          font-size: 0.85rem;
          color: #00897b;
          margin: 0;
        }

        .chat-messages {
          flex: 1;
          padding: 1.5rem;
          overflow-y: auto;
        }

        .messages-container {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 300px;
          text-align: center;
        }

        .empty-icon {
          color: #80cbc4;
          margin-bottom: 1rem;
        }

        .empty-text {
          font-size: 1.1rem;
          font-weight: 600;
          color: #00695c;
          margin-bottom: 0.5rem;
        }

        .empty-subtext {
          font-size: 0.9rem;
          color: #00897b;
        }

        .message {
          display: flex;
          margin-bottom: 0.75rem;
        }

        .message.user {
          justify-content: flex-end;
        }

        .message.assistant {
          justify-content: flex-start;
        }

        .message-content {
          max-width: 80%;
          padding: 0.875rem 1.125rem;
          border-radius: 16px;
          font-size: 0.95rem;
          line-height: 1.5;
          word-wrap: break-word;
        }

        .message.user .message-content {
          background: linear-gradient(135deg, #00897b 0%, #00695c 100%);
          color: white;
          border-bottom-right-radius: 4px;
        }

        .message.assistant .message-content {
          background: rgba(0, 150, 136, 0.08);
          color: #00695c;
          border-bottom-left-radius: 4px;
        }

        .message-content.loading {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .spinner {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .chat-input-container {
          padding: 1.5rem;
          border-top: 1px solid rgba(0, 150, 136, 0.1);
          display: flex;
          gap: 0.75rem;
        }

        .chat-input {
          flex: 1;
          border-radius: 12px;
          border: 1px solid rgba(0, 150, 136, 0.2);
          padding: 0.75rem 1rem;
          font-size: 0.95rem;
        }

        .chat-input:focus {
          outline: none;
          border-color: #00897b;
          box-shadow: 0 0 0 3px rgba(0, 150, 136, 0.1);
        }

        .send-button {
          border-radius: 12px;
          background: linear-gradient(135deg, #00897b 0%, #00695c 100%);
          color: white;
          padding: 0.75rem 1.25rem;
          border: none;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .send-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 16px rgba(0, 150, 136, 0.3);
        }

        .send-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default ChatInterface;