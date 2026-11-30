import json
import os
import tempfile
import unittest
from reel_cut import build_edit_plan, generate_ass_subtitles, build_ffmpeg_command


class TestReelCut(unittest.TestCase):
    def test_edit_plan_cuts_silences_fillers_retakes_under_60s(self):
        with open("sample-transcript.json", "r", encoding="utf-8") as f:
            data = json.load(f)
        plan = build_edit_plan(data["segments"])
        self.assertLessEqual(plan["estimatedReelSec"], 60.0)
        reasons = [s["cut_reason"] for s in plan["segments"] if not s["keep"]]
        self.assertTrue(any("silence" in r for r in reasons))
        self.assertTrue(any("filler" in r for r in reasons))
        self.assertTrue(any("repeated" in r for r in reasons))
        self.assertGreaterEqual(plan["keptCount"], 4)

        with tempfile.TemporaryDirectory() as td:
            ass_file = os.path.join(td, "caps.ass")
            generate_ass_subtitles(plan, ass_file)
            with open(ass_file, "r", encoding="utf-8") as af:
                txt = af.read()
            self.assertIn("\\k", txt)
            cmd = build_ffmpeg_command("raw-video.mp4", plan, ass_file, os.path.join(td, "out.mp4"))
            self.assertEqual(cmd[0], "ffmpeg")
            self.assertIn("1080:1920", " ".join(cmd))


if __name__ == "__main__":
    unittest.main()
