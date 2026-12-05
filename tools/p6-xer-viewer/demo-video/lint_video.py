"""Human-grade lint for video text: captions (.srt) and scripts (.txt with OS:/VO: lines).
Usage: python lint_video.py file1 [file2 ...] [--fps 30] [--cps 17]"""
import re, sys
from collections import Counter, defaultdict

def _rng(a, b): return chr(a) + "-" + chr(b)
EMOJI = re.compile("[" + _rng(0x1F300, 0x1FAFF) + _rng(0x2600, 0x27BF) + _rng(0x1F000, 0x1F2FF)
                   + chr(0x2B50) + chr(0x2B06) + chr(0xFE0F) + "]")
EM_DASH = chr(0x2014)
DASH_PIVOT = re.compile(" " + chr(0x2013) + " | -- ")
BUZZ = re.compile(r"\b(unlock\w*|leverag\w*|elevat\w*|empower\w*|seamless\w*|robust|holistic|transformative|"
                  r"streamlin\w*|delve\w*|journey|game[- ]changer|cutting[- ]edge|next[- ]level|at scale|"
                  r"drive value|best[- ]in[- ]class|world[- ]class|synerg\w*|revolusioner|terdepan|mutakhir|"
                  r"solusi inovatif|sinergi)\b", re.I)
IMPORTANCE = re.compile(r"\b(pivotal|crucial|critical|vital|significant|sangat penting|krusial)\b", re.I)
HOOK = re.compile(r"ever wondered|in a world where|imagine a world|here'?s the (thing|kicker)|and that'?s not all|"
                  r"let'?s dive|without further ado|stay tuned|like and subscribe|smash (that|the) like|"
                  r"thanks for watching|pernahkah (anda|kamu)|tahukah (anda|kamu)|tanpa basa[- ]basi|"
                  r"jangan lupa (like|subscribe)|terima kasih (telah|sudah) menonton", re.I)
SHAPES = re.compile(r"\bnot (just|only)\b|\bbut also\b|\bbukan (hanya|sekadar|cuma)\b", re.I)
PLACEHOLDER = re.compile(r"lorem ipsum|\[insert|\bTBD\b|xx+%|placeholder", re.I)
NUM = re.compile(r"\d[\d.,]*\d|\d")
TS = re.compile(r"(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)")
SMALL = {"a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to", "vs", "per", "is",
         "dan", "di", "ke", "dari", "yang", "untuk", "pada", "atau"}

def title_case(t):
    words = re.findall(r"[A-Za-z][A-Za-z'-]*", t)
    big = [w for w in words if w.lower() not in SMALL]
    return len(big) >= 3 and not t.isupper() and all(w[0].isupper() for w in big)

def hygiene(text, at, out):
    if EM_DASH in text: out["hard"].append(f"H-05 {at} em dash")
    if DASH_PIVOT.search(text): out["hard"].append(f"H-05 {at} en dash or double hyphen used as a dash")
    if EMOJI.search(text): out["hard"].append(f"H-05 {at} emoji")
    if "**" in text or re.search(r"^\s*#{1,6}\s", text, re.M): out["hard"].append(f"H-05 {at} markdown leftover")
    if PLACEHOLDER.search(text): out["hard"].append(f"H-05 {at} placeholder: {PLACEHOLDER.search(text).group()!r}")
    for m in BUZZ.finditer(text): out["lock"].append(f"Q-06 {at} banned word {m.group()!r}")
    if HOOK.search(text): out["lock"].append(f"Q-06 {at} cliche {HOOK.search(text).group()!r}")
    if SHAPES.search(text): out["lock"].append(f"Q-06 {at} 'not just / but also' shape")
    m = IMPORTANCE.search(text)
    if m and not re.search(r"\d", text): out["lock"].append(f"Q-06 {at} importance word without a magnitude: {m.group()!r}")

def numbers(text):
    return [re.sub(r"[.,]", "", n) for n in NUM.findall(text)]

def secs(h, m, s, ms): return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000

def lint_srt(path, fps, cps_max, out):
    nums, prev_end = [], None
    blocks = [b for b in re.split(r"\n\s*\n", open(path, encoding="utf-8-sig").read()) if b.strip()]
    for b in blocks:
        lines = [l for l in b.strip().splitlines()]
        tl = next((i for i, l in enumerate(lines) if TS.search(l)), None)
        if tl is None: continue
        g = TS.search(lines[tl]).groups()
        st, en = secs(*g[:4]), secs(*g[4:])
        text_lines = lines[tl + 1:]
        text = " ".join(text_lines)
        at = f"[{path} {lines[tl][:12]}]"
        dur = en - st
        if dur < 5 / 6: out["hard"].append(f"H-07 {at} caption on screen {dur:.2f}s (minimum 0.83s)")
        if dur > 7: out["hard"].append(f"H-07 {at} caption on screen {dur:.2f}s (maximum 7s)")
        if len(text_lines) > 2: out["hard"].append(f"H-07 {at} {len(text_lines)} lines (maximum 2)")
        for l in text_lines:
            if len(l) > 42: out["hard"].append(f"H-07 {at} line of {len(l)} characters (maximum 42)")
        if dur > 0 and len(text) / dur > cps_max:
            out["hard"].append(f"H-07 {at} reading speed {len(text) / dur:.1f} cps (maximum {cps_max})")
        if prev_end is not None and st - prev_end < 2 / fps - 1e-6:
            out["lock"].append(f"Q-05 {at} gap {max(st - prev_end, 0):.3f}s to previous caption (minimum 2 frames)")
        prev_end = en
        hygiene(text, at, out)
        nums += numbers(text)
    return nums

def lint_txt(path, out):
    nums = []
    blocks = [b for b in re.split(r"\n\s*\n", open(path, encoding="utf-8-sig").read()) if b.strip()]
    for bi, b in enumerate(blocks):
        lines = b.strip().splitlines()
        scene, rest = lines[0].strip(), lines[1:]
        at = f"[{path} {scene}]"
        for l in rest:
            kind, _, text = l.partition(":")
            kind, text = kind.strip().upper(), text.strip()
            if kind not in ("OS", "VO"): continue
            hygiene(text, at, out)
            nums += numbers(text)
            words = len(text.split())
            if kind == "OS":
                if words > 16: out["lock"].append(f"Q-06 {at} on-screen text of {words} words: show the noun or number")
                if title_case(text): out["lock"].append(f"Q-06 {at} Title Case on screen: {text!r}")
                if text.isupper() and words > 3: out["lock"].append(f"Q-06 {at} ALL CAPS sentence on screen")
            if kind == "VO":
                for s in re.split(r"(?<=[.!?])\s+", text):
                    if len(s.split()) > 25: out["lock"].append(f"Q-06 {at} VO sentence of {len(s.split())} words: write for the ear")
                first = re.split(r"(?<=[.!?])\s+", text)[0]
                if bi == 0 and first.endswith("?"):
                    out["lock"].append(f"Q-06 {at} opens with a question: open with the subject")
    if blocks:
        last = " ".join(blocks[-1].splitlines()[1:])
        if not re.search(r"\b(approve|decide|confirm|visit|sign|register|contact|book|by \d|"
                         r"setujui|putuskan|kunjungi|daftar|hubungi|pesan|sebelum \d)\b", last, re.I):
            out["hard"].append(f"H-09 [{path} last scene] no action stated (what, where, by when)")
    return nums

def main(argv):
    fps, cps, files = 30.0, 17.0, []
    i = 0
    while i < len(argv):
        if argv[i] == "--fps": fps = float(argv[i + 1]); i += 2
        elif argv[i] == "--cps": cps = float(argv[i + 1]); i += 2
        else: files.append(argv[i]); i += 1
    out, per_file = defaultdict(list), {}
    for f in files:
        per_file[f] = lint_srt(f, fps, cps, out) if f.lower().endswith(".srt") else lint_txt(f, out)
    if len(per_file) > 1:
        sets = {f: Counter(n) for f, n in per_file.items()}
        allnums = set().union(*sets.values())
        for n in sorted(allnums):
            missing = [f for f, c in sets.items() if n not in c]
            if missing: out["hard"].append(f"H-04 number {n!r} missing from: {', '.join(missing)}")
    labels = {"hard": "HARD GATE (fix before delivery)", "lock": "QUALITY LOCKS"}
    print(f"{len(files)} file(s)")
    for k in ("hard", "lock"):
        print(f"\n== {labels[k]}: {len(out[k])} ==")
        for line in out[k][:120]: print(" ", line)
    return 1 if out["hard"] else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
