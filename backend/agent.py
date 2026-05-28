"""
Agent Engine — Groq-powered ReAct agent.
Think → Act (use tool) → Observe → Repeat → Answer
"""

import os
import json
import re
from typing import List, Dict, Any
from groq import Groq
from tools import execute_tool, get_tools_description, TOOLS

# ── API Keys ──────────────────────────────────────────────────────────────────
GROQ_API_KEY = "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"
client = Groq(api_key=GROQ_API_KEY)

MAX_ITERATIONS = 3

SYSTEM_PROMPT = """You are a fast, helpful AI Agent with tools.

{tools_description}

## Tool usage
TOOL_CALL: {{"tool": "tool_name", "params": {{"param1": "value1"}}}}

## Rules
- Use MAX 1-2 tools per query, only when necessary
- For simple questions, answer directly WITHOUT using any tools
- Use web_search for current news/events
- Use wikipedia_search for factual info
- Use file tools only when user says save/read/list files
- Be concise and fast
- Current year is 2026

If using a tool, do it immediately without long explanations.
After tool result, give final answer right away.
"""


def parse_tool_call(text: str):
    """Extract tool call JSON from agent response."""
    match = re.search(r'TOOL_CALL:\s*(\{.*?\})', text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(1))
        except json.JSONDecodeError:
            pass
    return None


def run_agent_sync(query: str, history: List[Dict[str, str]] = None) -> Dict[str, Any]:
    """Run the agent and return all steps + final answer."""
    history = history or []
    steps = []
    final_answer = ""

    tools_desc = get_tools_description()
    system = SYSTEM_PROMPT.format(tools_description=tools_desc)

    messages = [{"role": "system", "content": system}]
    for msg in history[-6:]:
        messages.append({"role": msg["role"], "content": msg["content"]})
    messages.append({"role": "user", "content": query})

    try:
        for i in range(MAX_ITERATIONS):
            response = client.chat.completions.create(
                model="llama-3.1-8b-instant",
                messages=messages,
                max_tokens=512,
            )
            text = response.choices[0].message.content
            messages.append({"role": "assistant", "content": text})

            tool_call = parse_tool_call(text)

            if tool_call:
                tool_name = tool_call.get("tool", "")
                params = tool_call.get("params", {})

                thinking = text.split("TOOL_CALL:")[0].strip()
                if thinking:
                    steps.append({"type": "thinking", "content": thinking})

                tool_emoji = TOOLS.get(tool_name, {}).get("emoji", "🔧")
                steps.append({
                    "type": "tool_call",
                    "content": f"{tool_emoji} Using **{tool_name}**",
                    "tool": tool_name,
                    "params": params,
                })

                tool_result = execute_tool(tool_name, params)
                steps.append({
                    "type": "tool_result",
                    "content": tool_result,
                    "tool": tool_name,
                })

                messages.append({
                    "role": "user",
                    "content": f"Tool result from {tool_name}:\n\n{tool_result}\n\nNow provide ONLY the final answer to the user in plain text. Do NOT include any TOOL_CALL lines in your response."
                })
            else:
    
                clean = re.sub(r'TOOL_CALL:\s*\{.*?\}', '', text, flags=re.DOTALL).strip()
                final_answer = clean
                steps.append({"type": "answer", "content": clean})
                break

    except Exception as e:
        import traceback
        traceback.print_exc()
        final_answer = f"Error: {str(e)}"
        steps.append({"type": "error", "content": final_answer})

    return {"answer": final_answer, "steps": steps}