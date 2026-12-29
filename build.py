"""Builds aglc4-spans.xpi from plugin/ and writes updates.json with its version and hash."""
import hashlib, json, zipfile
from pathlib import Path

ROOT = Path(__file__).parent
REPO = "https://github.com/tbourne899/zotero-aglc4-complete"
manifest = json.loads((ROOT / "plugin/manifest.json").read_text(encoding="utf-8"))
zotero, version = manifest["applications"]["zotero"], manifest["version"]

(ROOT / "dist").mkdir(exist_ok=True)
xpi = ROOT / "dist/aglc4-spans.xpi"
with zipfile.ZipFile(xpi, "w", zipfile.ZIP_DEFLATED) as z:
    for name in ("manifest.json", "bootstrap.js"):
        # A fixed date and LF line endings, so the same source always gives the same hash.
        info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        z.writestr(info, (ROOT / "plugin" / name).read_bytes().replace(b"\r\n", b"\n"))

update = {
    "version": version,
    "update_link": f"{REPO}/releases/download/v{version}/aglc4-spans.xpi",
    "update_hash": "sha256:" + hashlib.sha256(xpi.read_bytes()).hexdigest(),
    "applications": {"zotero": {k: zotero[k] for k in ("strict_min_version", "strict_max_version")}},
}
(ROOT / "updates.json").write_text(json.dumps({"addons": {zotero["id"]: {"updates": [update]}}}, indent=2) + "\n", encoding="utf-8", newline="\n")
print("built", version, update["update_hash"])
