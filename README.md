# Brick: what a California block is worth

A page that prices a census block group from twelve numbers and shows the band the real
price should fall in, not a single confident figure. English by default, with an العربية
switch that flips the page to RTL.

## What it does

* Set five inputs on one panel: how far the block is from the coast, median income, house
  age, rooms per household and people per household. Nothing to submit: every control feeds
  the model as you drag, and the price and its band redraw on the same frame.
* Returns an estimate, an 80% band from two quantile models, and how far the block sits
  from the state median.
* Ranks what moves the estimate, by re-running the model with each input nudged on its own
  (income +25%, rooms +20%, people +20%, age +10 years) and reporting the signed change.
* Prints the measured error, R squared and band coverage from the held-out blocks.

## How to run

```bash
pip install -r requirements.txt
python fetch_data.py   # downloads housing.csv, 1.4 MB
python train.py        # rebuilds model.joblib and results.json, about 5 seconds
python app.py          # http://127.0.0.1:8095
python -m unittest test_app -q
```

`model.joblib` and `results.json` are committed, so `python app.py` runs without the data.

## The data and the split

The 1990 California housing file: 20,640 census block groups, one row each, with the median
house value of the block as the target. A random 80/20 split (`random_state=13`) gives 16,512
rows to fit and 4,128 to test; every number below is measured on the 4,128.

## Measured result (4,128 held-out blocks)

| | Value |
| --- | --- |
| Mean absolute error | $29,626 |
| Root mean squared error | $45,420 |
| R squared | 0.847 |
| Mean error of always predicting the average | $91,606 |
| Mean error as a share of the median block | 16.5% |
| Median width of the 80% band | $79,450 |
| Real prices inside the 80% band | 71.2% |

The band is honest but not exact: a nominal 80% interval covers 71.2% of real prices here,
which means it is a little too narrow and should be read as a rough range.

## Limitations

* Block medians, not houses. The target is the median value of a block group, so it says
  nothing about an individual home's condition, view or renovation.
* 4.7% of the records are capped at $500,001 in the source file, so the model cannot tell
  the top of the market apart and the very expensive blocks are flattened.
* The data is from the 1990 census. It is a modelling exercise, not a current valuation.
* The band under-covers at 71.2% against a nominal 80%.
* The block's coordinates are fixed at 36.5N 119.6W and shown as a label, not something you
  drag; the latitude and longitude still go to the model, they are just not controls.

## In plain language

The model was shown 16,512 blocks with their median prices and learned which combinations of
income, location, age and crowding travel with expensive ones. Median income is the strongest
single signal by far: the page shows what happens to the estimate when that field is set back
to a typical value.

On blocks it never saw, it lands within about $29,600 of the real median on average, where
guessing the state average every time would be off by about $91,600. That is the whole claim.
It is not an appraisal, and it cannot see a single thing about the actual building.

## Files

```
app.py            the page, the API and the model loading, standard library only
train.py          the fit, the quantile models and every number above
test_app.py       seven checks: columns, ordering, income effect, coast effect, drivers, results
fetch_data.py     downloads housing.csv
static/           index.html, app.js, style.css
fonts/            Cairo, Regular and Bold, SIL Open Font License
results.json      the measured numbers the page prints
model.joblib      the fitted model
```

## Licence

Code MIT. Data: California housing, as distributed with Hands-On Machine Learning (original
source: StatLib). Font: Cairo, SIL OFL 1.1.
