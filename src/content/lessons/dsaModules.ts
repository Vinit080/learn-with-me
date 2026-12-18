import type { LessonDocument } from '@/domain/types/lesson';

interface DsaSeedMeta {
  id: string;
  title: string;
  prereqs: string[];
  objectives: string[];
  conceptMarkdown: string;
  javaCode: string;
  exampleExplanation: string;
  complexity: string;
  mermaid: string;
  diagramDesc: string;
  pitfalls: string[];
  qa: Array<{ question: string; answer: string }>;
  mcqs: Array<{
    prompt: string;
    options: [string, string, string, string];
    correctIndex: 0 | 1 | 2 | 3;
    explanation: string;
  }>;
  exercises: string[];
}

const DSA_SPECS: DsaSeedMeta[] = [
  {
    id: 'dsa-arrays-hashing',
    title: 'Arrays & Hashing',
    prereqs: ['Java primitives and loops', 'Big-O notation basics'],
    objectives: [
      'Translate O(n^2) nested pair scans into O(n) hash-map complement lookups',
      'Use fixed-size int[26] frequency arrays vs HashMap<Character, Integer>',
      'Apply prefix sums to answer subarray sum queries in O(1) after O(n) preprocessing',
    ],
    conceptMarkdown: `Arrays give **O(1)** random access by index because elements occupy contiguous memory. When an algorithm searches for a matching value, complement, or frequency in an unsorted array, scanning linearly costs O(n) per query—resulting in O(n^2) overall.\n\nA **HashMap** or **HashSet** trades O(n) auxiliary space for amortized **O(1)** insert and lookup. In Java, prefer \`HashMap<Integer, Integer>\` for arbitrary integers and \`int[26]\` when keys are strictly lowercase ASCII letters (\`'a'..'z'\`). For contiguous subarray sums, a running prefix sum combined with a frequency map counts target subarrays in a single pass.`,
    javaCode: `import java.util.HashMap;
import java.util.Map;

public class TwoSumPattern {
    public static int[] findPairIndices(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int need = target - nums[i];
            if (seen.containsKey(need)) {
                return new int[] { seen.get(need), i };
            }
            seen.put(nums[i], i);
        }
        return new int[0];
    }
}`,
    exampleExplanation:
      'Store value -> index as we iterate left-to-right. Checking `target - nums[i]` before inserting avoids reusing the same index twice.',
    complexity:
      'Time: O(n) expected single pass (O(n^2) worst-case under adversarial hash collisions). Space: O(n) for the map, or O(1) when using a fixed 26-slot array.',
    mermaid: `flowchart LR
  A["Read nums[i]"] --> B["need = target - nums[i]"]
  B --> C{"seen.containsKey(need)?"}
  C -- Yes --> D["Return stored index & i"]
  C -- No --> E["seen.put(nums[i], i)"]`,
    diagramDesc:
      'Flowchart showing single-pass hash complement check: compute target minus current element, check map, return pair if present or store current index.',
    pitfalls: [
      'Inserting nums[i] into the map before checking for complement, which falsely pairs an element with itself when 2 * nums[i] == target.',
      'Forgetting integer overflow when computing sums of large int values (use long for prefix sums).',
      'Using Arrays.asList on primitive int[] which wraps the array as a single object instead of List<Integer>.',
    ],
    qa: [
      {
        question: 'When should you choose int[26] over HashMap<Character, Integer>?',
        answer:
          'When inputs are guaranteed lowercase English letters, int[26] avoids boxing Character/Integer objects and hash computations, giving predictable O(1) space and lower constant factors.',
      },
      {
        question: 'Why does HashMap lookup degrade in worst-case Java?',
        answer:
          'If many keys collide into the same bucket, Java 8+ treeifies buckets above threshold 8 into balanced trees, bounding worst-case bucket lookup to O(log n) for Comparable keys.',
      },
    ],
    mcqs: [
      {
        prompt: 'Why do we check seen.containsKey(target - nums[i]) BEFORE calling seen.put(nums[i], i)?',
        options: [
          'To avoid reusing the same array element twice when 2 * nums[i] == target',
          'Because HashMap rejects duplicate keys',
          'To keep the array sorted in place',
          'To reduce space complexity to O(1)',
        ],
        correctIndex: 0,
        explanation:
          'Checking before inserting ensures index i only matches strictly earlier indices j < i.',
      },
      {
        prompt: 'What is the time and auxiliary space complexity of counting subarray sums equal to K with a prefix-sum HashMap?',
        options: ['O(n log n) time, O(1) space', 'O(n) time, O(n) space', 'O(n^2) time, O(1) space', 'O(n) time, O(1) space'],
        correctIndex: 1,
        explanation:
          'Each element updates the running prefix sum and performs O(1) map operations, storing at most n+1 prefix sums.',
      },
      {
        prompt: 'Before iterating an array in a prefix-sum frequency map, which initial entry must be seeded?',
        options: ['map.put(1, 0)', 'map.put(0, 1)', 'map.put(-1, 1)', 'No initial entry is needed'],
        correctIndex: 1,
        explanation:
          'Seeding prefix sum 0 with count 1 accounts for subarrays starting at index 0 whose sum directly equals k.',
      },
      {
        prompt: 'Which Java collection provides O(1) expected membership checks with no duplicate values?',
        options: ['TreeSet', 'LinkedList', 'HashSet', 'PriorityQueue'],
        correctIndex: 2,
        explanation:
          'HashSet uses hashing for expected O(1) contains/add, whereas TreeSet is O(log n).',
      },
      {
        prompt: 'What happens if you sort a copy of an array to solve Two Sum for indices?',
        options: [
          'Original indices are lost unless you store (value, originalIndex) pairs',
          'Sorting makes HashMap unnecessary with O(1) time',
          'Time complexity improves to O(log n)',
          'Space complexity drops to O(1) automatically',
        ],
        correctIndex: 0,
        explanation:
          'Sorting mutates element positions, so returning original indices requires tracking pairs or using a HashMap.',
      },
    ],
    exercises: [
      'Solve D001 (Two Sum), D002 (Contains Duplicate), D003 (Valid Anagram) in Java without copying solutions.',
      'Write a short trace showing why prefixSumMap.put(0, 1) is required on [3, 4] with k = 7.',
    ],
  },
  {
    id: 'dsa-strings',
    title: 'Strings',
    prereqs: ['dsa-arrays-hashing'],
    objectives: [
      'Avoid O(n^2) string concatenation in loops using StringBuilder',
      'Compare char arrays, two-pointer palindrome scans, and expand-around-center',
    ],
    conceptMarkdown: `In Java, \`String\` is **immutable**. Appending inside a loop with \`s += ch\` allocates a brand-new character array each iteration, turning an O(n) scan into **O(n^2)** time and memory churn. Always accumulate characters in a \`StringBuilder\`.\n\nCommon string patterns include two-pointer palindrome verification (skipping non-alphanumeric characters cleanly), character frequency signatures for grouping anagrams, and expand-around-center for palindromic substrings.`,
    javaCode: `public class PalindromeHelper {
    public static boolean isAlphaNumericPalindrome(String s) {
        int left = 0, right = s.length() - 1;
        while (left < right) {
            while (left < right && !Character.isLetterOrDigit(s.charAt(left))) left++;
            while (left < right && !Character.isLetterOrDigit(s.charAt(right))) right--;
            if (Character.toLowerCase(s.charAt(left)) != Character.toLowerCase(s.charAt(right))) {
                return false;
            }
            left++;
            right--;
        }
        return true;
    }
}`,
    exampleExplanation:
      'Two pointers move inward in O(n) time and O(1) extra space without allocating a filtered copy of the string.',
    complexity: 'Time: O(n) single pass. Space: O(1) auxiliary when scanning in place.',
    mermaid: `flowchart LR
  L["left = 0"] --> M{"Skip non-alnum & compare lower(left) == lower(right)"}
  M -- Mismatch --> F["Return false"]
  M -- Match --> N["left++, right-- until left >= right"]`,
    diagramDesc: 'Two pointers converging from both ends of a string while skipping punctuation.',
    pitfalls: [
      'Using == instead of .equals() when comparing Java String values.',
      'Concatenating Strings in a loop inside O(n) algorithms, causing O(n^2) time.',
      'Assuming Unicode strings have only ASCII characters when sizing a fixed array.',
    ],
    qa: [
      {
        question: 'Why is String immutable in Java?',
        answer:
          'Immutability enables String pool sharing, thread safety without synchronization, and cached hashCode values for HashMap keys.',
      },
    ],
    mcqs: [
      {
        prompt: 'What is the time complexity of building a length-n string by calling res += ch in a Java loop?',
        options: ['O(1)', 'O(n)', 'O(n log n)', 'O(n^2)'],
        correctIndex: 3,
        explanation: 'Each concatenation copies all previously accumulated characters: 1 + 2 + ... + n = O(n^2).',
      },
      {
        prompt: 'Which class avoids O(n^2) copies when constructing strings in a single thread?',
        options: ['StringBuilder', 'StringTokenizer', 'Scanner', 'Character'],
        correctIndex: 0,
        explanation: 'StringBuilder maintains a resizable internal buffer with amortized O(1) append.',
      },
      {
        prompt: 'How many potential palindrome centers exist in a string of length n?',
        options: ['n', '2n - 1', 'n^2', 'n / 2'],
        correctIndex: 1,
        explanation: 'There are n odd-length centers (single chars) and n - 1 even-length centers (between chars).',
      },
      {
        prompt: 'What does s1 == s2 check for two Java String objects?',
        options: ['Lexicographical order', 'Character equality', 'Reference identity', 'Length equality'],
        correctIndex: 2,
        explanation: '== compares object references; use .equals() for character content.',
      },
      {
        prompt: 'Which approach checks palindrome validity in O(1) extra space?',
        options: ['Reversing into a new String', 'Two inward pointers', 'Stack of all characters', 'Recursion with substring()'],
        correctIndex: 1,
        explanation: 'Left and right index pointers avoid allocating extra buffers or call frames.',
      },
    ],
    exercises: ['Refactor any loop string concatenation to StringBuilder and trace memory allocations.'],
  },
  {
    id: 'dsa-two-pointers-sliding-window',
    title: 'Two Pointers & Sliding Window',
    prereqs: ['dsa-strings'],
    objectives: [
      'Maintain fixed and variable-length sliding window invariants in O(n)',
      'Prove amortized O(n) bounds when each pointer advances at most n times',
    ],
    conceptMarkdown: `Sliding window converts nested subarray checks into a single monotonic pass. A **fixed window** keeps \`right - left + 1 == k\`, adding \`nums[right]\` and subtracting \`nums[left]\` as it slides.\n\nA **variable window** expands \`right\` to gather elements until an invariant breaks (or a requirement is satisfied), then shrinks \`left\` until the invariant holds again. Because neither \`left\` nor \`right\` ever moves backward, total pointer steps are bounded by \`2n\` = **O(n)**.`,
    javaCode: `import java.util.HashMap;
import java.util.Map;

public class VariableWindow {
    public static int longestUniqueSubstring(String s) {
        Map<Character, Integer> lastSeen = new HashMap<>();
        int left = 0, best = 0;
        for (int right = 0; right < s.length(); right++) {
            char c = s.charAt(right);
            if (lastSeen.containsKey(c)) {
                left = Math.max(left, lastSeen.get(c) + 1);
            }
            lastSeen.put(c, right);
            best = Math.max(best, right - left + 1);
        }
        return best;
    }
}`,
    exampleExplanation:
      'Jumping left via Math.max(left, lastSeen.get(c) + 1) guarantees left never moves backward into previously invalidated characters.',
    complexity: 'Time: O(n) amortized. Space: O(min(n, alphabetSize)).',
    mermaid: `flowchart LR
  R["Expand right++"] --> I{"Window invariant valid?"}
  I -- Yes --> U["Update best answer"]
  I -- No --> L["Shrink left++ until valid"] --> U`,
    diagramDesc: 'Variable sliding window loop alternating right expansion and left shrinkage.',
    pitfalls: [
      'Setting left = lastSeen.get(c) + 1 without Math.max(left, ...), allowing left to jump backward.',
      'Using sliding window with negative numbers for target-sum problems where monotonicity fails.',
    ],
    qa: [
      {
        question: 'Why does sliding window fail for subarray sum == k when negative numbers exist?',
        answer:
          'Negative numbers break monotonicity: expanding right can decrease the sum and shrinking left can increase it, so you cannot safely discard states.',
      },
    ],
    mcqs: [
      {
        prompt: 'Why is a nested while (invalid) { left++; } inside for (right) still O(n) overall?',
        options: [
          'left only moves forward at most n times across the entire execution',
          'Because Java JIT skips inner loops',
          'Because right resets to 0 on each shrink',
          'Because the window size never exceeds 2',
        ],
        correctIndex: 0,
        explanation: 'Both pointers monotonically traverse 0..n-1, giving at most 2n increments.',
      },
      {
        prompt: 'When tracking duplicate characters in a window, why use Math.max(left, lastIndex + 1)?',
        options: [
          'To ensure left never moves backward to a stale index before the current window',
          'To skip uppercase characters',
          'To avoid IndexOutOfBoundsException',
          'To double the window size',
        ],
        correctIndex: 0,
        explanation: 'Characters seen before the current left boundary must not pull left backward.',
      },
      {
        prompt: 'Two pointers on a sorted array to find a pair summing to target relies on what property?',
        options: ['Hashing', 'Monotonic sum change when moving left or right', 'Random pivots', 'Recursion'],
        correctIndex: 1,
        explanation: 'Increasing left increases the sum; decreasing right decreases the sum.',
      },
      {
        prompt: 'Which problem requires prefix sum + HashMap instead of sliding window?',
        options: [
          'Max sum subarray of size k',
          'Longest substring without repeating characters',
          'Count subarrays summing to k with negative values',
          'Minimum size subarray sum with positive integers',
        ],
        correctIndex: 2,
        explanation: 'Negative integers break window monotonicity.',
      },
      {
        prompt: 'In a fixed window of size k, when right reaches index k - 1, what is the window length?',
        options: ['k - 1', 'k', 'k + 1', '0'],
        correctIndex: 1,
        explanation: 'From index 0 to k - 1 inclusive contains (k - 1) - 0 + 1 = k elements.',
      },
    ],
    exercises: ['Trace left and right values step-by-step on "abba" using longestUniqueSubstring.'],
  },
  {
    id: 'dsa-linked-lists',
    title: 'Linked Lists',
    prereqs: ['dsa-two-pointers-sliding-window'],
    objectives: [
      'Eliminate head edge cases using a dummy sentinel node',
      'Apply Floyd fast/slow pointers and iterative 3-pointer reversal in O(1) space',
    ],
    conceptMarkdown: `Linked lists store nodes scattered in memory connected via \`next\` references. Insertion or deletion given a predecessor pointer is **O(1)**, while indexed lookup is **O(n)**.\n\nTwo foundational patterns solve most interview questions: a **dummy head node** (eliminating special cases when modifying or removing the first node) and **fast/slow pointers** (finding the middle node, detecting cycles, or removing the n-th node from the end in one pass).`,
    javaCode: `public class ListReversal {
    static class ListNode {
        int val;
        ListNode next;
        ListNode(int val) { this.val = val; }
    }

    public static ListNode reverse(ListNode head) {
        ListNode prev = null, curr = head;
        while (curr != null) {
            ListNode next = curr.next;
            curr.next = prev;
            prev = curr;
            curr = next;
        }
        return prev;
    }
}`,
    exampleExplanation: 'Saving curr.next before rewiring curr.next = prev prevents losing the rest of the list.',
    complexity: 'Time: O(n). Space: O(1) iterative (recursive reversal uses O(n) call stack).',
    mermaid: `flowchart LR
  D["dummy -> head"] --> S["slow (+1), fast (+2)"]
  S --> C["Cycle if fast == slow; middle if fast hits null"]`,
    diagramDesc: 'Fast and slow pointer progression from dummy head to detect cycles or middle node.',
    pitfalls: [
      'Dereferencing fast.next.next without checking fast != null && fast.next != null.',
      'Creating an accidental cycle when reordering or merging nodes by forgetting to null-terminate the tail.',
    ],
    qa: [
      {
        question: 'Why does a dummy node simplify list deletion or merge?',
        answer:
          'It guarantees a non-null predecessor even when the original head is removed or replaced, so you return dummy.next uniformly.',
      },
    ],
    mcqs: [
      {
        prompt: 'What condition must be checked in a fast/slow pointer loop advancing fast by 2?',
        options: [
          'fast != null && fast.next != null',
          'slow.next != null',
          'fast.next.next != null',
          'head != null only once',
        ],
        correctIndex: 0,
        explanation: 'Both fast and fast.next must be non-null before accessing fast.next.next.',
      },
      {
        prompt: 'What is the auxiliary space complexity of iterative in-place linked list reversal?',
        options: ['O(n)', 'O(log n)', 'O(1)', 'O(n^2)'],
        correctIndex: 2,
        explanation: 'Only three pointer variables (prev, curr, next) are allocated.',
      },
      {
        prompt: 'How do you find the n-th node from the end in a single pass?',
        options: [
          'Advance lead pointer n steps ahead of trail pointer from dummy, then move both until lead hits end',
          'Reverse the list twice',
          'Store all nodes in an ArrayList',
          'Use binary search',
        ],
        correctIndex: 0,
        explanation: 'Maintaining an n-node gap places trail directly before the target node.',
      },
      {
        prompt: 'In Floyd cycle detection, once slow == fast inside the cycle, how do you find the cycle start?',
        options: [
          'Reset slow to head and advance both slow and fast by 1 until they meet',
          'Return fast.next immediately',
          'Advance fast by 3',
          'Count list length first',
        ],
        correctIndex: 0,
        explanation: 'The distance from head to cycle entry equals the distance from meeting point to entry modulo cycle length.',
      },
      {
        prompt: 'Why use a dummy node when merging two sorted lists?',
        options: [
          'To sort values faster',
          'To avoid branching on whether the merged head is null',
          'To convert singly to doubly linked list',
          'To enable O(1) random indexing',
        ],
        correctIndex: 1,
        explanation: 'tail starts at dummy, and every append simply sets tail.next.',
      },
    ],
    exercises: ['Trace reversing [1 -> 2 -> 3] pointer by pointer.'],
  },
  {
    id: 'dsa-stacks-queues',
    title: 'Stacks & Queues',
    prereqs: ['dsa-linked-lists'],
    objectives: [
      'Model LIFO validation and expression parsing with ArrayDeque',
      'Use monotonic stacks to compute next greater/smaller elements in O(n)',
    ],
    conceptMarkdown: `Stacks (**LIFO**) and Queues (**FIFO**) constrain access to ends so push/pop stay **O(1)**. In Java, prefer \`ArrayDeque<T>\` over legacy \`Stack<T>\` (which extends \`Vector\` and acquires coarse synchronization locks on every call).\n\nA **monotonic stack** maintains elements in strictly increasing or decreasing order. When an incoming value violates the order, elements are popped and resolved immediately—meaning every item is pushed once and popped at most once (**O(n)** total).`,
    javaCode: `import java.util.ArrayDeque;
import java.util.Deque;

public class MonotonicStack {
    public static int[] nextGreater(int[] nums) {
        int[] ans = new int[nums.length];
        Deque<Integer> stack = new ArrayDeque<>();
        for (int i = nums.length - 1; i >= 0; i--) {
            while (!stack.isEmpty() && stack.peek() <= nums[i]) {
                stack.pop();
            }
            ans[i] = stack.isEmpty() ? -1 : stack.peek();
            stack.push(nums[i]);
        }
        return ans;
    }
}`,
    exampleExplanation:
      'Iterating right-to-left keeps candidates strictly greater than nums[i] on top of the stack.',
    complexity: 'Time: O(n) amortized (each element pushed and popped at most once). Space: O(n).',
    mermaid: `flowchart LR
  X["Incoming nums[i]"] --> W{"stack.peek() <= nums[i]?"}
  W -- Yes --> P["Pop smaller element"] --> W
  W -- No --> A["Record top as next greater & push nums[i]"]`,
    diagramDesc: 'Monotonic decreasing stack popping dominated elements before pushing current.',
    pitfalls: [
      'Using legacy java.util.Stack instead of ArrayDeque.',
      'Forgetting to check stack.isEmpty() before peek() or pop().',
    ],
    qa: [
      {
        question: 'Why does Java recommend ArrayDeque over Stack?',
        answer:
          'ArrayDeque is non-synchronized, backed by a resizable circular array, and avoids Vector locking overhead.',
      },
    ],
    mcqs: [
      {
        prompt: 'Which Java class is preferred for single-threaded stack and queue operations?',
        options: ['java.util.Stack', 'java.util.Vector', 'java.util.ArrayDeque', 'java.util.Hashtable'],
        correctIndex: 2,
        explanation: 'ArrayDeque provides O(1) amortized head/tail operations without Vector lock overhead.',
      },
      {
        prompt: 'Why is a monotonic stack algorithm O(n) despite having a while loop inside a for loop?',
        options: [
          'Each element is pushed once and popped at most once',
          'The inner loop runs at most log n times per step',
          'It sorts the input in O(1)',
          'Stack size is capped at 10',
        ],
        correctIndex: 0,
        explanation: 'Amortized push+pop count across the entire array is <= 2n.',
      },
      {
        prompt: 'What should a monotonic stack store when you need distances (like Daily Temperatures)?',
        options: ['Values only', 'Array indices', 'Sorted copies', 'Boolean flags'],
        correctIndex: 1,
        explanation: 'Storing indices lets you look up nums[idx] AND compute index differences i - idx.',
      },
      {
        prompt: 'At the end of Valid Parentheses, what proves all brackets matched?',
        options: ['stack.size() == 1', 'stack.isEmpty()', 'stack.peek() == ")"', 'No exception thrown'],
        correctIndex: 1,
        explanation: 'Unclosed opening brackets remain on the stack unless checked.',
      },
      {
        prompt: 'Which order does a Queue process elements for BFS?',
        options: ['LIFO', 'FIFO', 'Random', 'Priority descending'],
        correctIndex: 1,
        explanation: 'FIFO ensures nodes are explored in increasing distance layers.',
      },
    ],
    exercises: ['Trace nextGreater on [2, 1, 5, 3, 6] from right to left.'],
  },
  {
    id: 'dsa-binary-search',
    title: 'Binary Search',
    prereqs: ['dsa-stacks-queues'],
    objectives: [
      'Write overflow-safe mid = left + (right - left) / 2 with clear loop invariants',
      'Apply binary search on answer spaces (monotonic feasibility predicates)',
    ],
    conceptMarkdown: `Binary search halves a sorted or **monotonic** search space each step for **O(log n)** runtime. The hardest part is eliminating off-by-one infinite loops.\n\nPick one invariant and stick to it: either closed \`[left, right]\` with \`while (left <= right)\`, or half-open \`[left, right)\` with \`while (left < right)\` for lower-bound / feasibility searches ("first true"). Binary search on answer works whenever a monotonic \`canFinish(capacity)\` predicate switches from false to true.`,
    javaCode: `public class BinarySearchTemplates {
    public static int lowerBound(int[] nums, int target) {
        int left = 0, right = nums.length;
        while (left < right) {
            int mid = left + (right - left) / 2;
            if (nums[mid] >= target) right = mid;
            else left = mid + 1;
        }
        return left;
    }
}`,
    exampleExplanation:
      'Half-open [left, right) converges cleanly to the first index where nums[mid] >= target without infinite loops.',
    complexity: 'Time: O(log n) iterations (or O(n log(maxAnswer)) for binary search on answer). Space: O(1).',
    mermaid: `flowchart LR
  M["mid = left + (right - left) / 2"] --> P{"feasible(mid)?"}
  P -- Yes --> L["Keep mid: right = mid"]
  P -- No --> R["Discard <= mid: left = mid + 1"]`,
    diagramDesc: 'Monotonic feasibility binary search narrowing half-open interval to first valid answer.',
    pitfalls: [
      'Computing (left + right) / 2 which overflows 32-bit int when left + right > Integer.MAX_VALUE.',
      'Writing right = mid inside while (left <= right) without adjusting, causing an infinite loop when left == right.',
    ],
    qa: [
      {
        question: 'How do you identify a "Binary Search on Answer" problem?',
        answer:
          'You are asked for the minimum capacity/speed/time (or maximum minimum distance) where feasibility is monotonic: if X works, all X+1 also work.',
      },
    ],
    mcqs: [
      {
        prompt: 'Why compute mid = left + (right - left) / 2 instead of (left + right) / 2?',
        options: [
          'It prevents signed 32-bit integer overflow when left + right exceeds Integer.MAX_VALUE',
          'It makes division faster',
          'It handles unsorted arrays',
          'It eliminates the need for a while loop',
        ],
        correctIndex: 0,
        explanation: 'Subtracting first guarantees the intermediate value stays within bounds.',
      },
      {
        prompt: 'In rotated sorted array search (no duplicates), how do you pick which half to search?',
        options: [
          'Check which half [left..mid] or [mid..right] is sorted, then test if target lies within that sorted range',
          'Always move left',
          'Sort the array first',
          'Only check mid == 0',
        ],
        correctIndex: 0,
        explanation: 'At least one side of mid is always monotonically sorted.',
      },
      {
        prompt: 'What is the worst-case time complexity of searching n elements with Binary Search?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 1,
        explanation: 'Search interval halves on every iteration.',
      },
      {
        prompt: 'In lowerBound with [left, right) and right = nums.length, what does left equal if target is larger than all elements?',
        options: ['-1', '0', 'nums.length', 'nums.length - 1'],
        correctIndex: 2,
        explanation: 'left converges to nums.length, the insertion position at the end.',
      },
      {
        prompt: 'What condition enables Binary Search on Answer?',
        options: [
          'Monotonic feasibility predicate over the answer range',
          'Input array must be sorted',
          'HashMap must be empty',
          'Graph must be bipartite',
        ],
        correctIndex: 0,
        explanation: 'False-then-true (or true-then-false) monotonicity lets binary search locate the boundary.',
      },
    ],
    exercises: ['Trace lowerBound on [1, 2, 2, 4] searching for target = 2 and target = 5.'],
  },
  {
    id: 'dsa-trees-bst',
    title: 'Trees & BST',
    prereqs: ['dsa-binary-search'],
    objectives: [
      'Implement DFS (preorder, inorder, postorder) and BFS level-order traversal',
      'Verify BST invariants with min/max bounds rather than immediate child checks',
    ],
    conceptMarkdown: `Binary trees are recursive structures where each node holds at most left and right children. **DFS** uses recursion (or an explicit stack) for depth/height, path sums, and lowest common ancestor; **BFS** uses a queue to process nodes level-by-level.\n\nIn a **Binary Search Tree (BST)**, every node in the left subtree is strictly smaller than the current node and every node in the right subtree is strictly larger—so validation requires passing \`(minBound, maxBound)\` down the recursion.`,
    javaCode: `public class ValidateBst {
    static class TreeNode {
        int val; TreeNode left, right;
        TreeNode(int v) { val = v; }
    }

    public static boolean isValid(TreeNode node, long min, long max) {
        if (node == null) return true;
        if (node.val <= min || node.val >= max) return false;
        return isValid(node.left, min, node.val)
            && isValid(node.right, node.val, max);
    }
}`,
    exampleExplanation:
      'Passing long bounds (Long.MIN_VALUE, Long.MAX_VALUE) handles Integer.MIN_VALUE / Integer.MAX_VALUE node values safely.',
    complexity: 'Time: O(n) visiting every node once. Space: O(h) recursion stack (O(log n) balanced, O(n) skewed).',
    mermaid: `flowchart TD
  R["Root (min, max)"] --> L["Left (min, root.val)"]
  R --> RG["Right (root.val, max)"]`,
    diagramDesc: 'BST range propagation narrowing upper bound on left child and lower bound on right child.',
    pitfalls: [
      'Checking only left.val < node.val < right.val, which misses invalid grandchildren across subtrees.',
      'Using int bounds instead of long when nodes can contain Integer.MIN_VALUE or Integer.MAX_VALUE.',
    ],
    qa: [
      {
        question: 'Which traversal yields sorted order in a valid BST?',
        answer: 'Inorder traversal (left -> node -> right) visits BST keys in ascending order.',
      },
    ],
    mcqs: [
      {
        prompt: 'Why is checking only node.left.val < node.val < node.right.val insufficient to validate a BST?',
        options: [
          'A node deep in the left subtree could still violate the root upper bound',
          'Because BSTs allow duplicate keys everywhere',
          'Because BFS is required instead of DFS',
          'Because trees have cycles',
        ],
        correctIndex: 0,
        explanation: 'Every descendant in the left subtree must be less than all ancestors for which it is in the left branch.',
      },
      {
        prompt: 'Which traversal visits a binary tree level by level from root downward?',
        options: ['Preorder DFS', 'Inorder DFS', 'Postorder DFS', 'BFS with a Queue'],
        correctIndex: 3,
        explanation: 'A FIFO queue explores all depth-d nodes before depth-(d+1).',
      },
      {
        prompt: 'What is the worst-case recursion space of DFS on an unbalanced n-node tree?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
        correctIndex: 2,
        explanation: 'A skewed chain tree has height n.',
      },
      {
        prompt: 'What traversal produces sorted output from a BST?',
        options: ['Preorder', 'Inorder', 'Postorder', 'Level-order'],
        correctIndex: 1,
        explanation: 'Inorder visits left subtree (smaller), root, then right subtree (larger).',
      },
      {
        prompt: 'In postorder traversal, when is the current node processed?',
        options: ['Before left', 'Between left and right', 'After both left and right children', 'Only on leaf nodes'],
        correctIndex: 2,
        explanation: 'Postorder processes children first, ideal for bottom-up height/diameter computation.',
      },
    ],
    exercises: ['Trace LCA (Lowest Common Ancestor) in both a general binary tree and a BST.'],
  },
  {
    id: 'dsa-heaps',
    title: 'Heaps',
    prereqs: ['dsa-trees-bst'],
    objectives: [
      'Maintain Top-K elements in O(n log k) using a size-k min-heap',
      'Use two balanced heaps (max-heap + min-heap) for streaming medians',
    ],
    conceptMarkdown: `A binary heap provides **O(1)** peek at the minimum (or maximum) element and **O(log n)** insert/extract. Java's \`PriorityQueue<T>\` is a **min-heap** by default.\n\nTo find the **K largest** elements without sorting all n items, keep a **min-heap of size K**: push each element and poll whenever \`pq.size() > k\`. Only the K largest survive, giving **O(n log k)** time and **O(k)** space.`,
    javaCode: `import java.util.PriorityQueue;

public class TopKHeap {
    public static int kthLargest(int[] nums, int k) {
        PriorityQueue<Integer> minHeap = new PriorityQueue<>();
        for (int n : nums) {
            minHeap.offer(n);
            if (minHeap.size() > k) minHeap.poll();
        }
        return minHeap.peek();
    }
}`,
    exampleExplanation: 'Evicting the smallest whenever size exceeds k leaves the k largest elements in the heap.',
    complexity: 'Time: O(n log k). Space: O(k).',
    mermaid: `flowchart LR
  N["Offer x to minHeap"] --> S{"size > k?"}
  S -- Yes --> P["Poll smallest"]
  S -- No --> K["Continue"]`,
    diagramDesc: 'Size-bounded min-heap retaining top K largest elements.',
    pitfalls: [
      'Using (a, b) -> b - a comparator which overflows if values span Integer.MIN_VALUE..MAX_VALUE; use Integer.compare(b, a).',
      'Confusing min-heap vs max-heap when choosing Top-K largest (use min-heap of size k) vs K smallest (use max-heap of size k).',
    ],
    qa: [
      {
        question: 'Why is building a heap bottom-up (heapify) O(n) rather than O(n log n)?',
        answer:
          'Most nodes are near the bottom of the tree and sift down only 0–2 levels; the geometric sum converges to O(n).',
      },
    ],
    mcqs: [
      {
        prompt: 'Which heap keeps the K largest elements in O(n log k) time?',
        options: [
          'A min-heap capped at size K',
          'A max-heap capped at size K',
          'A balanced BST of size n',
          'A FIFO Queue',
        ],
        correctIndex: 0,
        explanation: 'A size-K min-heap evicts the smallest element on overflow, leaving the K largest.',
      },
      {
        prompt: 'Why should a max-heap comparator in Java use (a, b) -> Integer.compare(b, a) instead of b - a?',
        options: [
          'b - a can overflow when subtracting large negative and positive ints',
          'Integer.compare runs in O(1) while subtraction is O(log n)',
          'PriorityQueue forbids lambdas with subtraction',
          'b - a sorts ascending',
        ],
        correctIndex: 0,
        explanation: 'Signed subtraction overflows when difference exceeds Integer.MAX_VALUE.',
      },
      {
        prompt: 'What is the time complexity of PriorityQueue.peek()?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 0,
        explanation: 'The root element sits at index 0 of the heap array.',
      },
      {
        prompt: 'How does Find Median from Data Stream stay O(log n) per insert?',
        options: [
          'Sort the array on each insert',
          'Maintain a lower max-heap and upper min-heap balanced within 1 element',
          'Keep a HashMap of counts',
          'Use a single Stack',
        ],
        correctIndex: 1,
        explanation: 'Two balanced heaps expose the middle 1 or 2 values at their tops in O(1).',
      },
      {
        prompt: 'What is the complexity of merging K sorted lists of total N elements with a min-heap?',
        options: ['O(N log K)', 'O(N * K)', 'O(K log N)', 'O(N)'],
        correctIndex: 0,
        explanation: 'Each of the N nodes is pushed and popped once from a heap of size at most K.',
      },
    ],
    exercises: ['Write a comparator for a K-closest-points max-heap using Long arithmetic.'],
  },
  {
    id: 'dsa-graphs',
    title: 'Graphs',
    prereqs: ['dsa-heaps'],
    objectives: [
      'Represent graphs with adjacency lists and run BFS/DFS with visited sets',
      'Implement Kahn topological sort, Union-Find (DSU), and Dijkstra shortest path',
    ],
    conceptMarkdown: `Graphs model arbitrary relationships \`G = (V, E)\`. Build an adjacency list \`List<List<Integer>>\` for sparse graphs (**O(V + E)** space).\n\nUse **BFS** for unweighted shortest paths and multi-source grid spreading, **DFS** for connected components and cycle detection, **Kahn's algorithm** (in-degree queue) for DAG topological ordering, **Disjoint Set Union** with path compression + union by rank for dynamic connectivity, and **Dijkstra** (min-heap) for non-negative weighted shortest paths.`,
    javaCode: `import java.util.*;

public class TopoSort {
    public static List<Integer> kahn(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        int[] indeg = new int[n];
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            indeg[e[1]]++;
        }
        Deque<Integer> q = new ArrayDeque<>();
        for (int i = 0; i < n; i++) if (indeg[i] == 0) q.offer(i);
        List<Integer> order = new ArrayList<>();
        while (!q.isEmpty()) {
            int u = q.poll();
            order.add(u);
            for (int v : adj.get(u)) if (--indeg[v] == 0) q.offer(v);
        }
        return order.size() == n ? order : List.of();
    }
}`,
    exampleExplanation:
      'If order.size() < n after Kahn\'s queue empties, a cycle prevented remaining nodes from reaching in-degree 0.',
    complexity: 'BFS/DFS/Kahn: O(V + E). Dijkstra: O((V + E) log V). DSU: O(alpha(V)) amortized.',
    mermaid: `flowchart LR
  Z["Nodes with indeg == 0"] --> Q["Enqueue"] --> P["Pop u, decrement neighbors"] --> C{"indeg[v] == 0?"} --> Q`,
    diagramDesc: "Kahn's topological sort processing zero-indegree frontier.",
    pitfalls: [
      'Marking nodes visited on pop instead of on enqueue in BFS, causing exponential duplicate pushes.',
      'Running Dijkstra on graphs with negative edge weights (use Bellman-Ford instead).',
    ],
    qa: [
      {
        question: 'How does Ascend itself validate your roadmap edges spreadsheet?',
        answer:
          "Ascend runs Kahn's topological sort across all imported nodes and edges to detect cycles before committing anything to IndexedDB.",
      },
    ],
    mcqs: [
      {
        prompt: 'In BFS, when should you mark a node as visited?',
        options: [
          'Immediately when pushing/enqueuing it',
          'After popping it from the queue',
          'Only after finishing all neighbors',
          'Never for undirected graphs',
        ],
        correctIndex: 0,
        explanation: 'Marking on enqueue prevents the same node from being queued multiple times.',
      },
      {
        prompt: 'In Kahn topological sort, what does order.size() < V indicate?',
        options: [
          'The graph is disconnected',
          'The graph contains at least one directed cycle',
          'All edges have weight 0',
          'The graph is a tree',
        ],
        correctIndex: 1,
        explanation: 'Nodes in a cycle never reach in-degree 0.',
      },
      {
        prompt: 'Which shortest-path algorithm fails when negative edge weights exist?',
        options: ['Bellman-Ford', 'Dijkstra', 'Floyd-Warshall', 'BFS on unweighted graphs'],
        correctIndex: 1,
        explanation: 'Dijkstra greedily finalizes the closest unvisited node assuming future paths only add non-negative weight.',
      },
      {
        prompt: 'What two optimizations make Disjoint Set Union near-O(1) per operation?',
        options: [
          'Sorting and hashing',
          'Path compression and union by rank/size',
          'Memoization and BFS',
          'Sliding window and dummy head',
        ],
        correctIndex: 1,
        explanation: 'Combined they achieve O(alpha(n)) amortized inverse Ackermann complexity.',
      },
      {
        prompt: 'What is the time complexity of DFS on an adjacency-list graph with V vertices and E edges?',
        options: ['O(V * E)', 'O(V + E)', 'O(V^2)', 'O(E log V)'],
        correctIndex: 1,
        explanation: 'Each vertex and edge is inspected a constant number of times.',
      },
    ],
    exercises: ['Implement Union-Find with union by size and trace finding connected components.'],
  },
  {
    id: 'dsa-recursion-backtracking',
    title: 'Recursion & Backtracking',
    prereqs: ['dsa-graphs'],
    objectives: [
      'Structure search trees using choose -> explore -> unchoose',
      'Prune duplicate branches on sorted inputs',
    ],
    conceptMarkdown: `Backtracking explores decision trees for subsets, permutations, combinations, and constraint satisfaction (N-Queens, Sudoku). At each step: **choose** a candidate, **explore** recursively, and **unchoose** (undo mutation) on return.\n\nWhen inputs contain duplicates, sort the array first and skip \`i > start && nums[i] == nums[i - 1]\` (for subsets/combinations) or check \`!used[i - 1]\` (for permutations) to avoid duplicate result sets.`,
    javaCode: `import java.util.*;

public class SubsetsBacktrack {
    public static List<List<Integer>> subsets(int[] nums) {
        List<List<Integer>> res = new ArrayList<>();
        backtrack(0, nums, new ArrayList<>(), res);
        return res;
    }

    private static void backtrack(int start, int[] nums, List<Integer> path, List<List<Integer>> res) {
        res.add(new ArrayList<>(path));
        for (int i = start; i < nums.length; i++) {
            path.add(nums[i]);
            backtrack(i + 1, nums, path, res);
            path.remove(path.size() - 1);
        }
    }
}`,
    exampleExplanation:
      'Copying `new ArrayList<>(path)` snapshots the current choice before path is mutated further.',
    complexity: 'Time: O(n * 2^n) for subsets; O(n * n!) for permutations. Space: O(n) recursion depth.',
    mermaid: `flowchart TD
  C["Choose candidate"] --> E["Recurse deeper"] --> U["Unchoose (remove last)"]`,
    diagramDesc: 'Backtracking lifecycle: choose, explore subtree, undo state.',
    pitfalls: [
      'Adding `path` directly via res.add(path) without copying, leaving all entries empty at the end.',
      'Forgetting to sort before applying duplicate-skip conditions.',
    ],
    qa: [
      {
        question: 'Why must you copy `path` when adding to `res`?',
        answer:
          'Because `path` is mutated in place across recursive calls; storing the reference causes every entry in `res` to reflect the final empty list.',
      },
    ],
    mcqs: [
      {
        prompt: 'Why does res.add(new ArrayList<>(path)) copy path?',
        options: [
          'Because path is mutated in place during backtracking',
          'To sort the elements',
          'To avoid stack overflow',
          'Because Java passes primitives by reference',
        ],
        correctIndex: 0,
        explanation: 'A snapshot copy prevents subsequent add/remove calls from altering saved answers.',
      },
      {
        prompt: 'How many subsets exist for a set of n distinct elements?',
        options: ['n^2', '2^n', 'n!', 'n log n'],
        correctIndex: 1,
        explanation: 'Each element is either included or excluded: 2 choices ^ n.',
      },
      {
        prompt: 'In Subsets II (with duplicates), what must happen before skipping nums[i] == nums[i - 1]?',
        options: ['Reverse the array', 'Sort the array', 'Hash all pairs', 'Build a heap'],
        correctIndex: 1,
        explanation: 'Sorting places identical elements adjacently so duplicate branches can be pruned.',
      },
      {
        prompt: 'What is the maximum call-stack depth for generating permutations of n items?',
        options: ['1', 'log n', 'n', 'n!'],
        correctIndex: 2,
        explanation: 'Each recursion level fixes one position out of n.',
      },
      {
        prompt: 'When does backtracking become Dynamic Programming?',
        options: [
          'When subproblems overlap and depend only on compact state without needing full paths',
          'Whenever sorting is used',
          'Whenever a loop is inside recursion',
          'Never',
        ],
        correctIndex: 0,
        explanation: 'Overlapping subproblems with optimal substructure can be memoized.',
      },
    ],
    exercises: ['Draw the full decision tree for subsets([1, 2, 2]) with duplicate pruning.'],
  },
  {
    id: 'dsa-greedy',
    title: 'Greedy',
    prereqs: ['dsa-recursion-backtracking'],
    objectives: [
      'Sort intervals by end time or start time appropriately',
      'Verify greedy choice with an exchange argument before coding',
    ],
    conceptMarkdown: `Greedy algorithms make a locally optimal choice at each step without backtracking. They are fast (**O(n)** or **O(n log n)** after sorting), but **not always valid**—always justify with an exchange argument.\n\nClassic valid greedy problems: Jump Game (tracking furthest reachable index), interval scheduling (sorting by earliest finish time to maximize non-overlapping intervals), and merging overlapping intervals (sorting by start time).`,
    javaCode: `import java.util.*;

public class IntervalGreedy {
    public static int eraseOverlapIntervals(int[][] intervals) {
        Arrays.sort(intervals, (a, b) -> Integer.compare(a[1], b[1]));
        int kept = 0, lastEnd = Integer.MIN_VALUE;
        for (int[] iv : intervals) {
            if (iv[0] >= lastEnd) {
                kept++;
                lastEnd = iv[1];
            }
        }
        return intervals.length - kept;
    }
}`,
    exampleExplanation:
      'Sorting by end time leaves maximum room for subsequent intervals; keeping non-overlapping intervals minimizes removals.',
    complexity: 'Time: O(n log n) due to sorting. Space: O(1) extra (or O(log n) sort stack).',
    mermaid: `flowchart LR
  S["Sort by end time"] --> K{"iv[0] >= lastEnd?"}
  K -- Yes --> A["Keep & update lastEnd = iv[1]"]
  K -- No --> D["Skip overlapping interval"]`,
    diagramDesc: 'Activity selection greedy scan sorted by interval finish time.',
    pitfalls: [
      'Sorting by start time for non-overlapping maximum count (counterexample: [1, 100], [2, 3], [4, 5]).',
      'Applying greedy to Coin Change with arbitrary coin denominations where DP is required.',
    ],
    qa: [
      {
        question: 'Why does greedy fail on Coin Change for coins [1, 3, 4] with target 6?',
        answer:
          'Greedy picks 4 + 1 + 1 (3 coins), whereas optimal is 3 + 3 (2 coins). Arbitrary coin systems lack the greedy-choice property.',
      },
    ],
    mcqs: [
      {
        prompt: 'To select the maximum number of non-overlapping intervals, how should you sort?',
        options: ['By start time ascending', 'By end time ascending', 'By length descending', 'By start time descending'],
        correctIndex: 1,
        explanation: 'Finishing earliest maximizes remaining timeline capacity.',
      },
      {
        prompt: 'To merge all overlapping intervals, how should you sort first?',
        options: ['By start time ascending', 'By end time descending', 'By interval length', 'No sort needed'],
        correctIndex: 0,
        explanation: 'Sorting by start ensures overlapping intervals appear contiguously.',
      },
      {
        prompt: 'Which problem CANNOT be solved greedily in general?',
        options: [
          'Fractional Knapsack',
          'Minimum coins for arbitrary denominations',
          'Jump Game reachability',
          'Activity selection',
        ],
        correctIndex: 1,
        explanation: '0/1 Knapsack and arbitrary coin denominations require DP.',
      },
      {
        prompt: 'What proof technique validates a greedy choice?',
        options: ['Master theorem', 'Exchange argument', 'Pumping lemma', 'Topological sort'],
        correctIndex: 1,
        explanation: 'Show any optimal solution can swap in the greedy choice without worsening cost.',
      },
      {
        prompt: 'What is the time complexity of most interval greedy algorithms?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(2^n)'],
        correctIndex: 1,
        explanation: 'Dominated by sorting O(n log n) followed by a single O(n) pass.',
      },
    ],
    exercises: ['Prove with a counterexample why sorting by interval length fails activity selection.'],
  },
  {
    id: 'dsa-dynamic-programming',
    title: 'Dynamic Programming',
    prereqs: ['dsa-greedy'],
    objectives: [
      'Define DP state, recurrence relation, base cases, and transition order',
      'Convert top-down memoization to space-optimized bottom-up tabulation',
    ],
    conceptMarkdown: `Dynamic Programming solves problems with **overlapping subproblems** and **optimal substructure**. Always derive four pieces explicitly before coding: (1) State meaning, (2) Transition recurrence, (3) Base cases, and (4) Answer location.\n\nStart with top-down recursion + memoization when transitions feel natural, then convert to bottom-up tabulation—often compressing 2D \`dp[i][j]\` down to a 1D rolling array when row \`i\` depends only on row \`i - 1\`.`,
    javaCode: `public class CoinChangeMin {
    public static int coinChange(int[] coins, int amount) {
        int[] dp = new int[amount + 1];
        java.util.Arrays.fill(dp, amount + 1);
        dp[0] = 0;
        for (int a = 1; a <= amount; a++) {
            for (int c : coins) {
                if (c <= a) {
                    dp[a] = Math.min(dp[a], dp[a - c] + 1);
                }
            }
        }
        return dp[amount] > amount ? -1 : dp[amount];
    }
}`,
    exampleExplanation:
      'Initializing sentinel to amount + 1 avoids Integer.MAX_VALUE + 1 overflow when adding 1.',
    complexity: 'Time: O(amount * coins.length). Space: O(amount).',
    mermaid: `flowchart LR
  S["Define state dp[i]"] --> T["Recurrence from smaller states"] --> B["Base case dp[0]"] --> O["Space compression"]`,
    diagramDesc: 'Four-step DP derivation flow from state definition to space optimization.',
    pitfalls: [
      'Using Integer.MAX_VALUE as infinity sentinel and then computing dp[x] + 1, wrapping negative!',
      'Iterating 0/1 knapsack capacity forward instead of backward in 1D space-compressed DP (which reuses the same item infinitely).',
    ],
    qa: [
      {
        question: 'In 1D 0/1 Knapsack, why iterate capacity from target down to weight[i]?',
        answer:
          'Iterating backward ensures dp[c - w] still reflects the previous item row (i - 1), preventing an item from being picked multiple times.',
      },
    ],
    mcqs: [
      {
        prompt: 'Why initialize dp[] to amount + 1 instead of Integer.MAX_VALUE in Coin Change?',
        options: [
          'Adding 1 to Integer.MAX_VALUE overflows to Integer.MIN_VALUE',
          'Java arrays cannot store Integer.MAX_VALUE',
          'It runs in O(1) time',
          'It avoids nested loops',
        ],
        correctIndex: 0,
        explanation: 'Overflowing to negative makes Math.min choose the unreachable sentinel.',
      },
      {
        prompt: 'In 1D 0/1 Knapsack, which direction should capacity c loop?',
        options: ['Low to high', 'High to low', 'Random order', 'Middle outward'],
        correctIndex: 1,
        explanation: 'High-to-low prevents reusing the same item within the same iteration.',
      },
      {
        prompt: 'What two properties make a problem suitable for Dynamic Programming?',
        options: [
          'Sorted keys and hashing',
          'Overlapping subproblems and optimal substructure',
          'Negative weights and cycles',
          'Fixed window size',
        ],
        correctIndex: 1,
        explanation: 'Memoizing overlapping subproblems eliminates redundant exponential work.',
      },
      {
        prompt: 'What is the time and space complexity of standard Longest Common Subsequence on lengths m, n?',
        options: ['O(m + n) time', 'O(m * n) time, O(min(m, n)) optimized space', 'O(2^n)', 'O(m log n)'],
        correctIndex: 1,
        explanation: 'Each cell depends only on current and previous rows.',
      },
      {
        prompt: 'When is top-down memoization preferable to bottom-up tabulation?',
        options: [
          'When only a sparse fraction of reachable states is visited',
          'When recursion depth is 10^6',
          'When space must be O(1)',
          'Never',
        ],
        correctIndex: 0,
        explanation: 'Top-down skips unreachable states, though deep recursion risks stack overflow.',
      },
    ],
    exercises: ['Convert 2D 0/1 Knapsack to 1D and verify loop direction on [weight=2, val=5], cap=4.'],
  },
  {
    id: 'dsa-bit-manipulation',
    title: 'Bit Manipulation',
    prereqs: ['dsa-dynamic-programming'],
    objectives: [
      'Use XOR identities (a ^ a == 0, a ^ 0 == a) to isolate unique values',
      'Count set bits with Brian Kernighan n & (n - 1) and handle signed shifts safely',
    ],
    conceptMarkdown: `Bitwise operators execute in **O(1)** CPU cycles. Key identities:\n- **XOR cancellation**: \`x ^ x = 0\`, \`x ^ 0 = x\`, commutative & associative.\n- **Clear lowest set bit**: \`n & (n - 1)\` drops the rightmost \`1\` bit—useful for \`isPowerOfTwo\` and counting set bits in O(popcount).\n- **Java unsigned right shift**: use \`>>>\` (logical shift) instead of \`>>\` (arithmetic shift) when shifting negative 32-bit ints down to 0.`,
    javaCode: `public class BitPatterns {
    public static int countBitsSet(int n) {
        int count = 0;
        while (n != 0) {
            n &= (n - 1);
            count++;
        }
        return count;
    }
}`,
    exampleExplanation: 'Each iteration clears one set bit; even for negative two-complement ints, n != 0 terminates cleanly.',
    complexity: 'Time: O(number of set bits) <= 32 = O(1). Space: O(1).',
    mermaid: `flowchart LR
  N["n != 0"] --> C["n = n & (n - 1), count++"] --> N`,
    diagramDesc: "Brian Kernighan's bit-clearing loop.",
    pitfalls: [
      'Using while (n > 0) with >> on negative ints in Java (arithmetic shift keeps sign bit 1 and loops forever!).',
      'Forgetting operator precedence: bitwise & and ^ have LOWER precedence than == in Java.',
    ],
    qa: [
      {
        question: 'Why does (x & 1 == 0) fail to compile in Java?',
        answer:
          '== binds tighter than &, so Java parses x & (1 == 0). Always write ((x & 1) == 0).',
      },
    ],
    mcqs: [
      {
        prompt: 'What does n & (n - 1) compute for a positive integer n?',
        options: [
          'Sets all bits to 1',
          'Clears the lowest (rightmost) set bit',
          'Doubles n',
          'Flips all bits',
        ],
        correctIndex: 1,
        explanation: 'Subtracting 1 flips trailing zeros and the lowest 1 bit; ANDing clears that bit.',
      },
      {
        prompt: 'Which Java operator performs an unsigned (zero-fill) right shift?',
        options: ['>>', '>>>', '<<', '^'],
        correctIndex: 1,
        explanation: '>>> shifts 0 into the sign bit regardless of whether n is negative.',
      },
      {
        prompt: 'What is the result of (a ^ b ^ a)?',
        options: ['0', 'a', 'b', 'a + b'],
        correctIndex: 2,
        explanation: 'XOR is associative/commutative and a ^ a == 0, leaving 0 ^ b == b.',
      },
      {
        prompt: 'Why should you parenthesize ((mask & bit) != 0) in Java?',
        options: [
          '!= has higher precedence than & in Java',
          'Java requires extra parentheses around ints',
          'To prevent overflow',
          'It changes signedness',
        ],
        correctIndex: 0,
        explanation: 'Without parentheses, Java attempts mask & (bit != 0), which is a type error.',
      },
      {
        prompt: 'How do you test if positive n > 0 is a power of two in O(1)?',
        options: ['(n & (n - 1)) == 0', '(n | 1) == 0', '(n ^ 1) == 0', 'n % 2 == 0'],
        correctIndex: 0,
        explanation: 'Powers of two have exactly one set bit.',
      },
    ],
    exercises: ['Verify Single Number XOR trace on [4, 1, 2, 1, 2] in binary.'],
  },
];

export const DSA_MODULE_LESSONS: LessonDocument[] = DSA_SPECS.map((spec) => ({
  id: spec.id,
  version: '1.0.0',
  kind: 'dsa_module',
  title: spec.title,
  prerequisites: spec.prereqs,
  learningObjectives: spec.objectives,
  sections: [
    { heading: 'Core Concepts & Invariants', bodyMarkdown: spec.conceptMarkdown },
  ],
  workedExamples: [
    {
      title: `${spec.title} — Reference Java Pattern`,
      language: 'java',
      code: spec.javaCode,
      explanation: spec.exampleExplanation,
    },
  ],
  complexityOrTradeoffs: spec.complexity,
  diagram: {
    mermaid: spec.mermaid,
    accessibleDescription: spec.diagramDesc,
  },
  pitfalls: spec.pitfalls,
  interviewQA: spec.qa,
  recallQuestions: spec.mcqs.map((q, idx) => ({
    id: `${spec.id}-q${idx + 1}`,
    ...q,
  })),
  exercises: spec.exercises,
  references: [
    { title: 'Java Official Learning', url: 'https://dev.java/learn/' },
    { title: 'LeetCode Problemset', url: 'https://leetcode.com/problemset/' },
  ],
}));
