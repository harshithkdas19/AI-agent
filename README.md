# 🤖 AI Agent — LangChain + Gemini + FastAPI

A powerful AI Agent like ChatGPT/Claude that can autonomously use tools to answer questions.

## 🛠️ Tools
- 🌐 **Web Search** — DuckDuckGo real-time search
- 📖 **Wikipedia** — Detailed factual lookups
- 📂 **Read Files** — Read files from agent directory
- 💾 **Write Files** — Save content to files
- 📋 **List Files** — Browse agent files

## 🧠 How it works (ReAct Pattern)
1. **Think** — Analyze the question
2. **Act** — Choose and use a tool
3. **Observe** — Read the tool result
4. **Repeat** — Use more tools if needed
5. **Answer** — Give a final response

## 🚀 Setup

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate       # Windows
pip install -r requirements.txt
cp .env.example .env        # Add your GEMINI_API_KEY
python main.py              # Runs on http://localhost:8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev                 # Runs on http://localhost:5174
```

## ⚙️ .env
```
GEMINI_API_KEY=your_key_here
FILES_DIR=./agent_files
```

Get your key at: https://aistudio.google.com/app/apikey
