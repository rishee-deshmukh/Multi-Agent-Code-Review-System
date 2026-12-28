import re
from collections import Counter

LINE = re.compile(r'"(?P<method>[A-Z]+) (?P<path>\S+) [^"]*" (?P<status>\d{3}) ')


def summarize(path, top=10):
    statuses = Counter()
    failures = Counter()
    with open(path, encoding="utf-8", errors="replace") as handle:
        for line in handle:
            match = LINE.search(line)
            if not match:
                continue
            status = int(match["status"])
            statuses[status] += 1
            if status >= 500:
                failures[match["path"]] += 1
    return statuses, failures.most_common(top)

# @note clean: streams the file, compiles the pattern once
