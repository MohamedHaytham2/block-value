"""Checks for the Brick page."""
import json
import unittest

import app as brick


class BrickTests(unittest.TestCase):
    def test_frame_matches_the_model_columns(self):
        frame = brick.frame_from({})
        self.assertEqual(list(frame.columns), brick.COLUMNS)

    def test_value_is_positive_and_ordered(self):
        out = brick.value_of(brick.frame_from({}))
        self.assertGreater(out["value"], 0)
        self.assertLessEqual(out["low"], out["value"])
        self.assertGreaterEqual(out["high"], out["value"])

    def test_richer_block_is_worth_more(self):
        poor = brick.value_of(brick.frame_from({"income": 1.5}))
        rich = brick.value_of(brick.frame_from({"income": 9.0}))
        self.assertGreater(rich["value"], poor["value"] + 100000)

    def test_coast_beats_inland_at_the_same_income(self):
        inland = brick.value_of(brick.frame_from({"ocean": "INLAND", "longitude": -119.6, "latitude": 36.5}))
        coast = brick.value_of(brick.frame_from({"ocean": "NEAR BAY", "longitude": -122.2, "latitude": 37.8}))
        self.assertGreater(coast["value"], inland["value"])

    def test_drivers_are_named_and_sorted(self):
        frame = brick.frame_from({"income": 8.0, "age": 50})
        base = brick.value_of(frame)["value"]
        out = brick.drivers(frame, base)
        self.assertTrue(out)
        self.assertEqual(out, sorted(out, key=lambda d: -abs(d["delta"])))

    def test_results_file_matches_the_model(self):
        results = json.loads((brick.ROOT / "results.json").read_text())
        self.assertEqual(results["rows"], 20640)
        self.assertGreater(results["r2"], 0.8)
        self.assertLess(results["mae"], results["baseline_mae"])

    def test_server_has_both_routes(self):
        self.assertTrue(hasattr(brick.Brick, "do_GET"))
        self.assertTrue(hasattr(brick.Brick, "do_POST"))


if __name__ == "__main__":
    unittest.main()
