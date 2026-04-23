import React, { useState, useRef, useEffect } from 'react';
import { queryChatbot } from '../api/api';
import './ChatBot.css';

const suggestions = [
  "Which delivery had the most temperature breaches?",
  "What is the average temperature across all deliveries?",
  "Show me deliveries with overspeed events",
  "Which delivery had the most light exposure events?",
  "What was the highest smoke reading?",
];

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hello! I'm PharmaDash AI. I can help you analyze your pharmaceutical delivery data. Ask me anything about temperatures, alerts, delivery performance, or trends.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const question = text || input.trim();
    if (!question) return;

    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setInput('');
    setLoading(true);

    try {
      const res = await queryChatbot(question);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.data.answer },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Sorry, I encountered an error. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* Floating button */}
      <button className={`chatbot-fab ${open ? 'open' : ''}`} onClick={() => setOpen(!open)}>
        {open ? '✕' : '◈'}
        {!open && <span className="fab-label">AI Assistant</span>}
      </button>

      {/* Chat window */}
      {open && (
        <div className="chatbot-window">
          <div className="chatbot-header">
            <div className="chatbot-header-info">
              <div className="chatbot-avatar">◈</div>
              <div>
                <div className="chatbot-name">PharmaDash AI</div>
                <div className="chatbot-status">
                  <span className="live-dot"></span> Powered by Gemini
                </div>
              </div>
            </div>
            <button className="chatbot-close" onClick={() => setOpen(false)}>✕</button>
          </div>

          <div className="chatbot-messages">
            {messages.map((msg, idx) => (
              <div key={idx} className={`chat-message ${msg.role}`}>
                {msg.role === 'assistant' && (
                  <div className="msg-avatar">◈</div>
                )}
                <div className="msg-bubble">{msg.text}</div>
              </div>
            ))}
            {loading && (
              <div className="chat-message assistant">
                <div className="msg-avatar">◈</div>
                <div className="msg-bubble typing">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions */}
          {messages.length <= 1 && (
            <div className="chatbot-suggestions">
              <p className="suggestions-label">Try asking:</p>
              <div className="suggestions-list">
                {suggestions.map((s, i) => (
                  <button key={i} className="suggestion-chip" onClick={() => sendMessage(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="chatbot-input-area">
            <textarea
              className="chatbot-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about deliveries, alerts, trends..."
              rows={2}
            />
            <button
              className="chatbot-send"
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
}
