#!/usr/bin/env python3
"""Resolve + fetch Termux aarch64 .debs for the bd-loser camoufox build.

No root, no apt: parses the aarch64 Packages indexes, resolves Depends,
downloads .debs and extracts them with dpkg-deb -x into --root.
"""
import argparse, os, re, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

CMF = os.environ.get("CMF") or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPOS = {
    "main": ("https://packages.termux.dev/apt/termux-main", f"{CMF}/idx/main-aarch64.Packages"),
    "x11":  ("https://packages.termux.dev/apt/termux-x11",  f"{CMF}/idx/x11-aarch64.Packages"),
}


def field(block, key):
    m = re.search(r"^%s: (.+)$" % key, block, re.M)
    return m.group(1).strip() if m else None


def parse_index(path, repo):
    pkgs = {}
    text = open(path, errors="ignore").read()
    for block in text.split("\n\n"):
        if "Filename:" not in block:
            continue
        name = field(block, "Package")
        if not name:
            continue
        ver = field(block, "Version") or ""
        e = {"name": name, "version": ver, "repo": repo,
             "filename": field(block, "Filename"),
             "depends": field(block, "Depends") or "",
             "provides": field(block, "Provides") or "",
             "size": int(field(block, "Size") or 0),
             "installed": int(field(block, "Installed-Size") or 0)}
        prev = pkgs.get(name)
        if prev is None or ver > prev["version"]:
            pkgs[name] = e
    return pkgs


def split_deps(dep_str):
    out = []
    for clause in dep_str.replace("\n", " ").split(","):
        alts = []
        for alt in clause.split("|"):
            alt = re.sub(r"\(.*?\)", "", alt)
            alt = re.sub(r"\[.*?\]", "", alt)
            alt = alt.split(":")[0].strip()
            if alt:
                alts.append(alt)
        if alts:
            out.append(alts)
    return out


def resolve(roots, pkgs, providers):
    seen, order, missing = set(), [], set()
    stack = list(roots)
    while stack:
        name = stack.pop(0)
        if name in seen:
            continue
        e = pkgs.get(name)
        if e is None and name in providers:
            e = pkgs[providers[name]]
        if e is None:
            missing.add(name)
            continue
        seen.add(e["name"])
        order.append(e)
        for alts in split_deps(e["depends"]):
            choice = next((a for a in alts if a in pkgs or a in providers), None)
            if choice and choice not in seen:
                stack.append(choice)
    return order, missing


def fetch(entry, cache):
    fn = os.path.basename(entry["filename"])
    dest = os.path.join(cache, fn)
    if os.path.exists(dest) and os.path.getsize(dest) == entry["size"]:
        return dest
    url = REPOS[entry["repo"]][0] + "/" + entry["filename"]
    for attempt in range(3):
        try:
            urllib.request.urlretrieve(url, dest)
            got = os.path.getsize(dest)
            if got != entry["size"]:
                sys.stderr.write(f"  !! {fn}: size {got} != {entry['size']}\n")
            return dest
        except Exception as ex:
            if attempt == 2:
                raise
            sys.stderr.write(f"  retry {fn}: {ex}\n")
    return dest


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=f"{CMF}/libtree")
    ap.add_argument("--cache", default=f"{CMF}/debs-aarch64")
    ap.add_argument("--roots", nargs="+", required=True)
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--jobs", type=int, default=4)
    a = ap.parse_args()

    pkgs = {}
    for repo, path in ((r, p) for r, (_, p) in REPOS.items()):
        part = parse_index(path, repo)
        sys.stderr.write(f"{repo}: {len(part)} packages\n")
        for n, e in part.items():
            prev = pkgs.get(n)
            if prev is None or e["version"] > prev["version"]:
                pkgs[n] = e
    providers = {}
    for p in pkgs.values():
        for prov in re.split(r"\s*,\s*", p["provides"]):
            prov = prov.split("(")[0].strip()
            if prov and prov not in providers:
                providers[prov] = p["name"]

    order, missing = resolve(a.roots, pkgs, providers)
    dlsize = sum(p["size"] for p in order) / 1e6
    inst = sum(p["installed"] for p in order) / 1e3
    print(f"resolved {len(order)} packages | download ~{dlsize:.0f} MB | installed ~{inst:.0f} MB")
    if missing:
        print(f"unresolved ({len(missing)}): {sorted(missing)}")
    if a.dry_run:
        for p in order:
            print(f"  {p['name']:30s} {p['version']:24s} {p['repo']:4s} {p['size']/1e6:8.1f} MB")
        return 0

    os.makedirs(a.cache, exist_ok=True)
    os.makedirs(a.root, exist_ok=True)
    print("downloading...", flush=True)
    with ThreadPoolExecutor(a.jobs) as ex:
        list(ex.map(lambda e: fetch(e, a.cache), order))
    print("extracting...", flush=True)
    ok = 0
    for e in order:
        deb = os.path.join(a.cache, os.path.basename(e["filename"]))
        if not os.path.exists(deb):
            continue
        r = subprocess.run(["dpkg-deb", "-x", deb, a.root],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        ok += r.returncode == 0
    print(f"extracted {ok}/{len(order)} into {a.root}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
