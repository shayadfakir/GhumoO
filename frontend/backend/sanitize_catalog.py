import re, json, pathlib, sys
 
p = pathlib.Path("data/catalog.json")
raw = p.read_text(encoding="utf-8", errors="replace")
 
# Remove // comments line-by-line, BUT preserve '//' inside quoted strings (e.g., URLs)
lines = []
for raw_line in raw.splitlines():
    in_str = False
    esc = False
    quote = ""
    i = 0
    cut_at = len(raw_line)
    while i < len(raw_line):
        ch = raw_line[i]
        if in_str:
            if esc:
                esc = False
            else:
                if ch == "\\":
                    esc = True
                elif ch == quote:
                    in_str = False
        else:
            if ch in ('"', "'"):
                in_str = True
                quote = ch
            elif ch == '/' and i + 1 < len(raw_line) and raw_line[i + 1] == '/':
                cut_at = i
                break
        i += 1
    lines.append(raw_line[:cut_at])
cleaned = "\n".join(lines)
 
# Join glued arrays and strip control chars (keep \n and \t)
cleaned = cleaned.replace("][", ",")
cleaned = "".join(ch for ch in cleaned if (ord(ch) >= 32 or ch in "\n\t"))
 
# Escape raw newlines/tabs if they appear inside quoted strings
out = []
in_str = False
esc = False
quote = ""
for ch in cleaned:
    if in_str:
        if esc:
            out.append(ch); esc = False
        else:
            if ch == "\\":
                out.append(ch); esc = True
            elif ch == quote:
                out.append(ch); in_str = False; quote = ""
            elif ch == "\n":
                out.append("\\n")
            elif ch == "\t":
                out.append("\\t")
            else:
                out.append(ch)
    else:
        if ch in ('"', "'"):
            out.append(ch); in_str = True; quote = ch
        else:
            out.append(ch)
cleaned = "".join(out)
 
# Remove trailing commas before } or ]
cleaned = re.sub(r",\s*([}\]])", r"\1", cleaned)
 
# First attempt: parse as list
try:
    data = json.loads(cleaned)
    if not isinstance(data, list):
        raise ValueError("Top-level is not a list")
    # Flatten any nested arrays at top-level
    flat = []
    for elem in data:
        if isinstance(elem, list):
            for sub in elem:
                if isinstance(sub, dict):
                    flat.append(sub)
        elif isinstance(elem, dict):
            flat.append(elem)
    final = flat
except Exception as e:
    # Fallback: brace-match objects from the text; parse individually
    # Write cleaned text for inspection
    try:
        debug_path = p.parent / "catalog.cleaned.json"
        debug_path.write_text(cleaned, encoding="utf-8")
        print(f"Parse error: {e}. Wrote cleaned text to: {debug_path}", file=sys.stderr)
    except Exception as werr:
        print(f"Parse error: {e}. Additionally failed to write cleaned file: {werr}", file=sys.stderr)
    objs = []
    depth = 0; start = None
    for i, ch in enumerate(cleaned):
        if ch == "{":
            if depth == 0:
                start = i
            depth += 1
        elif ch == "}":
            if depth > 0:
                depth -= 1
                if depth == 0 and start is not None:
                    frag = cleaned[start:i+1]
                    try:
                        obj = json.loads(frag)
                        if isinstance(obj, dict):
                            objs.append(obj)
                    except Exception:
                        pass
                    start = None
    if not objs:
        print("Could not recover any JSON objects from catalog.json", file=sys.stderr)
        sys.exit(1)
    else:
        print(f"Recovered {len(objs)} object(s) via brace matching.")
    final = objs
 
# Write sanitized JSON back (pretty)
p.write_text(json.dumps(final, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Sanitized catalog.json. Items: {len(final)}")