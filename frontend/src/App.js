import { useState, useEffect, useRef } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import axios from "axios";
import ChatInterface from "@/components/ChatInterface";
import ActionPanel from "@/components/ActionPanel";
import MemoryPanel from "@/components/MemoryPanel";
import { Toaster } from "@/components/ui/sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Home = () => {
  const [sessionId] = useState(`session_${Date.now()}`);
  const [showActions, setShowActions] = useState(false);
  const [showMemory, setShowMemory] = useState(false);

  return (
    <div className="app-container">
      <div className="floating-assistant">
        <ChatInterface sessionId={sessionId} api={API} />
      </div>
      
      <div className="side-panels">
        <button 
          className="panel-toggle"
          data-testid="toggle-actions-btn"
          onClick={() => setShowActions(!showActions)}
        >
          {showActions ? "Hide" : "Show"} Actions
        </button>
        
        <button 
          className="panel-toggle"
          data-testid="toggle-memory-btn"
          onClick={() => setShowMemory(!showMemory)}
        >
          {showMemory ? "Hide" : "Show"} Memory
        </button>
      </div>

      {showActions && (
        <div className="panel-overlay">
          <ActionPanel api={API} onClose={() => setShowActions(false)} />
        </div>
      )}

      {showMemory && (
        <div className="panel-overlay">
          <MemoryPanel api={API} onClose={() => setShowMemory(false)} />
        </div>
      )}
      
      <Toaster position="top-right" />
    </div>
  );
};

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;