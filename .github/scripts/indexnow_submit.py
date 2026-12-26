"""Send the site's sitemap URLs to IndexNow once GitHub Pages serves them.

Standard library only. Reads sitemap.xml and the *.txt key file from the repo
root. Waits until the live sitemap matches the committed one (so search
engines don't fetch the old pages), checks the live key file, then POSTs
the URL list to api.indexnow.org and fails the job on an error code.
"""
import json
import pathlib
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET

HOST = "utsavpaudel.me"
SITE = f"https://{HOST}"
ENDPOINT = "https://api.indexnow.org/indexnow"
ROOT = pathlib.Path(__file__).resolve().parents[2]
WAIT_SECONDS = 600
UA = "indexnow-submit (GitHub Actions)"


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Cache-Control": "no-cache"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode("utf-8", "replace")


def find_key():
    for path in sorted(ROOT.glob("*.txt")):
        if re.fullmatch(r"[A-Za-z0-9-]{8,128}", path.stem) and path.read_text().strip() == path.stem:
            return path.stem
    sys.exit("No IndexNow key file (<key>.txt containing the key) in the repo root.")


def sitemap_urls(xml_text):
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    urls = [loc.text.strip() for loc in ET.fromstring(xml_text).findall("sm:url/sm:loc", ns)]
    return [u for u in urls if u.startswith(SITE + "/")]


def main():
    key = find_key()
    local_sitemap = (ROOT / "sitemap.xml").read_text()
    urls = sitemap_urls(local_sitemap)
    if not urls:
        sys.exit("sitemap.xml has no URLs on " + HOST)

    deadline = time.time() + WAIT_SECONDS
    while True:
        try:
            live = fetch(f"{SITE}/sitemap.xml?t={int(time.time())}")
            if live.strip() == local_sitemap.strip():
                break
        except (urllib.error.URLError, OSError) as err:
            print(f"Live sitemap not readable yet: {err}")
        if time.time() > deadline:
            sys.exit("The live sitemap still differs from the committed one after 10 minutes; not submitting.")
        print("Waiting for GitHub Pages to serve the new sitemap...")
        time.sleep(20)

    live_key = fetch(f"{SITE}/{key}.txt").strip()
    if live_key != key:
        sys.exit("The live key file does not match the key; not submitting.")

    body = json.dumps({
        "host": HOST,
        "key": key,
        "keyLocation": f"{SITE}/{key}.txt",
        "urlList": urls,
    }).encode()
    req = urllib.request.Request(
        ENDPOINT, data=body, method="POST",
        headers={"Content-Type": "application/json; charset=utf-8", "User-Agent": UA},
    )
    print(f"Submitting {len(urls)} URLs:")
    for u in urls:
        print("  " + u)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            code = resp.status
    except urllib.error.HTTPError as err:
        code = err.code
    meaning = {
        200: "accepted", 202: "accepted, key check pending",
        400: "bad request", 403: "key not valid", 422: "URLs don't belong to the host",
        429: "too many requests",
    }.get(code, "unexpected")
    print(f"IndexNow answered {code} ({meaning}).")
    if code not in (200, 202):
        sys.exit(1)


if __name__ == "__main__":
    main()
