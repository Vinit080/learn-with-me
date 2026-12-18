import type { DsaProblemGuidance } from '@/domain/types/lesson';

const SPECIFIC_DSA_GUIDANCE: Record<string, DsaProblemGuidance> = {
  D001: {
    taskId: 'D001',
    patternHint: 'Complement HashMap lookup in a single left-to-right pass',
    edgeCases: ['Negative numbers', 'Same value used twice at distinct indices [3,3]', 'Never pair index i with itself'],
    hints: [
      'For each nums[i], what exact value need = target - nums[i] would complete the pair?',
      'Store value -> index in a HashMap<Integer, Integer> so checking need takes O(1).',
      'Check map.containsKey(need) BEFORE calling map.put(nums[i], i).',
    ],
    targetComplexity: 'O(n) time, O(n) space',
  },
  D002: {
    taskId: 'D002',
    patternHint: 'HashSet seen-element check',
    edgeCases: ['Empty or single-element array', 'Negative integers', 'Duplicates at start vs end'],
    hints: [
      'Sorting takes O(n log n); can you detect repeats in O(n) using extra space?',
      'Maintain a HashSet<Integer> of values seen so far.',
      'If !seen.add(num), return true immediately.',
    ],
    targetComplexity: 'O(n) time, O(n) space',
  },
  D003: {
    taskId: 'D003',
    patternHint: 'Fixed int[26] frequency balance array',
    edgeCases: ['Different lengths (return false immediately)', 'Repeated characters like "aacc" vs "ccac"'],
    hints: [
      'Two strings are anagrams iff every character appears with identical multiplicity.',
      'For lowercase English letters, an int[26] array avoids sorting O(n log n).',
      'Increment counts[s.charAt(i) - \'a\'] and decrement counts[t.charAt(i) - \'a\'], then verify all 26 entries equal 0.',
    ],
    targetComplexity: 'O(n) time, O(1) space (26-slot array)',
  },
};

const NODE_PATTERN_DEFAULTS: Record<string, Omit<DsaProblemGuidance, 'taskId'>> = {
  'dsa-arrays-hashing': {
    patternHint: 'Frequency HashMap/HashSet, prefix sums, or in-place array indexing',
    edgeCases: ['Empty/single element', 'Duplicate values', '32-bit int sum overflow (use long)'],
    hints: [
      'Check whether sorting O(n log n) or a HashMap/HashSet O(n) removes the inner loop.',
      'For subarray sums, consider prefixSum[r] - prefixSum[l-1] == k.',
      'Trace on small duplicate/negative inputs before coding.',
    ],
    targetComplexity: 'O(n) or O(n log n) time',
  },
  'dsa-strings': {
    patternHint: 'StringBuilder, two-pointer palindrome scan, or int[26]/int[128] frequency table',
    edgeCases: ['Empty string', 'Non-alphanumeric chars', 'Case sensitivity'],
    hints: [
      'Avoid String += char in loops; use StringBuilder or char[].',
      'Compare characters from both ends or expand around center for palindromes.',
      'Check ASCII range assumptions before sizing frequency arrays.',
    ],
    targetComplexity: 'O(n) time',
  },
  'dsa-two-pointers-sliding-window': {
    patternHint: 'Monotonic left/right pointers or fixed/variable sliding window',
    edgeCases: ['Window shrinks below left', 'All identical chars', 'k > array length'],
    hints: [
      'Identify the exact window invariant (e.g. unique count <= k or sum >= target).',
      'Expand right one step per iteration, then shrink left while invariant is violated/satisfied.',
      'Update best result only when the window invariant holds.',
    ],
    targetComplexity: 'O(n) amortized time',
  },
  'dsa-linked-lists': {
    patternHint: 'Dummy sentinel head + fast/slow pointers or prev/curr/next rewiring',
    edgeCases: ['null head', '1-node list', 'Cycle tail / deleting head node'],
    hints: [
      'Introduce a dummy node before head to unify head-modification cases.',
      'Check fast != null && fast.next != null before advancing fast.next.next.',
      'Save curr.next before mutating curr.next.',
    ],
    targetComplexity: 'O(n) time, O(1) extra space',
  },
  'dsa-stacks-queues': {
    patternHint: 'ArrayDeque LIFO/FIFO or monotonic increasing/decreasing stack storing indices',
    edgeCases: ['Empty stack before peek/pop', 'Unclosed brackets at end', 'Equal adjacent elements'],
    hints: [
      'Use Deque<Integer> = new ArrayDeque<>() instead of legacy Stack.',
      'For next greater/smaller, pop dominated indices while incoming element breaks monotonicity.',
      'Verify stack.isEmpty() when loop finishes.',
    ],
    targetComplexity: 'O(n) amortized time, O(n) space',
  },
  'dsa-binary-search': {
    patternHint: 'Sorted halving or monotonic feasibility search on answer space',
    edgeCases: ['Overflow in (l + r)/2 -> use l + (r - l)/2', 'Duplicates on boundaries', 'Empty array'],
    hints: [
      'Decide cleanly between closed [l, r] and half-open [l, r) bounds.',
      'If searching for a minimum feasible capacity/speed, write boolean canDo(mid) first.',
      'Verify loop terminates when r - l == 1.',
    ],
    targetComplexity: 'O(log n) or O(n log R) time',
  },
  'dsa-trees-bst': {
    patternHint: 'Recursive DFS (bottom-up postorder or top-down bounds) or queue BFS level traversal',
    edgeCases: ['null root', 'Skewed tree depth n', 'Integer.MIN_VALUE / MAX_VALUE in BST bounds'],
    hints: [
      'Identify whether information flows top-down (depth/bounds) or bottom-up (height/diameter/LCA).',
      'Pass long min/max bounds for BST validation.',
      'Use queue.size() snapshot per level in BFS.',
    ],
    targetComplexity: 'O(n) time, O(h) space',
  },
  'dsa-heaps': {
    patternHint: 'Size-K PriorityQueue min/max heap or two balanced heaps',
    edgeCases: ['k == 1 or k == n', 'Comparator subtraction overflow -> use Integer.compare', 'Empty heap peek'],
    hints: [
      'For K largest, keep a min-heap of size K and poll whenever size > K.',
      'Use Integer.compare(b, a) for max-heaps.',
      'For K-way merge, push the head of each sorted stream alongside its source index.',
    ],
    targetComplexity: 'O(n log k) time, O(k) space',
  },
  'dsa-graphs': {
    patternHint: 'Adjacency list + BFS shortest path / DFS visited / Kahn topo sort / Union-Find / Dijkstra',
    edgeCases: ['Disconnected components', 'Cycles', 'Self-loops or 0-indexed vs 1-indexed vertices'],
    hints: [
      'Mark nodes visited ON ENQUEUE in BFS to avoid duplicate pushes.',
      'For dependencies/courses, try Kahn\'s in-degree queue.',
      'For weighted non-negative shortest paths, use Dijkstra with PriorityQueue<int[]>.',
    ],
    targetComplexity: 'O(V + E) or O((V + E) log V) time',
  },
  'dsa-recursion-backtracking': {
    patternHint: 'Choose -> Explore -> Unchoose state tree with sorted duplicate pruning',
    edgeCases: ['Mutating shared path list without new ArrayList<>(path) copy', 'Duplicate candidates'],
    hints: [
      'Sort input first if duplicates must not yield duplicate combinations.',
      'Skip i > start && nums[i] == nums[i - 1] at the same tree depth.',
      'Always copy path when recording a base-case solution.',
    ],
    targetComplexity: 'Exponential search tree pruned early',
  },
  'dsa-greedy': {
    patternHint: 'Sort by end or start time + local exchange invariant',
    edgeCases: ['Touching intervals [1,2] and [2,3]', 'Negative values', 'Single element'],
    hints: [
      'Test sorting by end time vs start time on a 3-interval counterexample.',
      'Track a running invariant (furthest reachable index or lastEnd).',
      'Verify with Integer.compare in comparator.',
    ],
    targetComplexity: 'O(n log n) time',
  },
  'dsa-dynamic-programming': {
    patternHint: 'State definition + transition recurrence + base case + rolling 1D optimization',
    edgeCases: ['Overflow on INF + 1 -> use amount + 1 or long', '1D 0/1 knapsack backward capacity loop'],
    hints: [
      'Write the plain English meaning of dp[i] (or dp[i][j]) first.',
      'Identify base cases dp[0] and whether transitions iterate forward or backward.',
      'Optimize 2D table to 1D only after verifying recurrence.',
    ],
    targetComplexity: 'Polynomial O(states * transitions)',
  },
  'dsa-bit-manipulation': {
    patternHint: 'XOR cancellation (a ^ a == 0), n & (n - 1) lowest-bit clear, unsigned >>> shift',
    edgeCases: ['Negative ints with >> vs >>>', 'Operator precedence of & / ^ vs =='],
    hints: [
      'Parenthesize bitwise expressions like ((x & 1) == 0).',
      'Use n & (n - 1) to clear or count set bits cleanly.',
      'Use >>> for zero-fill right shifts in Java.',
    ],
    targetComplexity: 'O(1) / O(32) time, O(1) space',
  },
};

export function getDsaGuidanceForTask(taskId: string, nodeId: string): DsaProblemGuidance {
  const specific = SPECIFIC_DSA_GUIDANCE[taskId];
  if (specific) return specific;
  const fallback = NODE_PATTERN_DEFAULTS[nodeId] ?? NODE_PATTERN_DEFAULTS['dsa-arrays-hashing']!;
  return {
    taskId,
    ...fallback,
  };
}
