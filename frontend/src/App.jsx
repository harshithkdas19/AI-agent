import { useState, useRef, useEffect } from "react";

const API_BASE = "http://localhost:8000";

// ── Icons ─────────────────────────────────────────────────────────────────────
const SendIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
  </svg>
);

const BotIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7H4a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2M7 16a2 2 0 0 0 2 2 2 2 0 0 0 2-2 2 2 0 0 0-2-2 2 2 0 0 0-2 2m8 0a2 2 0 0 0 2 2 2 2 0 0 0 2-2 2 2 0 0 0-2-2 2 2 0 0 0-2 2z"/>
  </svg>
);

const UserIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
  </svg>
);

const ChevronIcon = ({ open }) => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);

const NewChatIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 5v14M5 12h14"/>
  </svg>
);

// ── Markdown-like renderer ────────────────────────────────────────────────────
function renderText(text) {
  if (!text) return "";
  return text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`(.*?)`/g, "<code>$1</code>")
    .replace(/\n/g, "<br/>");
}

// ── Step Card ─────────────────────────────────────────────────────────────────
function StepCard({ step }) {
  const [open, setOpen] = useState(false);

  const config = {
    thinking: { label: "Thinking", color: "#8b5cf6", bg: "rgba(139,92,246,0.08)", border: "rgba(139,92,246,0.2)", icon: "🤔" },
    tool_call: { label: "Tool Used", color: "#f59e0b", bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.2)", icon: "🔧" },
    tool_result: { label: "Tool Result", color: "#10b981", bg: "rgba(16,185,129,0.08)", border: "rgba(16,185,129,0.2)", icon: "📊" },
    error: { label: "Error", color: "#ef4444", bg: "rgba(239,68,68,0.08)", border: "rgba(239,68,68,0.2)", icon: "❌" },
  };

  const c = config[step.type] || config.thinking;

  return (
    <div style={{ border: `1px solid ${c.border}`, borderRadius: 10, marginBottom: 6, overflow: "hidden", background: c.bg }}>
      <div
        onClick={() => setOpen(!open)}
        style={{ padding: "8px 12px", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}
      >
        <span>{c.icon}</span>
        <span style={{ fontSize: 12, fontWeight: 600, color: c.color, flex: 1 }}>{c.label}</span>
        {step.tool && <span style={{ fontSize: 11, color: "#6b7280", background: "rgba(255,255,255,0.05)", padding: "1px 6px", borderRadius: 4 }}>{step.tool}</span>}
        <ChevronIcon open={open} />
      </div>
      {open && (
        <div style={{ padding: "0 12px 10px", fontSize: 12, color: "#9ca3af", lineHeight: 1.6, borderTop: `1px solid ${c.border}`, paddingTop: 8 }}
          dangerouslySetInnerHTML={{ __html: renderText(step.content) }}
        />
      )}
    </div>
  );
}

// ── Message ───────────────────────────────────────────────────────────────────
function Message({ msg }) {
  const isUser = msg.role === "user";
  const [showSteps, setShowSteps] = useState(false);
  const hasSteps = msg.steps && msg.steps.filter(s => s.type !== "answer").length > 0;
  const stepCount = msg.steps ? msg.steps.filter(s => s.type !== "answer").length : 0;

  return (
    <div style={{
      display: "flex", gap: 12, padding: "20px 0",
      flexDirection: isUser ? "row-reverse" : "row",
      maxWidth: "100%",
    }}>
      {/* Avatar */}
      <div style={{
        width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: isUser ? "linear-gradient(135deg,#7c6af7,#a855f7)" : "#1e293b",
        border: isUser ? "none" : "1px solid rgba(255,255,255,0.1)",
        color: "white", fontSize: 13,
      }}>
        {isUser ? <UserIcon /> : <BotIcon />}
      </div>

      {/* Content */}
      <div style={{ flex: 1, maxWidth: "85%" }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", marginBottom: 6 }}>
          {isUser ? "You" : "AI Agent"}
        </div>

        {/* Steps toggle */}
        {!isUser && hasSteps && (
          <div
            onClick={() => setShowSteps(!showSteps)}
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              fontSize: 12, color: "#8b5cf6", cursor: "pointer",
              background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.2)",
              padding: "4px 10px", borderRadius: 20, marginBottom: 10,
              userSelect: "none",
            }}
          >
            <span>{showSteps ? "▼" : "▶"}</span>
            {showSteps ? "Hide" : "Show"} thinking steps ({stepCount})
          </div>
        )}

        {/* Steps */}
        {!isUser && showSteps && msg.steps && (
          <div style={{ marginBottom: 10 }}>
            {msg.steps.filter(s => s.type !== "answer").map((step, i) => (
              <StepCard key={i} step={step} />
            ))}
          </div>
        )}

        {/* Message bubble */}
        <div style={{
          background: isUser ? "linear-gradient(135deg,#7c6af7,#a855f7)" : "transparent",
          color: isUser ? "white" : "#e2e8f0",
          padding: isUser ? "12px 16px" : "0",
          borderRadius: isUser ? 16 : 0,
          fontSize: 14, lineHeight: 1.7,
        }}
          dangerouslySetInnerHTML={{ __html: renderText(msg.content) }}
        />
      </div>
    </div>
  );
}

// ── Typing indicator ──────────────────────────────────────────────────────────
function TypingIndicator({ currentStep }) {
  return (
    <div style={{ display: "flex", gap: 12, padding: "20px 0" }}>
      <div style={{
        width: 32, height: 32, borderRadius: "50%",
        background: "#1e293b", border: "1px solid rgba(255,255,255,0.1)",
        display: "flex", alignItems: "center", justifyContent: "center", color: "white", flexShrink: 0,
      }}>
        <BotIcon />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", marginBottom: 6 }}>AI Agent</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#8b5cf6", fontSize: 13 }}>
          <div style={{ display: "flex", gap: 4 }}>
            {[0,1,2].map(i => (
              <div key={i} style={{
                width: 6, height: 6, borderRadius: "50%", background: "#8b5cf6",
                animation: "pulse 1.2s infinite", animationDelay: `${i * 0.2}s`,
              }} />
            ))}
          </div>
          <span>{currentStep || "Thinking..."}</span>
        </div>
      </div>
    </div>
  );
}

// ── Suggested prompts ─────────────────────────────────────────────────────────
const SUGGESTIONS = [
  "Search the web for latest AI news in 2026",
  "What is quantum computing? Search Wikipedia",
  "Search for the best programming languages in 2026",
  "Write a summary about React.js and save it to a file",
];

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState("");
  const [conversations, setConversations] = useState([{ id: 1, title: "New Chat", messages: [] }]);
  const [activeConv, setActiveConv] = useState(1);
  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + "px";
    }
  }, [input]);

  async function sendMessage(query) {
    const q = (query || input).trim();
    if (!q || loading) return;
    setInput("");

    const history = messages.map(m => ({ role: m.role, content: m.content }));
    const userMsg = { role: "user", content: q };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setCurrentStep("Analyzing your request...");

    try {
      setCurrentStep("Running agent...");
      const res = await fetch(`${API_BASE}/agent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, history }),
      });
      const data = await res.json();

      // Show live steps
      if (data.steps) {
        for (const step of data.steps) {
          if (step.type === "tool_call") setCurrentStep(`Using ${step.tool}...`);
          else if (step.type === "thinking") setCurrentStep("Thinking...");
        }
      }

      setMessages(prev => [...prev, {
        role: "assistant",
        content: data.answer || "I couldn't generate a response.",
        steps: data.steps || [],
      }]);

      // Update conversation title from first message
      if (messages.length === 0) {
        setConversations(prev => prev.map(c =>
          c.id === activeConv ? { ...c, title: q.slice(0, 30) + (q.length > 30 ? "..." : "") } : c
        ));
      }
    } catch (e) {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: `⚠ Connection error: ${e.message}. Make sure the backend is running on port 8000.`,
        steps: [],
      }]);
    } finally {
      setLoading(false);
      setCurrentStep("");
    }
  }

  function newChat() {
    const id = Date.now();
    setConversations(prev => [...prev, { id, title: "New Chat", messages: [] }]);
    setActiveConv(id);
    setMessages([]);
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  }

  const isEmpty = messages.length === 0;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Inter', sans-serif; background: #0f1117; color: #e2e8f0; height: 100vh; overflow: hidden; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
        @keyframes pulse { 0%, 100% { opacity: 0.4; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1); } }
      `}</style>

      <div style={{ display: "flex", height: "100vh" }}>

        {/* ── Sidebar ── */}
        <div style={{
          width: 260, flexShrink: 0,
          background: "#111827",
          borderRight: "1px solid rgba(255,255,255,0.06)",
          display: "flex", flexDirection: "column",
          padding: "12px 8px",
        }}>
          {/* New Chat button */}
          <button onClick={newChat} style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "10px 12px", borderRadius: 8,
            background: "transparent", border: "1px solid rgba(255,255,255,0.1)",
            color: "#e2e8f0", cursor: "pointer", fontSize: 13, fontWeight: 500,
            marginBottom: 16, width: "100%",
            transition: "background 0.15s",
          }}
            onMouseEnter={e => e.target.style.background = "rgba(255,255,255,0.05)"}
            onMouseLeave={e => e.target.style.background = "transparent"}
          >
            <NewChatIcon /> New Chat
          </button>

          {/* Conversations */}
          <div style={{ fontSize: 10, fontWeight: 600, color: "#4b5563", letterSpacing: "0.8px", textTransform: "uppercase", padding: "0 4px", marginBottom: 6 }}>
            Recent
          </div>
          {conversations.map(conv => (
            <div key={conv.id} onClick={() => { setActiveConv(conv.id); setMessages(conv.messages || []); }}
              style={{
                padding: "9px 12px", borderRadius: 8, cursor: "pointer",
                background: activeConv === conv.id ? "rgba(139,92,246,0.15)" : "transparent",
                color: activeConv === conv.id ? "#a78bfa" : "#9ca3af",
                fontSize: 13, marginBottom: 2,
                transition: "all 0.15s",
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              }}
            >
              {conv.title}
            </div>
          ))}

          {/* Tools section */}
          <div style={{ marginTop: "auto", padding: "12px 4px 4px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontSize: 10, fontWeight: 600, color: "#4b5563", letterSpacing: "0.8px", textTransform: "uppercase", marginBottom: 8 }}>
              Available Tools
            </div>
            {[
              { icon: "🌐", name: "Web Search" },
              { icon: "📖", name: "Wikipedia" },
              { icon: "📂", name: "Read Files" },
              { icon: "💾", name: "Write Files" },
              { icon: "📋", name: "List Files" },
            ].map(tool => (
              <div key={tool.name} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 4px", fontSize: 12, color: "#6b7280" }}>
                <span>{tool.icon}</span> {tool.name}
              </div>
            ))}
          </div>
        </div>

        {/* ── Main ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Header */}
          <div style={{
            padding: "14px 24px",
            borderBottom: "1px solid rgba(255,255,255,0.06)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            background: "#0f1117",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 28, height: 28, borderRadius: 8,
                background: "linear-gradient(135deg,#7c6af7,#a855f7)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 14,
              }}>🤖</div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>AI Agent</div>
                <div style={{ fontSize: 11, color: "#6b7280" }}>Powered by Gemini • LangChain</div>
              </div>
            </div>
            <div style={{
              fontSize: 11, padding: "3px 10px", borderRadius: 20,
              background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)",
              color: "#34d399",
            }}>
              ● Online
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: "auto", padding: "0 max(24px, calc(50% - 380px))" }}>
            {isEmpty ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 32 }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 40, marginBottom: 16 }}>🤖</div>
                  <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 8 }}>How can I help you?</h1>
                  <p style={{ color: "#6b7280", fontSize: 14 }}>I can search the web, look up Wikipedia, and manage files.</p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, width: "100%", maxWidth: 560 }}>
                  {SUGGESTIONS.map((s, i) => (
                    <div key={i} onClick={() => sendMessage(s)} style={{
                      padding: "14px 16px", borderRadius: 12,
                      background: "#1e293b", border: "1px solid rgba(255,255,255,0.07)",
                      cursor: "pointer", fontSize: 13, color: "#94a3b8",
                      transition: "all 0.15s",
                    }}
                      onMouseEnter={e => { e.currentTarget.style.background = "#273449"; e.currentTarget.style.color = "#e2e8f0"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "#1e293b"; e.currentTarget.style.color = "#94a3b8"; }}
                    >
                      {s}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ paddingBottom: 20 }}>
                {messages.map((msg, i) => <Message key={i} msg={msg} />)}
                {loading && <TypingIndicator currentStep={currentStep} />}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {/* Input */}
          <div style={{ padding: "16px max(24px, calc(50% - 380px)) 20px" }}>
            <div style={{
              display: "flex", gap: 10, alignItems: "flex-end",
              background: "#1e293b",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 14, padding: "10px 14px",
              boxShadow: "0 0 30px rgba(0,0,0,0.3)",
            }}>
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Ask anything — I'll search the web, Wikipedia, or manage files..."
                style={{
                  flex: 1, background: "transparent", border: "none",
                  color: "#e2e8f0", fontFamily: "Inter, sans-serif",
                  fontSize: 14, outline: "none", resize: "none",
                  lineHeight: 1.6, maxHeight: 120,
                }}
              />
              <button onClick={() => sendMessage()} disabled={loading || !input.trim()} style={{
                width: 34, height: 34, borderRadius: 8, flexShrink: 0,
                background: loading || !input.trim() ? "rgba(139,92,246,0.3)" : "linear-gradient(135deg,#7c6af7,#a855f7)",
                border: "none", color: "white", cursor: loading || !input.trim() ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.15s",
              }}>
                <SendIcon />
              </button>
            </div>
            <p style={{ fontSize: 11, color: "#4b5563", textAlign: "center", marginTop: 8 }}>
              Enter to send · Shift+Enter for new line · Agent may use multiple tools
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
