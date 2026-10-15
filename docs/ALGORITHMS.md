# Algorithms

Complexity and properties live in one place, `src/lib/engine/registry.ts`, and are shown in the UI and the guide page. Tests check the claims that can be checked.

| Algorithm | Best | Average | Worst | Space | Stable | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Bubble | O(n) | O(n²) | O(n²) | O(1) | yes | early exit when a pass makes no swap |
| Selection | O(n²) | O(n²) | O(n²) | O(1) | no | at most n−1 swaps |
| Insertion | O(n) | O(n²) | O(n²) | O(1) | yes | shifts via writes |
| Merge | O(n log n) | O(n log n) | O(n log n) | O(n) | yes | ties go left; writes, no swaps |
| Quick | O(n log n) | O(n log n) | O(n²) | O(log n) | no | Lomuto, last-element pivot; sorted input is the worst case |
| Heap | O(n log n) | O(n log n) | O(n log n) | O(1) | no | |
| Shell | O(n log n) | gap-dependent | O(n²) | O(1) | no | gaps n/2, n/4, … 1 |
| Counting | O(n+k) | O(n+k) | O(n+k) | O(n+k) | yes | integers only; k ≤ 100,000 |
| Radix (LSD, base 10) | O(d(n+b)) | same | same | O(n+b) | yes | integers only; negatives via offset |
| Bucket | O(n+k) | O(n+k)* | O(n²) | O(n+k) | yes | *assumes roughly uniform data; inner bucket sorts are not animated |

## How the claims are verified (`algorithms.test.ts`)

- Every algorithm against a reference sort: fixed edge cases, 300 random arrays, 500-element arrays.
- Stability: elements carry a payload (`key*1000+index`); stable algorithms must match a stable reference on 300 inputs. Algorithms documented as unstable must have a real counter-example.
- Counted operations: bubble and insertion use n−1 comparisons on sorted input; selection uses exactly n(n−1)/2; quick sort is quadratic on sorted input; merge ≤ n⌈log₂n⌉; heap ≤ 2n log₂ n.
- Event shapes: Counting, Radix, Bucket make zero comparisons; Merge, Insertion, Shell never swap.

Space and average-case figures that cannot be counted directly come from standard references and are not machine-checked.
