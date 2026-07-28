#!/bin/bash
cd "$(dirname "$0")" || exit 1

if [ -z "$OPENAI_API_KEY" ] && [ -z "$AI_UX_LLM_API_KEY" ]; then
  echo "OpenAI API key（直接回车则以 Offline Rules 运行）："
  read -r -s OPENAI_API_KEY
  echo
  export OPENAI_API_KEY
fi

export PYTHONPATH="src"
open "http://127.0.0.1:8000/?debug=1"
python3 -m ai_ux_core.web
