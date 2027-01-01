"""Offline checks for the Pages-only Cloudflare snippet."""

import json
import os
from pathlib import Path
import re
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import build


class WebAnalyticsTest(unittest.TestCase):
    def test_deployment_scope(self):
        job = {
            "GITHUB_ACTIONS": "true",
            "GITHUB_REPOSITORY": "mayoukotonashi/scott-ma-site",
            "GITHUB_REF": "refs/heads/main",
            "SCOTT_MA_SITE_URL": "https://www.scott-ma.com",
        }
        with patch.dict(os.environ, job, clear=True):
            self.assertTrue(build.is_pages_deployment())
        for key, value in [
            ("GITHUB_ACTIONS", ""),
            ("GITHUB_REPOSITORY", "other/scott-ma-site"),
            ("GITHUB_REF", "refs/heads/review"),
            ("SCOTT_MA_SITE_URL", "https://preview.example.org"),
            ("SCOTT_MA_SITE_URL", ""),
        ]:
            with self.subTest(key=key, value=value), patch.dict(os.environ, {**job, key: value}, clear=True):
                self.assertFalse(build.is_pages_deployment())

    def test_single_beacon_and_full_page_loads_only(self):
        routes = ["", "privacy", "publications/homi", "reference/four-books"]
        original = "<html><body>Test</body></html>"
        with TemporaryDirectory() as tmp, patch.object(build, "OUTPUT", Path(tmp)):
            for route in routes + ["privacy_policy", "reference/agriculture"]:
                page = build.OUTPUT / route / "index.html"
                page.parent.mkdir(parents=True, exist_ok=True)
                page.write_text(original, encoding="utf-8")
            build.add_web_analytics(routes)
            for page in build.OUTPUT.rglob("index.html"):
                html = page.read_text(encoding="utf-8")
                if page.parent.name in {"privacy_policy", "agriculture"}:
                    self.assertEqual(html, original)
                    continue
                self.assertEqual(html.count("data-cf-beacon"), 1)
                self.assertIn("type='module' src='https://static.cloudflareinsights.com/beacon.min.js'", html)
                config = json.loads(re.search(r"data-cf-beacon='([^']+)'", html)[1])
                self.assertEqual(config["token"], "597f10e9b4084d51b9b1055e9ddd3973")
                self.assertIs(config["spa"], False)
                self.assertIn("<!-- End Cloudflare Web Analytics -->\n</body>", html)
            with self.assertRaises(ValueError):
                build.add_web_analytics(routes)
