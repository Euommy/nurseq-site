#!/usr/bin/env python3
"""Build data/questions.json from quiz-bank documents (.docx via pandoc, or .md).
Usage: python tools/build_questions.py banks/ data/questions.json
Handles three layouts: options on separate lines (A) / a) / - A)), inline options (A. ... B. ...),
and answers written as **Answer: B.** with **NCLEX tip:** (or **Tip:**)."""
import re, sys, json, subprocess, pathlib

WEEKS = [  # (filename regex, label)
    (r"Week_1_", "Week 1: Gas Exchange"), (r"Week_2_", "Week 2: Fluids and Electrolytes"),
    (r"Acid", "Week 3: Acid-Base Balance"), (r"Homeostas", "Week 3: Homeostasis and Regulation"),
    (r"Week_4", "Week 4: Perfusion"), (r"Weeks_6|Weeks 6", "Weeks 6-7: Shock, Infection and Inflammation"),
    (r"Week_8|Week 8", "Week 8: CAD and ACS"), (r"Week_9|Week 9", "Week 9: Perfusion, Clotting and Vascular"),
    (r"Week_11|Week 11", "Week 11: Gas Exchange (Pneumonia, Asthma, COPD)"),
    (r"W12_13|Weeks 12", "Weeks 12-13: Perioperative, Pain and Elimination")]

def text_of(p):
    if p.suffix == ".docx":
        return subprocess.run(["pandoc", str(p), "-t", "markdown", "--wrap=none"], capture_output=True, text=True).stdout
    return p.read_text(encoding="utf-8")

def clean(s):
    return re.sub(r"\s+", " ", re.sub(r"\*+|\\", "", s)).strip()

def unesc(t):
    return t.replace("\\)", ")").replace("\\'", "'").replace('\\"', '"').replace("\\<", "<").replace("\\>", ">").replace("\\$", "$")

def key_table(md):
    """Answer-key tables: rows like '  12   B,C   rationale **Tip:** ...'"""
    k = {}
    for m in re.finditer(r"^\s{1,4}(\d+)\s{2,}([A-Fa-f](?:\s*,\s*[A-Fa-f])*)\s{2,}(.+)$", md, re.M):
        k[int(m.group(1))] = (m.group(2), m.group(3))
    return k

def split_tip(tail):
    tm = re.search(r"\*{0,2}(?:NCLEX )?[Tt]ip:?\*{0,2}", tail)
    return (tail[:tm.start()], tail[tm.end():]) if tm else (tail, "")

def parse(md, week):
    md = unesc(md); keys = key_table(md); out, topic, case = [], "", ""
    parts = re.split(r"(?m)^(?=\**Q\d+[.)]\**\s)", md)
    for chunk in parts:
        m = re.match(r"\**Q(\d+)[.)]\**\s*(.*)", chunk, re.S)
        if not m:
            for ln in chunk.split("\n\n"):
                ln = ln.strip()
                if ln.startswith("#"): topic = clean(ln.lstrip("# ")); case = ""
            continue
        num, body = int(m.group(1)), m.group(2)
        extra = ""
        am = re.search(r"\*{0,2}Answers?:?\*{0,2}\s*:?\s*\*{0,2}\s*([A-Fa-f](?:\s*(?:,|and)\s*[A-Fa-f])*)\b", body)
        if am:
            head, tail = body[:am.start()], body[am.end():]
            paras = tail.split("\n\n"); tail = paras[0]; extra = "\n\n".join(paras[1:])
            letters = am.group(1)
        elif num in keys and "#" not in body.split("\n\n")[0]:
            paras = body.split("\n\n"); head = "\n\n".join(p for p in paras if not p.startswith("#"))
            extra = "\n\n".join(p for p in paras if p.startswith("#")); letters, tail = keys[num]
        else:
            continue
        rat, tip = split_tip(tail)
        pos = [(mm.start(), mm.end(), mm.group(1).upper()) for mm in re.finditer(r"(?:^|\n|(?<=\s))[-*\s]*\(?([A-Fa-f])[.)]\s+(?=\S)", head)]
        seq, exp = [], "A"
        for p in pos:
            if p[2] == exp: seq.append(p); exp = chr(ord(exp) + 1)
        if len(seq) >= 2:
            stem = clean(head[:seq[0][0]])
            opts = [clean(head[s[1]:(seq[i + 1][0] if i + 1 < len(seq) else len(head))]) for i, s in enumerate(seq)]
            ans = [ord(l.upper()) - 65 for l in re.findall(r"[A-Fa-f]", letters) if ord(l.upper()) - 65 < len(opts)]
            if ans:
                out.append({"w": week, "t": topic, "c": case, "q": re.sub(r"^\(?[^)]*slide[^)]*\)\s*", "", stem, flags=re.I),
                            "o": opts, "a": ans, "r": clean(rat).lstrip(". "), "n": clean(tip).lstrip(": ")})
        for ln in extra.split("\n\n"):
            ln = ln.strip()
            if ln.startswith("#"): topic = clean(ln.lstrip("# ")); case = ""
            elif re.match(r"\**Case set", ln, re.I): case = clean(ln)
    return out

if __name__ == "__main__":
    src, dst = pathlib.Path(sys.argv[1]), sys.argv[2]
    allq = []
    for p in sorted(list(src.glob("*.docx")) + list(src.glob("*.md"))):
        week = next((l for r, l in WEEKS if re.search(r, p.name)), p.stem)
        qs = parse(text_of(p), week); allq += qs
        print(f"{len(qs):4d}  {week}  <- {p.name}")
    for i, q in enumerate(allq): q["id"] = i
    json.dump(allq, open(dst, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("TOTAL", len(allq))
