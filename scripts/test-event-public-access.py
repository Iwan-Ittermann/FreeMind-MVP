"""Read-only regression check: a known event draft is hidden by the Data API.

Run: python3 scripts/test-event-public-access.py <existing-draft-slug>
Uses the project's publishable credentials, never a privileged credential.
"""
import json
import os
import sys
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen


def main():
    if len(sys.argv) != 2:
        raise SystemExit("Supply a draft slug confirmed in the database first.")
    values = dict(os.environ)
    for line in Path(".env").read_text().splitlines():
        if line.startswith("VITE_") and "=" in line:
            key, value = line.split("=", 1)
            values.setdefault(key, value.strip().strip('\"').strip("'"))
    key = values["VITE_SUPABASE_PUBLISHABLE_KEY"]
    url = values["VITE_SUPABASE_URL"].rstrip("/") + "/rest/v1/events?"
    headers = {"apikey": key, "Authorization": "Bearer " + key}

    def read(params):
        with urlopen(Request(url + urlencode(params), headers=headers)) as response:
            return json.load(response)

    # This assertion fails under the old unrestricted read policy.
    assert read({"select": "slug,phase", "slug": "eq." + sys.argv[1]}) == [], \
        "A known private draft is publicly readable"
    rows = read({"select": "slug,phase", "order": "slug"})
    assert all(row["phase"] in {"preregistration", "live", "ended"} for row in rows), \
        "A non-public event phase is readable"
    print("PASS: known draft hidden; public results contain only public phases")


if __name__ == "__main__":
    main()