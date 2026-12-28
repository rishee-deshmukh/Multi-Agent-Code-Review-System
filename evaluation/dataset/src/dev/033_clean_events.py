from collections import Counter


def count_by_day(events):
    return Counter(event["timestamp"][:10] for event in events)


def busiest_days(events, top=3):
    return count_by_day(events).most_common(top)

# @note clean, plain style: single pass with Counter over ISO 8601 timestamps
