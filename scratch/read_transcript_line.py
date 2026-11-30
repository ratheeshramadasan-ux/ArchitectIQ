import json
from pathlib import Path

full_path = Path("C:/Users/rathe/.gemini/antigravity/brain/fee3c858-7716-42cf-ab56-df9f2c752c7f/.system_generated/logs/transcript_full.jsonl")

with open(full_path, "r", encoding="utf-8") as f:
    for idx, line in enumerate(f):
        if idx == 5460:
            obj = json.loads(line)
            tool_calls = obj.get("tool_calls", [])
            for tc in tool_calls:
                fn = tc.get("function", {}).get("name")
                args = tc.get("function", {}).get("arguments", {})
                print(f"Tool call: {fn}")
                if isinstance(args, str):
                    args = json.loads(args)
                for k, v in args.items():
                    if isinstance(v, str) and "credModal" in v:
                        print(f"Key {k} (len {len(v)}):")
                        Path("scratch/recovered_step_5460.py").write_text(v, encoding="utf-8")
                        print("Saved to scratch/recovered_step_5460.py")
            break
