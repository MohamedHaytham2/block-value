"""Download the California housing blocks used by train.py."""
import sys
import urllib.request
from pathlib import Path

URL = ("https://raw.githubusercontent.com/ageron/handson-ml2/master/"
       "datasets/housing/housing.csv")
OUT = Path(__file__).resolve().parent / "housing.csv"


def main():
    if OUT.exists() and OUT.stat().st_size > 100_000:
        print(f"{OUT.name} already here, {OUT.stat().st_size:,} bytes")
        return
    print("downloading ...")
    urllib.request.urlretrieve(URL, OUT)
    print(f"wrote {OUT.name}, {OUT.stat().st_size:,} bytes")


if __name__ == "__main__":
    sys.exit(main())
