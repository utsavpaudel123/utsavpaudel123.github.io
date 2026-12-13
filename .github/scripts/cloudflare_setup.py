"""Set the portfolio's Cloudflare redirects and HTTPS setting.

Reads the API token from CLOUDFLARE_API_TOKEN and never prints it.
MODE=dry-run (default) only reads and prints the plan; MODE=apply makes the changes.
Safe to run again: anything already in place is left alone.
"""
import json, os, sys, urllib.request, urllib.error

API = "https://api.cloudflare.com/client/v4"
MAIN = "utsavpaudel.me"
ALT = "utsavpaudel.com.np"
PHASE = "http_request_dynamic_redirect"
WWW_EXPR = '(http.host eq "www.utsavpaudel.me")'
WWW_TARGET = 'concat("https://utsavpaudel.me", http.request.uri.path)'

TOKEN = os.environ.get("CLOUDFLARE_API_TOKEN", "").strip()
MODE = os.environ.get("MODE", "dry-run").strip()
APPLY = MODE == "apply"


class PermissionProblem(Exception):
    pass


def api(method, path, body=None, allow=(200,)):
    req = urllib.request.Request(API + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Authorization": "Bearer " + TOKEN,
                                          "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        try:
            data = json.load(e)
        except Exception:
            data = {"errors": [{"message": e.reason}]}
        if e.code in allow:
            return e.code, data
        msgs = "; ".join(f'{x.get("code")}: {x.get("message")}' for x in data.get("errors", []))
        if e.code in (401, 403):
            raise PermissionProblem(f"{method} {path} was refused ({e.code}) {msgs}")
        raise RuntimeError(f"{method} {path} failed ({e.code}) {msgs}")


def need(what, fn, *a, **k):
    try:
        return fn(*a, **k)
    except PermissionProblem as e:
        print(f"::error::The token is missing a permission: {what}. Details: {e}")
        sys.exit(2)


def zone_id(name):
    _, d = need(f"Zone Read on {name}", api, "GET", f"/zones?name={name}")
    if not d.get("result"):
        print(f"::error::The token can't see the zone {name}. Give it access to that zone.")
        sys.exit(2)
    return d["result"][0]["id"]


def entrypoint(zid, name):
    st, d = need(f"Single Redirect Rules (Dynamic Redirect) Read on {name}", api, "GET",
                 f"/zones/{zid}/rulesets/phases/{PHASE}/entrypoint", allow=(200, 404))
    return d["result"] if st == 200 else None


def show_rules(rs):
    if not rs or not rs.get("rules"):
        print("  redirect rules: none")
        return
    for r in rs["rules"]:
        fv = r.get("action_parameters", {}).get("from_value", {})
        print(f'  redirect rule "{r.get("description","")}" enabled={r.get("enabled", True)} '
              f'when {r.get("expression")} -> {fv.get("target_url")} '
              f'status={fv.get("status_code", "default 301")} keep_query={fv.get("preserve_query_string")}')


def rule_body(r, **from_value_changes):
    fv = dict(r["action_parameters"]["from_value"])
    fv.update(from_value_changes)
    body = {k: r[k] for k in ("action", "expression", "description", "enabled") if k in r}
    body["action_parameters"] = {**r["action_parameters"], "from_value": fv}
    return body


def always_https(zid, name, changes):
    _, d = need(f"Zone Settings Read on {name}", api, "GET", f"/zones/{zid}/settings/always_use_https")
    cur = d["result"]["value"]
    print(f"  Always Use HTTPS: {cur}")
    if cur != "on":
        changes.append(f"{name}: turn Always Use HTTPS on")
        if APPLY:
            need(f"Zone Settings Edit on {name}", api, "PATCH",
                 f"/zones/{zid}/settings/always_use_https", {"value": "on"})


def show_www_dns(zid):
    try:
        _, d = api("GET", f"/zones/{zid}/dns_records?name=www.{MAIN}")
        for r in d.get("result", []):
            print(f'  DNS www: {r["type"]} -> {r["content"]} proxied={r.get("proxied")}')
        if not d.get("result"):
            print("  DNS www: no record found")
        elif not any(r.get("proxied") for r in d["result"]):
            print("::warning::www.utsavpaudel.me is not proxied (grey cloud), so a Cloudflare redirect rule won't run for it.")
    except PermissionProblem:
        print("  DNS www: token has no DNS Read access (skipped, not needed)")


def main_zone(changes):
    print(f"== {MAIN}")
    zid = zone_id(MAIN)
    show_www_dns(zid)
    rs = entrypoint(zid, MAIN)
    show_rules(rs)
    want_fv = {"target_url": {"expression": WWW_TARGET}, "status_code": 301, "preserve_query_string": True}
    want = {"action": "redirect", "expression": WWW_EXPR, "enabled": True,
            "description": "Redirect www to the main domain (SEO)",
            "action_parameters": {"from_value": want_fv}}
    existing = [r for r in (rs or {}).get("rules", []) if "www.utsavpaudel.me" in r.get("expression", "")
                and r.get("action") == "redirect"]
    if existing:
        r = existing[0]
        fv = r["action_parameters"]["from_value"]
        if fv.get("status_code", 301) == 301 and fv.get("preserve_query_string") and r.get("enabled", True):
            print("  www redirect: already in place")
        else:
            changes.append(f"{MAIN}: update the existing www redirect to 301 and keep query strings")
            if APPLY:
                need(f"Single Redirect Rules Edit on {MAIN}", api, "PATCH",
                     f'/zones/{zid}/rulesets/{rs["id"]}/rules/{r["id"]}',
                     rule_body(r, status_code=301, preserve_query_string=True) | {"enabled": True})
    else:
        changes.append(f"{MAIN}: add a 301 redirect from www.{MAIN} to https://{MAIN}, keeping path and query")
        if APPLY:
            if rs:
                need(f"Single Redirect Rules Edit on {MAIN}", api, "POST",
                     f'/zones/{zid}/rulesets/{rs["id"]}/rules', want)
            else:
                need(f"Single Redirect Rules Edit on {MAIN}", api, "PUT",
                     f"/zones/{zid}/rulesets/phases/{PHASE}/entrypoint", {"rules": [want]})
    always_https(zid, MAIN, changes)


def alt_zone(changes):
    print(f"== {ALT}")
    zid = zone_id(ALT)
    rs = entrypoint(zid, ALT)
    show_rules(rs)
    found = False
    for r in (rs or {}).get("rules", []):
        fv = r.get("action_parameters", {}).get("from_value", {})
        if r.get("action") == "redirect" and r.get("enabled", True) and fv.get("status_code") == 302:
            found = True
            changes.append(f'{ALT}: change redirect rule "{r.get("description","")}" from 302 to 301 (target unchanged)')
            if APPLY:
                need(f"Single Redirect Rules Edit on {ALT}", api, "PATCH",
                     f'/zones/{zid}/rulesets/{rs["id"]}/rules/{r["id"]}', rule_body(r, status_code=301))
    try:
        _, d = api("GET", f"/zones/{zid}/pagerules")
        for p in d.get("result", []):
            for a in p.get("actions", []):
                if a.get("id") == "forwarding_url":
                    v = a.get("value", {})
                    print(f'  page rule {p["targets"][0]["constraint"]["value"]} -> {v.get("url")} '
                          f'status={v.get("status_code")} ({p.get("status")})')
                    if v.get("status_code") == 302 and p.get("status") == "active":
                        found = True
                        changes.append(f"{ALT}: change page rule forwarding from 302 to 301 (target unchanged)")
                        if APPLY:
                            acts = [dict(x, value={**x["value"], "status_code": 301}) if x is a else x
                                    for x in p["actions"]]
                            need(f"Page Rules Edit on {ALT}", api, "PATCH",
                                 f'/zones/{zid}/pagerules/{p["id"]}', {"actions": acts})
    except PermissionProblem:
        print("  page rules: token has no Page Rules Read access (skipped)")
    if not found:
        print("  no 302 redirect found in redirect rules or page rules; nothing to change here")
    always_https(zid, ALT, changes)


def main():
    if not TOKEN:
        print("::error::CLOUDFLARE_API_TOKEN is empty. Add it under Settings > Secrets and variables > Actions.")
        sys.exit(2)
    print(f"Mode: {MODE}")
    changes = []
    main_zone(changes)
    alt_zone(changes)
    print("\n== Plan" if not APPLY else "\n== Changes made")
    for c in changes or ["nothing to change"]:
        print("  - " + c)


if __name__ == "__main__":
    main()
