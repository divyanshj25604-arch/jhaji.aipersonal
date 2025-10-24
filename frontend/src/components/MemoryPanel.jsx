import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { X, Brain, Search, Plus } from "lucide-react";
import { toast } from "sonner";

const MemoryPanel = ({ api, onClose }) => {
  const [memories, setMemories] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [newMemory, setNewMemory] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Initially empty, user can search
  }, []);

  const searchMemories = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    try {
      const response = await axios.get(`${api}/memory/search`, {
        params: { query: searchQuery }
      });
      setMemories(response.data.memories || []);
    } catch (error) {
      toast.error("Failed to search memories");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const addMemory = async () => {
    if (!newMemory.trim()) return;

    try {
      await axios.post(`${api}/memory/store`, {
        type: "memory",
        text: newMemory,
        metadata: {}
      });
      toast.success("Memory stored");
      setNewMemory("");
    } catch (error) {
      toast.error("Failed to store memory");
      console.error(error);
    }
  };

  return (
    <div className="memory-panel">
      <div className="panel-header">
        <div className="header-content">
          <Brain size={24} />
          <h2 className="panel-title">Memory Bank</h2>
        </div>
        <Button
          data-testid="close-memory-panel-btn"
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="close-btn"
        >
          <X size={20} />
        </Button>
      </div>

      <div className="panel-content">
        <div className="search-section">
          <div className="search-bar">
            <Input
              data-testid="memory-search-input"
              placeholder="Search memories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && searchMemories()}
              className="search-input"
            />
            <Button
              data-testid="search-memory-btn"
              onClick={searchMemories}
              disabled={loading}
              className="search-btn"
            >
              <Search size={18} />
            </Button>
          </div>
        </div>

        <div className="add-section">
          <div className="add-bar">
            <Input
              data-testid="new-memory-input"
              placeholder="Add a new memory..."
              value={newMemory}
              onChange={(e) => setNewMemory(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addMemory()}
              className="add-input"
            />
            <Button
              data-testid="add-memory-btn"
              onClick={addMemory}
              className="add-btn"
            >
              <Plus size={18} />
            </Button>
          </div>
        </div>

        <ScrollArea className="memories-list">
          {loading ? (
            <div className="loading-state">Searching...</div>
          ) : memories.length === 0 ? (
            <div className="empty-state">
              <Brain size={48} className="empty-icon" />
              <p>No memories found</p>
              <p className="empty-subtext">Search or add new memories</p>
            </div>
          ) : (
            <div className="memory-items">
              {memories.map((mem, idx) => (
                <div key={idx} className="memory-item" data-testid={`memory-item-${idx}`}>
                  <div className="memory-type">{mem.type}</div>
                  <p className="memory-text">{mem.text}</p>
                  <div className="memory-meta">
                    {mem.timestamp && (
                      <span className="memory-time">
                        {new Date(mem.timestamp).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      <style jsx>{`
        .memory-panel {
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
          display: flex;
          flex-direction: column;
          padding: 1.5rem;
          gap: 1rem;
        }

        .search-section,
        .add-section {
          width: 100%;
        }

        .search-bar,
        .add-bar {
          display: flex;
          gap: 0.5rem;
        }

        .search-input,
        .add-input {
          flex: 1;
          border-radius: 10px;
          border: 1px solid rgba(0, 150, 136, 0.2);
        }

        .search-btn,
        .add-btn {
          border-radius: 10px;
          background: linear-gradient(135deg, #00897b 0%, #00695c 100%);
          color: white;
        }

        .memories-list {
          flex: 1;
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

        .empty-subtext {
          font-size: 0.875rem;
          color: #80cbc4;
        }

        .memory-items {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .memory-item {
          background: rgba(0, 150, 136, 0.05);
          border-radius: 12px;
          padding: 1rem;
          border-left: 3px solid #00897b;
        }

        .memory-type {
          display: inline-block;
          font-size: 0.75rem;
          font-weight: 600;
          color: #00897b;
          background: rgba(0, 150, 136, 0.15);
          padding: 0.25rem 0.625rem;
          border-radius: 6px;
          margin-bottom: 0.75rem;
          text-transform: uppercase;
        }

        .memory-text {
          color: #00695c;
          font-size: 0.95rem;
          line-height: 1.5;
          margin-bottom: 0.5rem;
        }

        .memory-meta {
          display: flex;
          justify-content: flex-end;
        }

        .memory-time {
          font-size: 0.8rem;
          color: #80cbc4;
        }
      `}</style>
    </div>
  );
};

export default MemoryPanel;