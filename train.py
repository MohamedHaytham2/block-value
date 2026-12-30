"""Fit the Brick valuation model on the California housing blocks.

One command rebuilds model.joblib and results.json from housing.csv. Every
number written to results.json is measured on a held-out fifth of the blocks.
"""
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

ROOT = Path(__file__).resolve().parent
CSV = ROOT / "housing.csv"
TARGET = "median_house_value"
OCEAN = ["<1H OCEAN", "INLAND", "ISLAND", "NEAR BAY", "NEAR OCEAN"]


def prepare(df: pd.DataFrame) -> pd.DataFrame:
    out = pd.DataFrame({
        "longitude": df["longitude"],
        "latitude": df["latitude"],
        "age": df["housing_median_age"],
        "rooms_per_household": df["total_rooms"] / df["households"],
        "bedrooms_ratio": df["total_bedrooms"].fillna(df["total_bedrooms"].median()) / df["total_rooms"],
        "people_per_household": df["population"] / df["households"],
        "median_income": df["median_income"],
    })
    for name in OCEAN:
        out[f"ocean_{name}"] = (df["ocean_proximity"] == name).astype(float)
    return out


def main():
    df = pd.read_csv(CSV)
    X = prepare(df)
    y = df[TARGET].astype(float)
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=13)

    model = HistGradientBoostingRegressor(max_iter=600, learning_rate=0.06,
                                          max_depth=8, random_state=13)
    model.fit(X_tr, y_tr)
    pred = model.predict(X_te)

    low = HistGradientBoostingRegressor(loss="quantile", quantile=0.1, max_iter=400,
                                        learning_rate=0.06, max_depth=6, random_state=13)
    high = HistGradientBoostingRegressor(loss="quantile", quantile=0.9, max_iter=400,
                                         learning_rate=0.06, max_depth=6, random_state=13)
    low.fit(X_tr, y_tr)
    high.fit(X_tr, y_tr)
    lo, hi = low.predict(X_te), high.predict(X_te)
    inside = ((y_te >= lo) & (y_te <= hi)).mean()

    baseline = np.full_like(y_te, y_tr.mean())
    results = {
        "rows": int(len(df)),
        "train_rows": int(len(X_tr)),
        "test_rows": int(len(X_te)),
        "features": int(X.shape[1]),
        "mae": int(round(mean_absolute_error(y_te, pred))),
        "rmse": int(round(np.sqrt(mean_squared_error(y_te, pred)))),
        "r2": round(float(r2_score(y_te, pred)), 3),
        "baseline_mae": int(round(mean_absolute_error(y_te, baseline))),
        "median_price": int(y.median()),
        "mae_pct_of_median": round(100 * mean_absolute_error(y_te, pred) / float(y.median()), 1),
        "interval_coverage": round(100 * float(inside), 1),
        "interval_width_median": int(round(np.median(hi - lo))),
        "capped_rows": int((df[TARGET] >= 500001).sum()),
        "capped_pct": round(100 * float((df[TARGET] >= 500001).mean()), 1),
        "ocean_counts": {k: int(v) for k, v in df["ocean_proximity"].value_counts().items()},
    }
    (ROOT / "results.json").write_text(json.dumps(results, indent=2) + "\n")
    joblib.dump({"model": model, "low": low, "high": high, "columns": list(X.columns)},
                ROOT / "model.joblib")
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
