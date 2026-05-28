"""
Agent Tools — Web Search, Wikipedia, File Read/Write
Each tool returns a result string the agent can use.
"""

import os
import json
from pathlib import Path
from datetime import datetime

FILES_DIR = Path(os.getenv("FILES_DIR", "./agent_files"))
FILES_DIR.mkdir(exist_ok=True)


# ── Web Search ────────────────────────────────────────────────────────────────
def web_search(query: str, max_results: int = 5) -> str:
    """Search the web using Tavily and return results."""
    try:
        from tavily import TavilyClient
        client = TavilyClient(api_key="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")
        response = client.search(
            query=query,
            search_depth="advanced",
            max_results=max_results,
            include_answer=True,
        )

        formatted = f"Web search results for: '{query}'\n\n"

        # Direct answer if available
        if response.get("answer"):
            formatted += f"**Summary:** {response['answer']}\n\n"

        # Individual results
        for i, r in enumerate(response.get("results", []), 1):
            formatted += f"{i}. **{r.get('title', '')}**\n"
            formatted += f"   {r.get('url', '')}\n"
            formatted += f"   {r.get('content', '')[:300]}\n\n"

        return formatted
    except Exception as e:
        return f"Web search error: {str(e)}"


# ── Wikipedia ─────────────────────────────────────────────────────────────────

def wikipedia_search(query: str) -> str:
    """Search Wikipedia and return a summary."""
    try:
        import wikipediaapi
        wiki = wikipediaapi.Wikipedia(
            language="en",
            user_agent="AIAgent/1.0 (educational project)"
        )
        page = wiki.page(query)
        if not page.exists():
            # Try searching for the term
            from duckduckgo_search import DDGS
            with DDGS() as ddgs:
                results = list(ddgs.text(f"site:wikipedia.org {query}", max_results=1))
            if results:
                # Extract page title from URL
                url = results[0].get("href", "")
                title = url.split("/wiki/")[-1].replace("_", " ") if "/wiki/" in url else query
                page = wiki.page(title)
        
        if not page.exists():
            return f"No Wikipedia article found for '{query}'."
        
        # Return first 1500 chars of summary
        summary = page.summary[:1500]
        return (
            f"Wikipedia: **{page.title}**\n\n"
            f"{summary}\n\n"
            f"Full article: {page.fullurl}"
        )
    except Exception as e:
        return f"Wikipedia search error: {str(e)}"


# ── File Operations ───────────────────────────────────────────────────────────

def read_file(filename: str) -> str:
    """Read a file from the agent's files directory."""
    try:
        filepath = FILES_DIR / filename
        if not filepath.exists():
            files = list_files()
            return f"File '{filename}' not found.\n\nAvailable files:\n{files}"
        content = filepath.read_text(encoding="utf-8")
        return f"Contents of '{filename}':\n\n{content}"
    except Exception as e:
        return f"File read error: {str(e)}"


def write_file(filename: str, content: str) -> str:
    """Write content to a file in the agent's files directory."""
    try:
        filepath = FILES_DIR / filename
        filepath.write_text(content, encoding="utf-8")
        size = filepath.stat().st_size
        return f"Successfully wrote {size} bytes to '{filename}'."
    except Exception as e:
        return f"File write error: {str(e)}"


def list_files() -> str:
    """List all files in the agent's files directory."""
    try:
        files = list(FILES_DIR.iterdir())
        if not files:
            return "No files found in the agent's files directory."
        result = "Files in agent directory:\n\n"
        for f in files:
            size = f.stat().st_size
            modified = datetime.fromtimestamp(f.stat().st_mtime).strftime("%Y-%m-%d %H:%M")
            result += f"- {f.name} ({size} bytes, modified {modified})\n"
        return result
    except Exception as e:
        return f"List files error: {str(e)}"


# ── Tool Registry ─────────────────────────────────────────────────────────────

TOOLS = {
    "web_search": {
        "fn": web_search,
        "description": "Search the web for current information, news, facts, or any topic",
        "parameters": {
            "query": "The search query string",
        },
        "emoji": "🌐",
    },
    "wikipedia_search": {
        "fn": wikipedia_search,
        "description": "Search Wikipedia for detailed information about a topic, person, place, or concept",
        "parameters": {
            "query": "The topic to search on Wikipedia",
        },
        "emoji": "📖",
    },
    "read_file": {
        "fn": read_file,
        "description": "Read the contents of a file from the agent's file system",
        "parameters": {
            "filename": "Name of the file to read",
        },
        "emoji": "📂",
    },
    "write_file": {
        "fn": write_file,
        "description": "Write or save content to a file in the agent's file system",
        "parameters": {
            "filename": "Name of the file to create or overwrite",
            "content": "The content to write to the file",
        },
        "emoji": "💾",
    },
    "list_files": {
        "fn": list_files,
        "description": "List all files available in the agent's file system",
        "parameters": {},
        "emoji": "📋",
    },
}


def execute_tool(tool_name: str, params: dict) -> str:
    """Execute a tool by name with given parameters."""
    if tool_name not in TOOLS:
        return f"Unknown tool: '{tool_name}'. Available tools: {list(TOOLS.keys())}"
    tool = TOOLS[tool_name]
    return tool["fn"](**params)


def get_tools_description() -> str:
    """Return a description of all available tools for the system prompt."""
    desc = "You have access to the following tools:\n\n"
    for name, tool in TOOLS.items():
        params = ", ".join(f"{k}: {v}" for k, v in tool["parameters"].items())
        desc += f"- **{name}({params})**: {tool['description']}\n"
    return desc
