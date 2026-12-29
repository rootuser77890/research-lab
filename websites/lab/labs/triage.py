import csv
from collections import Counter
from datetime import datetime
from pathlib import Path
with Path(__file__).with_name("events.csv").open() as f:
    rows = list(csv.DictReader(f))
def seconds(x):
    return datetime.strptime(x, "%H:%M:%S")
def lag(row):
    return (seconds(row["ReceivedUTC"]) - seconds(row["EventUTC"])).total_seconds()
if __name__ == "__main__":
    print(Counter(r["Host"] for r in rows))
    for row in sorted(rows,key=lag,reverse=True):
        print(lag(row),row["Event"])
