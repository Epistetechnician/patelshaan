"""Prepare and review Idiolect candidates locally. Never invoked by the build."""

import argparse
import hashlib
import json
import re
import shlex
import shutil
import textwrap
from difflib import ndiff
from pathlib import Path

SITE = Path(__file__).resolve().parents[1]
COPY = SITE / "src/editorial.json"
WORK = SITE / ".editorial"
REGISTERS = {
    "home": ("blog_fp", "Keep the first person and the opening question."),
    "research": ("essay", "Distinguish measurements from interpretations."),
    "math": ("grant", "Keep assumptions, notation and quantifiers intact."),
    "negative": ("essay", "Keep the failed comparison and its scope explicit."),
    "essay": ("ribbonfarm", "Preserve the author's point of view and cadence."),
    "caption": ("general", "Name the comparison and explain how to read it."),
    "reproduction": ("grant", "Preserve prerequisites and the order of operations."),
}

# Compare in order, not as sets: "from 8 to 3" must not become "from 3 to 8".
LOCKS = re.compile(
    r'```[\s\S]*?```|`[^`]+`|\$\$[\s\S]*?\$\$|\$[^\s$\n][^$\n]*?(?<!\s)\$'
    r'|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]'
    r'|“[^”]+”|"[^"]+"|‘[^’]+’|(?<!\w)\'[^\'\n]+\'(?!\w)'
    r'|\[[^\]]+\](?:\([^)]+\))?|https?://\S+|\\cite\w*\{[^}]+\}|\([^()\n]*\b(?:19|20)\d\d[a-z]?\b[^()\n]*\)'
    r'|\b[A-Za-z][\w.-]*\d[\w.-]*\b|\b(?:[A-Z]{2,}\w*|\w+_\w+|[A-Za-z]+[a-z][A-Z]\w*)\b'
    r'|[<>≤≥≈±=→↑↓]|[+−-]?\$?(?:\d+(?:[.,]\d+)*|\.\d+)(?:[eE][-+]?\d+)?'
    r'(?:[ \t]?(?:%|×|(?:pp|ms|s|min|h|kg|mg|g|km|cm|mm|m|Hz|[kMGT]i?B|'
    r'seconds?|minutes?|hours?|days?|weeks?|months?|years?|percentage points?|percent|trials?|runs?)\b)|\w+)?'
    r"|\b(?i:at least|at most|about|roughly|approximately|nearly|up to|only|may|might|"
    r"could|can|possibly|likely|suggests?|estimated|uncertain|inconclusive|not|no|never|"
    r"without|cannot|\w+n['’]t|null|fail(?:s|ed|ure|ing)?|higher|lower|less|more|better|worse|"
    r"before|after|above|below|increases?|increased|decreases?|decreased|rose|fell|drop(?:s|ped)?|"
    r"improved?|reduced?|declined?|outperformed?|regressed?|unchanged|insignificant|significant)\b"
)


def review(source, candidates, terms):
    width = max(28, (shutil.get_terminal_size().columns - 5) // 2)
    eligible = {}
    for i, item in enumerate(candidates, 1):
        text = item["text"].strip()
        print(f"\nOriginal{'':<{width-8}} | Candidate {i}")
        left, right = textwrap.wrap(source, width), textwrap.wrap(text, width)
        for j in range(max(len(left), len(right))):
            a = left[j] if j < len(left) else ""
            b = right[j] if j < len(right) else ""
            print(f"{a:<{width}} | {b}")
        if not text or text == source:
            print("Blocked: empty or unchanged.")
            continue
        changes = [s for s in ndiff(LOCKS.findall(source), LOCKS.findall(text))
                   if s.startswith(("+ ", "- "))]
        changes.extend(term for term in terms if source.count(term) != text.count(term))
        if changes:
            print("Blocked: protected spans changed:", "; ".join(changes))
        else:
            eligible[str(i)] = text
            print("Word changes:", " ".join(s for s in ndiff(source.split(), text.split())
                                             if s.startswith(("+ ", "- "))))
    return eligible


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("passage", help="slug.field in editorial.json, or a draft .txt file")
    parser.add_argument("--register", choices=REGISTERS)
    parser.add_argument("--lock", action="append", default=[], help="Additional exact term or phrase")
    parser.add_argument("--review", type=Path, help="Candidate JSON from prosode_local.py")
    args = parser.parse_args()
    original = COPY.read_text()
    copy = json.loads(original)
    slug, _, field = args.passage.partition(".")
    draft = Path(args.passage)
    external = draft.suffix == ".txt" and draft.is_file()
    if not external and field not in copy.get(slug, {}):
        parser.error("Unknown editorial field or missing draft")
    source = draft.read_text().strip() if external else copy[slug][field]
    register = args.register or ("home" if slug == "home" else "negative" if field == "limit" else "research")
    domain, guidance = REGISTERS[register]
    context = [args.passage, source, register, args.lock]
    key = hashlib.sha256(json.dumps(context).encode()).hexdigest()[:16]
    path = WORK / f"{key}.txt"
    if any(not term or term not in source for term in args.lock):
        parser.error("Each --lock must be an exact phrase in the source.")
    print(register, guidance, "\nProtected:", LOCKS.findall(source) + args.lock)
    if not args.review:
        WORK.mkdir(exist_ok=True)
        path.write_text(source)
        runner = SITE.parent.parent / "strata-lingo/scripts/prosode_local.py"
        print(shlex.join(["python3", str(runner), str(path), "-k", "4", "--domain", domain,
                          "-o", str(path.with_suffix(".json"))]))
        print(shlex.join(["python3", str(Path(__file__)), args.passage, "--register", register,
                          *(arg for term in args.lock for arg in ("--lock", term)),
                          "--review", str(path.with_suffix(".json"))]))
        return

    payload = json.loads(args.review.read_text())
    if (Path(payload["source"]).resolve() != path or not path.exists()
            or path.read_text() != source or payload["domain"] != domain):
        parser.error("Stale or unrelated candidates. Prepare this passage again.")
    eligible = review(source, payload["candidates"], args.lock)
    if not eligible:
        return
    print("Check the evidence for invented claims, reversed comparisons and lost qualifications.")
    choice = input("Author selection " + "/".join(eligible) + " (Enter rejects all): ")
    if choice not in eligible:
        return
    accepted = eligible[choice]
    print(accepted)
    if input("Type APPROVE after checking meaning, evidence and voice: ") != "APPROVE":
        return
    if (draft.read_text().strip() != source if external else COPY.read_text() != original):
        parser.error("Copy changed during review. Nothing applied.")
    record = {"passage": args.passage, "register": register, "model": payload["model"],
              "original": source, "accepted": accepted, "alternatives": [
                  item["text"] for item in payload["candidates"] if item["text"].strip() != accepted]}
    with (WORK / "preferences.jsonl").open("a") as log:
        print(json.dumps(record, ensure_ascii=False), file=log)
    if external:
        output = WORK / f"{key}.approved.txt"
        output.write_text(accepted + "\n")
        print("Approved draft:", output)
    else:
        copy[slug][field] = accepted
        COPY.write_text(json.dumps(copy, indent=2, ensure_ascii=False) + "\n")
        print("Updated local copy only. Review the diff before publishing.")


if __name__ == "__main__":
    main()
