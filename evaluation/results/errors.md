# Error analysis — multi_agent

Every false positive and false negative, for manual adjudication. A listed false positive that is in fact a real, unlabelled issue means the *label set* is incomplete — fix `dataset/src`, not the scorer.

## holdout/h03.js (clean)
- **FP** line 12: Inefficient Pagination (OFFSET) → `other` (medium)

## holdout/h14.py (clean)
- **FP** line 9: Path Traversal → `path_traversal` (high)

## holdout/h17.js (clean)
- **FP** line 10: Uncaught Exception Handling → `other` (high)

## holdout/h23.py
- **FP** line 15: Blocking synchronous system call → `sync_blocking` (critical)

## holdout/h34.py
- **FP** line 9: Connection overhead per request → `other` (high)

## holdout/h37.py
- **FP** line 14: Unbounded memory consumption → `other` (medium)

## holdout/h38.js
- **FP** line 6: Connection overhead per request → `other` (critical)

## holdout/h39.py
- **FP** line 9: Inefficient Session Lifecycle → `other` (high)

## holdout/h40.py
- **FP** line 6: Weak Password Hashing → `other` (critical)
- **FN** line 6: `weak_crypto` (medium)

## holdout/h43.py
- **FP** line 56: O(n*m) nested loop join → `quadratic` (critical)
- **FP** line 71: O(n*m log m) redundant sorting in loop → `repeated_work` (critical)
- **FN** line 67: `quadratic` (high)
- **FN** line 82: `repeated_work` (medium)

## holdout/h45.py
- **FP** line 66: O(n²) string concatenation → `quadratic` (medium)
- **FN** line 68: `string_concat_loop` (low)

## holdout/h46.js
- **FP** line 28: O(n²) nested loop in rankReadings → `quadratic` (critical)
- **FP** line 35: Synchronous I/O in request handler → `sync_blocking` (high)
- **FN** line 34: `repeated_work` (medium)
- **FN** line 40: `sync_blocking` (medium)

## holdout/h47.py
- **FP** line 35: OS Command Injection → `command_injection` (critical)
- **FP** line 55: Blocking I/O in Event Loop → `sync_blocking` (critical)
- **FN** line 42: `command_injection` (critical)
- **FN** line 53: `missing_validation` (medium)
- **FN** line 64: `sync_blocking` (medium)
