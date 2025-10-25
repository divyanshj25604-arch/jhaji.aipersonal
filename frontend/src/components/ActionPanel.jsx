import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { X, Clock, CheckCircle, XCircle, History } from "lucide-react";
import { toast } from "sonner";

const ActionPanel = ({ api, onClose }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${api}/actions/logs`);
      setLogs(response.data.logs || []);
    } catch (error) {
      toast.error("Failed to load action logs");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (result) => {
    switch (result) {
      case "success":
        return <CheckCircle size={18} className="status-icon success" />;
      case "failed":
        return <XCircle size={18} className="status-icon failed" />;
      default:
        return <Clock size={18} className="status-icon pending" />;
    }
  };

  return (
    <div className="action-panel">
      <div className="panel-header">
        <div className="header-content">
          <History size={24} />
          <h2 className="panel-title">Action History</h2>
        </div>
        <Button
          data-testid="close-actions-panel-btn"
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="close-btn"
        >
          <X size={20} />
        </Button>
      </div>

      <ScrollArea className="panel-content">
        {loading ? (
          <div className="loading-state">Loading actions...</div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <History size={48} className="empty-icon" />
            <p>No actions yet</p>
          </div>
        ) : (
          <div className="logs-list">
            {logs.map((log, idx) => (
              <div key={idx} className="log-item" data-testid={`action-log-${idx}`}>
                <div className="log-header">
                  {getStatusIcon(log.result)}
                  <span className="log-type">{log.type}</span>
                  <span className="log-time">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <div className="log-params">
                  {Object.entries(log.params || {}).map(([key, value]) => (
                    <div key={key} className="param-item">
                      <span className="param-key">{key}:</span>
                      <span className="param-value">{String(value)}</span>
                    </div>
                  ))}
                </div>
                {log.output && (
                  <div className="log-output">
                    <details>
                      <summary>View Output</summary>
                      <pre>{log.output}</pre>
                    </details>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      <style jsx>{`
        .action-panel {
          height: 100vh;
          display: flex;
          flex-direction: column;
        }

        .panel-header {
          padding: 1.5rem;
          border-bottom: 1px solid rgba(0, 150, 136, 0.1);
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .header-content {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          color: #00695c;
        }

        .panel-title {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.5rem;
          font-weight: 700;
          color: #00695c;
          margin: 0;
        }

        .close-btn {
          border-radius: 8px;
        }

        .panel-content {
          flex: 1;
          padding: 1.5rem;
        }

        .loading-state,
        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          color: #00897b;
        }

        .empty-icon {
          color: #80cbc4;
          margin-bottom: 1rem;
        }

        .logs-list {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .log-item {
          background: rgba(0, 150, 136, 0.05);
          border-radius: 12px;
          padding: 1rem;
          border-left: 3px solid #00897b;
        }

        .log-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 0.75rem;
        }

        .status-icon.success {
          color: #4caf50;
        }

        .status-icon.failed {
          color: #f44336;
        }

        .status-icon.pending {
          color: #ff9800;
        }

        .log-type {
          font-weight: 600;
          color: #00695c;
          flex: 1;
        }

        .log-time {
          font-size: 0.8rem;
          color: #00897b;
        }

        .log-params {
          display: flex;
          flex-direction: column;
          gap: 0.375rem;
          font-size: 0.875rem;
        }

        .param-item {
          display: flex;
          gap: 0.5rem;
        }

        .param-key {
          color: #00897b;
          font-weight: 500;
        }

        .param-value {
          color: #00695c;
        }

        .log-output {
          margin-top: 0.75rem;
        }

        .log-output details {
          cursor: pointer;
        }

        .log-output summary {
          color: #00897b;
          font-size: 0.875rem;
          font-weight: 500;
          padding: 0.5rem;
          background: rgba(0, 150, 136, 0.08);
          border-radius: 6px;
        }

        .log-output pre {
          margin-top: 0.5rem;
          padding: 0.75rem;
          background: rgba(0, 0, 0, 0.05);
          border-radius: 6px;
          font-size: 0.8rem;
          overflow-x: auto;
          white-space: pre-wrap;
        }
      `}</style>
    </div>
  );
};

export default ActionPanel;