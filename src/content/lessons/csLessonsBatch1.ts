import { buildCsLesson, type CsLessonSeed } from '@/content/lessons/csLessonBuilder';
import type { LessonDocument } from '@/domain/types/lesson';

const BATCH_1_SEEDS: CsLessonSeed[] = [
  // Week 1 — Collections, Big-O, Git workflow (Day 1–3)
  {
    id: 'CS01-1',
    title: 'Java collections',
    prereqs: ['Java syntax, classes, and interfaces'],
    objectives: [
      'Choose among List (ArrayList vs LinkedList), Set (HashSet vs TreeSet), Map (HashMap vs LinkedHashMap), and Deque (ArrayDeque)',
      'Understand amortized O(1) resizing, fail-fast iterators, and hashCode/equals contracts',
    ],
    markdown: `The Java Collections Framework splits around **\`Collection\`** (\`List\`, \`Set\`, \`Queue\`/\`Deque\`) and **\`Map\`**. For nearly every everyday sequence, **\`ArrayList\`** beats \`LinkedList\` due to CPU cache locality and zero per-node pointer allocation.\n\nFor LIFO/FIFO structures, prefer **\`ArrayDeque\`** over legacy \`Stack\`. For key-value lookups, \`HashMap\` offers expected O(1) get/put; \`LinkedHashMap\` preserves insertion/access order (ideal for an LRU cache); \`TreeMap\` keeps keys sorted in O(log n). Always override **both** \`equals()\` and \`hashCode()\` on custom map keys.`,
    codeTitle: 'Selecting Right-Sized Java Collections',
    language: 'java',
    code: `import java.util.*;

public class CollectionsDemo {
    public static void main(String[] args) {
        List<String> items = new ArrayList<>();           // O(1) random access
        Deque<Integer> stack = new ArrayDeque<>();        // Prefer over Stack<Integer>
        Map<String, Integer> freq = new HashMap<>();      // O(1) expected lookup
        Set<String> ordered = new LinkedHashSet<>();      // Deduplicated + insertion order
        items.add("arrays");
        stack.push(42);
        freq.merge("arrays", 1, Integer::sum);
        ordered.addAll(items);
    }
}`,
    codeExplanation: 'Demonstrates modern non-legacy collection choices and Map.merge for clean frequency counting.',
    tradeoffs: 'ArrayList: O(1) get, amortized O(1) append, O(n) mid-insert. LinkedList: O(n) get, extra 24+ bytes/node overhead. HashMap: O(1) expected vs TreeMap O(log n) sorted.',
    mermaid: `flowchart TD
  C["Java Collections"] --> L["List: ArrayList"]
  C --> D["Deque: ArrayDeque"]
  C --> S["Set: HashSet / LinkedHashSet / TreeSet"]
  M["Map"] --> HM["HashMap / LinkedHashMap / TreeMap"]`,
    diagramDesc: 'Taxonomy mapping Collection and Map interfaces to concrete Java implementations.',
    pitfalls: [
      'Mutating a list inside a for-each loop directly (throws ConcurrentModificationException; use Iterator.remove() or removeIf).',
      'Overriding equals() without hashCode(), breaking HashMap/HashSet key lookups.',
    ],
    qaQuestion: 'Why is ArrayList almost always faster than LinkedList even for frequent insertions?',
    qaAnswer: 'ArrayList stores elements contiguously in memory so CPU cache lines prefetch neighbors; LinkedList chases heap pointers causing cache misses and high GC pressure.',
    mcqs: [
      {
        prompt: 'Which Java class replaces legacy java.util.Stack in single-threaded code?',
        options: ['Vector', 'ArrayDeque', 'HashSet', 'TreeMap'],
        correctIndex: 1,
        explanation: 'ArrayDeque avoids Vector synchronization overhead and is backed by a circular array.',
      },
      {
        prompt: 'What happens if you override equals() on a custom class used as a HashMap key without overriding hashCode()?',
        options: [
          'Two logically equal objects can return different hashCodes and miss each other in buckets',
          'Code fails to compile',
          'HashMap sorts keys instead',
          'NullPointerException is thrown on put()',
        ],
        correctIndex: 0,
        explanation: 'Equal objects MUST produce identical hashCode() values.',
      },
      {
        prompt: 'Which Map implementation preserves insertion (or access) order with O(1) expected operations?',
        options: ['HashMap', 'TreeMap', 'LinkedHashMap', 'Hashtable'],
        correctIndex: 2,
        explanation: 'LinkedHashMap threads a doubly-linked list across HashMap entries.',
      },
      {
        prompt: 'What is the lookup complexity of TreeMap.get(key)?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 1,
        explanation: 'TreeMap is a Red-Black self-balancing binary search tree.',
      },
      {
        prompt: 'What exception is thrown if you call list.remove(i) inside an enhanced for-each loop?',
        options: ['IndexOutOfBoundsException', 'ConcurrentModificationException', 'IllegalStateException', 'NoSuchElementException'],
        correctIndex: 1,
        explanation: 'Collections track modCount and fail-fast when modified outside the iterator.',
      },
    ],
    exercise: 'Write a 15-line Java snippet counting word frequencies with Map.merge and returning top-order keys via LinkedHashMap.',
  },
  {
    id: 'CS01-2',
    title: 'Arrays and strings',
    prereqs: ['CS01-1'],
    objectives: [
      'Explain contiguous array memory vs immutable Java String pool and StringBuilder',
      'Handle zero-copy subranges, char[] conversions, and Unicode code points safely',
    ],
    markdown: `Java arrays (\`int[]\`) have fixed length after allocation and store primitives inline without object-header overhead. Strings are backed internally by a \`final byte[]\` (Compact Strings since Java 9) and cached in the JVM String intern pool when written as literals.\n\nBecause Strings are immutable, loop concatenation with \`+\` copies the entire string each step (**O(n^2)**). Use \`StringBuilder\` for dynamic assembly and \`s.toCharArray()\` when mutating characters in place.`,
    codeTitle: 'In-Place Char Reverse with StringBuilder vs char[]',
    language: 'java',
    code: `public class StringMechanics {
    public static String reverseWords(String input) {
        String[] parts = input.trim().split("\\\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = parts.length - 1; i >= 0; i--) {
            sb.append(parts[i]);
            if (i > 0) sb.append(' ');
        }
        return sb.toString();
    }
}`,
    codeExplanation: 'Uses StringBuilder to reverse whitespace-separated tokens in O(n) time and space.',
    tradeoffs: 'StringBuilder is unsynchronized and fast; StringBuffer is synchronized and rarely needed.',
    mermaid: `flowchart LR
  I["Input String"] --> S["trim().split()"] --> B["Reverse append into StringBuilder"] --> O["toString() O(n)"]`,
    diagramDesc: 'Linear O(n) string word-reversal flow using StringBuilder.',
    pitfalls: [
      'Using == instead of .equals() to compare String contents.',
      'Forgetting String.trim() before split("\\\\s+"), leaving a leading empty token.',
    ],
    qaQuestion: 'How does Compact Strings in Java 9+ save memory?',
    qaAnswer: 'Strings containing only ISO-8859-1 / Latin-1 characters use 1 byte per char (LATIN1 coder) instead of 2 bytes per UTF-16 char.',
    mcqs: [
      {
        prompt: 'Why is StringBuilder preferred over String + inside loops?',
        options: [
          'String + allocates a new array each step (O(n^2)), whereas StringBuilder resizes amortizing to O(n)',
          'StringBuilder is immutable',
          'String + does not work in Java 17',
          'StringBuilder avoids heap allocation completely',
        ],
        correctIndex: 0,
        explanation: 'Appending to a resizable char/byte buffer avoids quadratic copying.',
      },
      {
        prompt: 'What does new String("abc") == "abc" evaluate to in Java?',
        options: ['true', 'false', 'Compile error', 'Depends on OS'],
        correctIndex: 1,
        explanation: 'new String() creates a distinct heap object outside the literal pool reference.',
      },
      {
        prompt: 'What is the time complexity of reading arr[k] in a Java int[]?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(k)'],
        correctIndex: 0,
        explanation: 'Address = base + k * elementSize.',
      },
      {
        prompt: 'Which method compares String content ignoring case?',
        options: ['equalsIgnoreCase()', '==', 'compareTo()', 'intern()'],
        correctIndex: 0,
        explanation: 'equalsIgnoreCase compares characters case-insensitively.',
      },
      {
        prompt: 'What happens when accessing index arr[arr.length]?',
        options: ['Returns 0', 'Returns null', 'Throws ArrayIndexOutOfBoundsException', 'Wraps to 0'],
        correctIndex: 2,
        explanation: 'Valid indices are 0 through arr.length - 1.',
      },
    ],
    exercise: 'Benchmark appending 20,000 chars with String += vs StringBuilder and observe the difference.',
  },
  {
    id: 'CS01-3',
    title: 'Time and space complexity',
    prereqs: ['CS01-2'],
    objectives: [
      'Derive Big-O time and auxiliary space including recursion call stacks',
      'Distinguish worst-case, average-case, and amortized O(1) bounds',
    ],
    markdown: `Asymptotic analysis measures how work scales as input size \`n\` grows, dropping constant factors and lower-order terms. Always distinguish **auxiliary space** (extra memory allocated by your algorithm, including recursion stack frames!) from **total input space**.\n\n**Amortized O(1)** (like \`ArrayList.add\`) means occasional O(n) doubling resizes average out to constant cost per operation over \`n\` appends.`,
    codeTitle: 'Analyzing Nested vs Logarithmic Loops',
    language: 'java',
    code: `// O(n log n) example: outer runs n times, inner halves j each step
void analyze(int n) {
    int ops = 0;
    for (int i = 0; i < n; i++) {
        for (int j = n; j > 1; j /= 2) {
            ops++;
        }
    }
}`,
    codeExplanation: 'Inner loop runs log2(n) times per outer iteration -> O(n log n) total.',
    tradeoffs: 'Trading O(n) space (HashMap) to drop O(n^2) time to O(n) is standard in backend & interview code.',
    mermaid: `flowchart LR
  O1["O(1) < O(log n) < O(n) < O(n log n) < O(n^2) < O(2^n)"]`,
    diagramDesc: 'Ordering of common asymptotic complexity classes from constant to exponential.',
    pitfalls: [
      'Ignoring recursion depth in space complexity (e.g. Merge Sort is O(n) space; QuickSort is O(log n) stack average).',
      'Assuming n^2 + n is O(n^2) is fine for n = 10^5 (10^10 ops times out in ~1s limits!).',
    ],
    qaQuestion: 'Roughly what input size n separates O(n^2) from O(n log n) under a 1-second interview constraint?',
    qaAnswer: 'Around n <= 10^4, O(n^2) ~ 10^8 ops may barely pass; at n >= 10^5, O(n^2) = 10^10 ops times out so O(n log n) or O(n) is required.',
    mcqs: [
      {
        prompt: 'What is the auxiliary space complexity of recursive binary tree DFS on a skewed chain of n nodes?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
        correctIndex: 2,
        explanation: 'The call stack grows up to the height of the tree, which is n when skewed.',
      },
      {
        prompt: 'Why is dynamic array append (doubling capacity on full) amortized O(1)?',
        options: [
          'Total copy work across n appends is 1 + 2 + 4 + ... + n < 2n = O(n), so O(n)/n = O(1) per append',
          'Java never copies arrays',
          'Resizing runs in O(1)',
          'Because arrays have fixed capacity',
        ],
        correctIndex: 0,
        explanation: 'Geometric doubling keeps total copy cost linear across n pushes.',
      },
      {
        prompt: 'If T(n) = 2T(n/2) + O(n), what is T(n)?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'],
        correctIndex: 1,
        explanation: 'By Master Theorem case 2 (e.g. Merge Sort), T(n) = Theta(n log n).',
      },
      {
        prompt: 'What is the time complexity of generating all subsets of an n-element array?',
        options: ['O(n^2)', 'O(n log n)', 'O(n * 2^n)', 'O(n!)'],
        correctIndex: 2,
        explanation: '2^n subsets each take up to O(n) time to copy.',
      },
      {
        prompt: 'Which complexity grows slowest as n -> infinity?',
        options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(sqrt(n))'],
        correctIndex: 1,
        explanation: 'Logarithmic growth is far slower than polynomial or linear.',
      },
    ],
    exercise: 'Estimate max feasible n for O(n log n), O(n^2), and O(2^n) assuming ~10^8 operations/second.',
  },
  {
    id: 'CS01-4',
    title: 'Exceptions and generics',
    prereqs: ['CS01-3'],
    objectives: [
      'Distinguish checked vs unchecked exceptions and try-with-resources AutoCloseable cleanup',
      'Explain Java type erasure and PECS (? extends T vs ? super T) wildcard bounds',
    ],
    markdown: `Java separates **checked exceptions** (checked at compile time, extending \`Exception\` like \`IOException\`) from **unchecked exceptions** (extending \`RuntimeException\` like \`IllegalArgumentException\`). Always close streams/connections with **\`try-with-resources\`** so \`close()\` executes deterministically even if an exception is thrown.\n\n**Generics** enforce compile-time type safety and erase type arguments at runtime (**type erasure**). Remember **PECS** (*Producer Extends, Consumer Super*): read from \`List<? extends Number>\`, write into \`List<? super Integer>\`.`,
    codeTitle: 'try-with-resources & Bounded Generic Helper',
    language: 'java',
    code: `import java.io.*;
import java.util.*;

public class GenericsAndResources {
    public static double sumNumbers(List<? extends Number> nums) {
        double sum = 0;
        for (Number n : nums) sum += n.doubleValue();
        return sum;
    }

    public static String readFirstLine(PathLike path) throws IOException {
        try (BufferedReader br = new BufferedReader(new StringReader("ok"))) {
            return br.readLine();
        }
    }
    interface PathLike {}
}`,
    codeExplanation: 'List<? extends Number> accepts List<Integer> or List<Double> safely when only reading.',
    tradeoffs: 'Type erasure keeps bytecode backward-compatible with pre-Java 5 JVMs at the cost of disallowing `new T()` or `instanceof List<String>` at runtime.',
    mermaid: `flowchart TD
  T["Throwable"] --> E["Error (JVM fatal)"]
  T --> EX["Exception"]
  EX --> CHK["Checked (IOException)"]
  EX --> RT["RuntimeException (Unchecked)"]`,
    diagramDesc: 'Java Throwable exception hierarchy distinguishing Error, checked, and unchecked exceptions.',
    pitfalls: [
      'Swallowing exceptions in empty catch (Exception e) {} blocks.',
      'Trying to add() to a List<? extends Number> (rejected by compiler because actual subtype could be List<Double>).',
    ],
    qaQuestion: 'What does PECS stand for in Java Generics?',
    qaAnswer: 'Producer Extends, Consumer Super: use <? extends T> when reading/producing T values, and <? super T> when writing/consuming T values.',
    mcqs: [
      {
        prompt: 'What interface must a resource implement to be used in try-with-resources?',
        options: ['Serializable', 'Comparable', 'AutoCloseable', 'Cloneable'],
        correctIndex: 2,
        explanation: 'try-with-resources calls AutoCloseable.close() automatically on block exit.',
      },
      {
        prompt: 'According to PECS, which signature lets a method append Integers into a caller-provided collection?',
        options: ['List<Integer>', 'List<? extends Integer>', 'List<? super Integer>', 'List<?>'],
        correctIndex: 2,
        explanation: 'List<? super Integer> accepts List<Integer>, List<Number>, and List<Object> as a consumer.',
      },
      {
        prompt: 'Why is `new T[10]` illegal inside a generic class Box<T> in Java?',
        options: [
          'Due to type erasure, T is unknown at runtime when arrays need reified component types',
          'Because arrays are immutable',
          'Because generics only support primitives',
          'Because T must extend String',
        ],
        correctIndex: 0,
        explanation: 'Java arrays reify their element type at runtime whereas generics are erased.',
      },
      {
        prompt: 'Which exception is unchecked in Java?',
        options: ['IOException', 'SQLException', 'NullPointerException', 'ClassNotFoundException'],
        correctIndex: 2,
        explanation: 'NullPointerException extends RuntimeException.',
      },
      {
        prompt: 'What happens if both try body and auto-close throw exceptions?',
        options: [
          'The try exception is primary and the close exception is attached via getSuppressed()',
          'The close exception overwrites silently',
          'JVM crashes',
          'Neither is thrown',
        ],
        correctIndex: 0,
        explanation: 'try-with-resources preserves the primary exception and attaches suppressed exceptions.',
      },
    ],
    exercise: 'Write a generic copy(List<? extends T> src, List<? super T> dst) method and compile-check it.',
  },
  {
    id: 'CS01-5',
    title: 'Git branches and merge',
    prereqs: ['Command line basics'],
    objectives: [
      'Create feature branches, stage cleanly, and choose between merge, squash, and rebase safely',
      'Resolve merge conflicts cleanly and never rewrite shared main history',
    ],
    markdown: `Git stores snapshots as a **DAG of immutable commits**; a branch is simply a movable 40-char SHA pointer. Working on feature branches (\`git switch -c feat/auth\`) keeps \`main\` deployable.\n\n**Merge vs Rebase**: \`git merge\` preserves true branch history with a merge commit (or fast-forwards when linear). \`git rebase\` replays commits onto a new base for a clean linear log—**Golden Rule: never rebase commits already pushed to a shared branch** others base work on.`,
    codeTitle: 'Clean Feature Branch Workflow',
    language: 'bash',
    code: `git switch main
git pull --ff-only origin main
git switch -c feat/eop-schema
git add src/schema.sql
git commit -m "feat: add multi-tenant EOP schema"
git merge --no-ff main   # or rebase locally before opening PR`,
    codeExplanation: 'Pulls main with fast-forward safety, branches cleanly, and avoids polluting main with WIP commits.',
    tradeoffs: 'Merge preserves exact branching topology; Squash-merge keeps main readable (1 commit per PR); Rebase keeps linear history but rewrites commit SHAs.',
    mermaid: `flowchart LR
  M1["main: C1"] --> M2["C2"]
  M1 --> F1["feat: F1"] --> F2["F2"]
  M2 --> MG["Merge Commit"]
  F2 --> MG`,
    diagramDesc: 'Git DAG showing main and feature branch joining at a merge commit.',
    pitfalls: [
      'Running git push --force on shared main instead of --force-with-lease on a personal feature branch.',
      'Committing .env secrets or large binary artifacts into git history.',
    ],
    qaQuestion: 'Difference between git reset --soft, --mixed, and --hard?',
    qaAnswer: '--soft moves HEAD only (keeps staged + working tree); --mixed (default) resets index/staging too; --hard resets working tree as well (destructive to uncommitted changes).',
    mcqs: [
      {
        prompt: 'What is a Git branch internally?',
        options: [
          'A full copy of all repository files',
          'A lightweight movable pointer to a commit SHA',
          'A separate remote server',
          'A zip archive',
        ],
        correctIndex: 1,
        explanation: 'Branches are 41-byte ref files pointing to a commit object.',
      },
      {
        prompt: 'Which command updates a local feature branch without rewriting already-shared public main history?',
        options: [
          'Rebasing public main onto your branch and force-pushing main',
          'Merging main into your feature branch (or rebasing only local unshared commits)',
          'Running git reset --hard origin/HEAD~5 on main',
          'Deleting .git',
        ],
        correctIndex: 1,
        explanation: 'Never rewrite commits that teammates have already pulled.',
      },
      {
        prompt: 'When does `git merge feat` perform a fast-forward?',
        options: [
          'When main has no new commits since feat branched off',
          'Always when conflicts exist',
          'Only on tagged releases',
          'Never',
        ],
        correctIndex: 0,
        explanation: 'Git simply advances the main pointer forward to feat\'s tip.',
      },
      {
        prompt: 'What does `git push --force-with-lease` check that `--force` does not?',
        options: [
          'Whether the remote branch still matches your last fetched commit SHA',
          'Whether unit tests pass',
          'Whether commit messages follow SemVer',
          'Whether files are under 1 MB',
        ],
        correctIndex: 0,
        explanation: '--force-with-lease prevents overwriting someone else\'s pushed commits.',
      },
      {
        prompt: 'Which command safely creates a NEW commit that undoes an already-pushed commit?',
        options: ['git reset --hard', 'git revert <sha>', 'git rebase -i', 'git clean -fd'],
        correctIndex: 1,
        explanation: 'git revert appends an inverse commit without rewriting history.',
      },
    ],
    exercise: 'Create a temporary local branch, create a merge conflict deliberately, resolve it, and inspect `git log --graph --oneline`.',
  },
  {
    id: 'CS01-6',
    title: 'Explain Big-O with examples',
    prereqs: ['CS01-3'],
    objectives: [
      'Articulate time/space trade-offs clearly aloud in interview format',
      'Compare brute-force vs optimized data structures across arrays, trees, and graphs',
    ],
    markdown: `In interviews, stating "it is O(n)" is only half the answer—explain **why** from the loop structure or recursion tree, state **worst vs average**, and quantify **auxiliary space**.\n\nPractice a crisp 3-step explanation template:\n1. **Brute force baseline** ("Checking all pairs is O(n^2) time, O(1) space").\n2. **Bottleneck** ("Inner scan repeats linear work looking for complements").\n3. **Optimization** ("A HashMap trades O(n) space to make lookups O(1) expected, dropping runtime to O(n)").`,
    codeTitle: 'Comparing O(n^2) vs O(n) Pair Check',
    language: 'java',
    code: `// Brute force: O(n^2) time, O(1) space
// Optimized:   O(n) time, O(n) space with HashSet
boolean hasPairSum(int[] a, int target) {
    var seen = new java.util.HashSet<Integer>();
    for (int x : a) {
        if (seen.contains(target - x)) return true;
        seen.add(x);
    }
    return false;
}`,
    codeExplanation: 'Clean side-by-side baseline vs optimized HashSet explanation ready for whiteboard delivery.',
    tradeoffs: 'If the input is already sorted or memory is tightly constrained, sorting + two pointers uses O(n log n) time and O(1) extra space instead of O(n) HashSet memory.',
    mermaid: `flowchart LR
  B["Brute Force O(n^2), O(1)"] --> Q["Bottleneck: repeated scan"] --> O["HashSet O(n), O(n) OR Sort+2Ptr O(n log n), O(1)"]`,
    diagramDesc: 'Optimization decision path from brute force to space/time alternatives.',
    pitfalls: [
      'Calling a helper like list.contains() inside a loop and still claiming O(n) (list.contains is O(n), making it O(n^2)!).',
      'Forgetting O(n) space created by string slicing or copying arrays inside recursion.',
    ],
    qaQuestion: 'What is the time complexity of calling ArrayList.contains inside a for-loop of n elements?',
    qaAnswer: 'O(n^2), because ArrayList.contains performs a linear O(n) scan on each iteration.',
    mcqs: [
      {
        prompt: 'What is the real complexity of: for (int x : nums) { if (arrayList.contains(target - x)) ... }?',
        options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(1)'],
        correctIndex: 2,
        explanation: 'ArrayList.contains is O(n), inside an O(n) loop -> O(n^2).',
      },
      {
        prompt: 'If memory is strictly O(1) extra and array mutation is allowed, how can you solve 2-Sum check?',
        options: ['Sort + Two Pointers in O(n log n) time', 'HashMap in O(n)', 'BFS', 'Recursion with copies'],
        correctIndex: 0,
        explanation: 'In-place sort + two pointers avoids O(n) hash table allocation.',
      },
      {
        prompt: 'What is the space complexity of copying slice nums[0..n/2] at every level of recursion?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 2,
        explanation: 'Geometric sum n + n/2 + n/4 + ... = 2n = O(n) peak live memory along one path.',
      },
      {
        prompt: 'When does O(V + E) graph traversal equal O(V^2)?',
        options: ['On sparse trees', 'On dense graphs where E ~ V^2', 'On DAGs', 'Never'],
        correctIndex: 1,
        explanation: 'In dense graphs, E approaches V*(V-1)/2.',
      },
      {
        prompt: 'What is the best first step when explaining complexity in an interview?',
        options: [
          'State brute-force baseline, identify bottleneck, then justify optimized trade-off',
          'Jump straight to bit manipulation',
          'Skip space complexity',
          'Ignore constant factors even when asked about cache locality',
        ],
        correctIndex: 0,
        explanation: 'Structured progression shows clear engineering judgment.',
      },
    ],
    exercise: 'Record a 2-minute spoken explanation of time & space complexity for D001, D002, and D003.',
  },
];

// Compact helper to define rich, authentic CS lessons for Weeks 2–7
interface CompactCsSpec {
  id: string;
  title: string;
  prereq?: string;
  prereqs?: string[];
  objectives_override?: boolean;
  summary: string;
  codeLang: string;
  code: string;
  tradeoff: string;
  pitfall: string;
  qa: [string, string];
  mcqs: CsLessonSeed['mcqs'];
}

const COMPACT_BATCH_1: CompactCsSpec[] = [
  {
    id: 'CS02-1',
    title: 'Classes and interfaces',
    prereq: 'CS01-4',
    summary: 'Classes encapsulate state and behavior; interfaces define capability contracts enabling polymorphism and loose coupling. Since Java 8+, interfaces support default and static methods without holding mutable instance fields (unlike abstract classes).',
    codeLang: 'java',
    code: `public interface PaymentProcessor {
    boolean charge(long paise);
}
public final class UpiProcessor implements PaymentProcessor {
    public boolean charge(long paise) { return paise > 0; }
}`,
    tradeoff: 'Prefer interfaces for behavioral contracts and multiple-type implementation; use abstract classes only to share protected state or template-method hooks.',
    pitfall: 'Leaking mutable internal collections from getters—return List.copyOf(...) or unmodifiable views.',
    qa: ['When choose an interface over an abstract class?', 'Use an interface when unrelated classes share a capability contract; use an abstract class when subclasses share core fields and lifecycle invariants.'],
    mcqs: [
      { prompt: 'Can a Java class implement multiple interfaces?', options: ['No, only one', 'Yes, multiple interfaces', 'Only if abstract', 'Only records'], correctIndex: 1, explanation: 'Java supports multiple interface inheritance while restricting single class inheritance.' },
      { prompt: 'What modifier prevents a class from being subclassed?', options: ['static', 'final', 'protected', 'volatile'], correctIndex: 1, explanation: 'final prohibits inheritance.' },
      { prompt: 'Can a Java interface declare mutable instance fields?', options: ['Yes', 'No, interface fields are implicitly public static final constants', 'Only private ones', 'Only volatile'], correctIndex: 1, explanation: 'Interfaces hold no per-instance state.' },
      { prompt: 'What Java 17+ feature restricts which classes may implement an interface?', options: ['sealed interfaces with permits', 'synchronized', 'transient', 'native'], correctIndex: 0, explanation: 'Sealed types explicitly declare permitted subtypes.' },
      { prompt: 'How do you protect a private List field returned by a getter?', options: ['Return Collections.unmodifiableList or List.copyOf', 'Return direct reference', 'Make it public', 'Use static'], correctIndex: 0, explanation: 'Defensive copies prevent external callers from mutating internal invariants.' },
    ],
  },
  {
    id: 'CS02-2',
    title: 'Inheritance vs composition',
    prereq: 'CS02-1',
    summary: 'Inheritance models fragile white-box "is-a" coupling where parent changes can break subclasses; composition ("has-a") delegates to injected interfaces, making behavior swappable at runtime and trivial to unit test.',
    codeLang: 'java',
    code: `public class OrderService {
    private final PaymentProcessor processor; // Composition!
    public OrderService(PaymentProcessor processor) { this.processor = processor; }
    public boolean place(long amount) { return processor.charge(amount); }
}`,
    tradeoff: 'Composition adds small delegation boilerplate while preventing the fragile base-class problem and enabling runtime strategy swapping.',
    pitfall: 'Extending HashSet or ArrayList just to count additions (calling super.addAll may double-count via internal super.add calls).',
    qa: ['Why "favor composition over inheritance"?', 'Inheritance exposes parent implementation details across versions and locks a class to one hierarchy; composition depends only on small interfaces.'],
    mcqs: [
      { prompt: 'Which relationship does composition represent?', options: ['is-a', 'has-a (delegation)', 'static-of', 'package-private'], correctIndex: 1, explanation: 'Composition delegates responsibilities to held collaborator objects.' },
      { prompt: 'What is the fragile base-class problem?', options: ['Internal changes in a superclass silently break overriding subclasses', 'NullPointerException in main', 'Missing constructor', 'Stack overflow in loops'], correctIndex: 0, explanation: 'Overriding methods coupled to parent self-calls break when parent internals evolve.' },
      { prompt: 'Which pattern replaces deep inheritance trees for varying algorithms?', options: ['Strategy via composition', 'Singleton', 'Global static methods', 'Deep multi-level extends'], correctIndex: 0, explanation: 'Injecting a Strategy interface swaps behavior cleanly.' },
      { prompt: 'Which SOLID principle is violated if a subclass throws UnsupportedOperationException on a parent method?', options: ['Liskov Substitution Principle', 'Single Responsibility', 'DRY', 'YAGNI'], correctIndex: 0, explanation: 'Subtypes must honor base type contracts.' },
      { prompt: 'Composition makes unit testing easier primarily because:', options: ['Collaborator interfaces can be mocked/stubbed via constructor injection', 'It removes compilers', 'It avoids interfaces', 'It skips assertions'], correctIndex: 0, explanation: 'Explicit dependencies allow isolated deterministic tests.' },
    ],
  },
  {
    id: 'CS02-3',
    title: 'Polymorphism',
    prereq: 'CS02-2',
    summary: 'Compile-time polymorphism (method overloading) resolves signatures by static parameter types; runtime polymorphism (method overriding + dynamic dispatch) invokes the actual object\'s method via the JVM vtable at runtime.',
    codeLang: 'java',
    code: `PaymentProcessor p = new UpiProcessor();
p.charge(500); // Dynamic dispatch calls UpiProcessor.charge at runtime`,
    tradeoff: 'Dynamic dispatch enables Open/Closed extensibility with negligible JVM JIT cost (inline caching).',
    pitfall: 'Assuming overloaded static/private methods dispatch dynamically—they bind statically at compile time!',
    qa: ['Difference between overloading and overriding?', 'Overloading shares a method name with different parameter lists (compile-time); overriding redefines an inherited signature in a subtype (runtime dispatch).'],
    mcqs: [
      { prompt: 'Which dispatch mechanism resolves overridden instance methods in Java?', options: ['Compile-time static binding', 'Runtime dynamic dispatch (vtable)', 'Reflection only', 'Preprocessor'], correctIndex: 1, explanation: 'JVM dispatches based on runtime object class.' },
      { prompt: 'Are static methods polymorphic via overriding?', options: ['Yes', 'No, static methods are hidden and resolved by reference type at compile time', 'Only in interfaces', 'Only in Java 21'], correctIndex: 1, explanation: 'Static methods belong to the class, not the instance.' },
      { prompt: 'Method overloading differs by:', options: ['Return type alone', 'Parameter types/arity/order', 'Access modifier alone', 'Throws clause alone'], correctIndex: 1, explanation: 'Signature resolution requires distinct parameter lists.' },
      { prompt: 'Why annotate overridden methods with @Override?', options: ['Compiler catches signature typos instead of silently creating a new overload', 'Makes code run 2x faster', 'Required by JVM', 'Disables GC'], correctIndex: 0, explanation: '@Override guarantees you actually match a parent/interface method.' },
      { prompt: 'Can a subtype widen access visibility when overriding (e.g. protected -> public)?', options: ['Yes', 'No', 'Only for static', 'Only for final'], correctIndex: 0, explanation: 'Overriding can widen visibility but never narrow it.' },
    ],
  },
  {
    id: 'CS02-4',
    title: 'HashMap internals',
    prereq: 'CS01-1',
    summary: 'Java HashMap stores buckets in a Node<K,V>[] table sized as a power of two (`(n - 1) & hash`). When a bucket reaches TREEIFY_THRESHOLD = 8 (and table capacity >= 64), Java 8+ converts the linked bucket into a Red-Black tree, reducing worst-case collision lookup from O(n) to O(log n).',
    codeLang: 'java',
    code: `// HashMap bucket index calculation in JDK:
int h = (key == null) ? 0 : (h = key.hashCode()) ^ (h >>> 16);
int bucket = (table.length - 1) & h; // Fast power-of-two modulo`,
    tradeoff: 'Default load factor 0.75 balances memory vs collision chains; pre-sizing `new HashMap<>(expected * 4 / 3 + 1)` avoids mid-run rehashes.',
    pitfall: 'Mutating a key object\'s fields after inserting it into a HashMap, stranding the entry in the wrong bucket forever.',
    qa: ['Why does HashMap XOR `h ^ (h >>> 16)` before masking?', 'When table size is small, masking `(n-1) & h` only reads low bits; XORing spreads high-bit entropy downward to cut collisions.'],
    mcqs: [
      { prompt: 'What is the default load factor of java.util.HashMap?', options: ['0.50', '0.75', '0.90', '1.00'], correctIndex: 1, explanation: 'Resizes when size > capacity * 0.75.' },
      { prompt: 'Since Java 8, what happens when a single bucket reaches 8 nodes (with table >= 64)?', options: ['Map throws an error', 'Bucket converts from linked list to a balanced Red-Black tree', 'Map clears old keys', 'Load factor changes to 0.5'], correctIndex: 1, explanation: 'Treeification bounds worst-case lookup to O(log n).' },
      { prompt: 'Why must capacity be a power of 2 in HashMap?', options: ['So (n - 1) & hash acts as fast bitmask modulo', 'Because Java arrays require powers of 2', 'To prevent null keys', 'For sorting'], correctIndex: 0, explanation: 'Bitwise AND replaces slower integer division.' },
      { prompt: 'How many null keys does HashMap allow?', options: ['Zero', 'One (stored in bucket 0)', 'Unlimited', 'Two'], correctIndex: 1, explanation: 'HashMap allows one null key; ConcurrentHashMap forbids null keys/values.' },
      { prompt: 'Why avoid mutable objects as HashMap keys?', options: ['Changing fields alters hashCode(), making the key unfindable', 'JVM rejects mutable fields', 'Memory leaks only in Stack', 'Slower equals()'], correctIndex: 0, explanation: 'Bucket placement depends on hashCode at insertion time.' },
    ],
  },
  {
    id: 'CS02-5',
    title: 'SOLID principles',
    prereq: 'CS02-3',
    summary: 'SRP (one reason to change), OCP (extend via abstractions without editing core callers), LSP (subtypes uphold base contracts), ISP (small role-specific interfaces), DIP (high-level policy depends on abstractions, not concrete DB/SDK drivers).',
    codeLang: 'java',
    code: `// DIP: Domain service depends on Repository interface, not PostgresSqlDriver
public class InvoiceService {
    private final InvoiceRepo repo;
    public InvoiceService(InvoiceRepo repo) { this.repo = repo; }
}`,
    tradeoff: 'Apply SOLID pragmatically—over-abstracting a 20-line helper into 6 interfaces hurts readability; introduce interfaces at real variation seams (DB, queues, payment gateways).',
    pitfall: 'Fat "Manager" interfaces forcing clients to stub unused methods (violating ISP).',
    qa: ['Explain Dependency Inversion Principle in one sentence.', 'High-level business modules should not import low-level infrastructure modules directly; both should depend on domain-owned interfaces.'],
    mcqs: [
      { prompt: 'Which principle warns against forcing classes to implement methods they do not use?', options: ['SRP', 'Interface Segregation Principle', 'LSP', 'OCP'], correctIndex: 1, explanation: 'Split bloated interfaces into focused client-specific contracts.' },
      { prompt: 'Injecting a NotificationSender interface into OrderService demonstrates:', options: ['Dependency Inversion Principle', 'Tight coupling', 'God object', 'Singleton'], correctIndex: 0, explanation: 'High-level OrderService depends on an abstraction.' },
      { prompt: 'Square extending Rectangle and breaking setWidth/setHeight independence violates:', options: ['Liskov Substitution Principle', 'ISP', 'OCP', 'SRP'], correctIndex: 0, explanation: 'Square alters expected postconditions of Rectangle.' },
      { prompt: 'Adding a new DiscountRule implementation without modifying CheckoutCalculator follows:', options: ['Open/Closed Principle', 'ISP', 'SRP only', 'Law of Demeter'], correctIndex: 0, explanation: 'Open for extension, closed for modification.' },
      { prompt: 'A single class handling SQL queries, PDF rendering, and email sending violates:', options: ['Single Responsibility Principle', 'LSP', 'DIP only', 'Polymorphism'], correctIndex: 0, explanation: 'Unrelated axes of change are coupled together.' },
    ],
  },
  {
    id: 'CS02-6',
    title: 'Java OOP mock',
    prereq: 'CS02-5',
    summary: 'Synthesizes Week 2 OOP concepts into interview-ready design: immutability (`record` / `final`), `equals`/`hashCode`, defensive copying, exception boundaries, and composition-driven LLD.',
    codeLang: 'java',
    code: `public record Money(long minorUnits, String currency) {
    public Money {
        if (minorUnits < 0) throw new IllegalArgumentException("Negative money");
    }
}`,
    tradeoff: 'Java records eliminate boilerplate for immutable value objects while preserving custom compact constructor validation.',
    pitfall: 'Using float/double for currency calculations instead of integer minor units (paise/cents) or BigDecimal.',
    qa: ['Why avoid double for financial amounts?', 'Binary floating point cannot represent decimal fractions like 0.10 exactly, causing rounding drift.'],
    mcqs: [
      { prompt: 'Why represent currency in integer paise/cents or BigDecimal instead of double?', options: ['Floating-point binary representation introduces decimal rounding errors', 'double is slower', 'Java forbids double in classes', 'BigDecimal is primitive'], correctIndex: 0, explanation: '0.1 + 0.2 != 0.3 in IEEE-754 binary float.' },
      { prompt: 'What methods does a Java record generate automatically?', options: ['equals, hashCode, toString, canonical constructor, accessors', 'Setters', 'No-arg constructor', 'clone()'], correctIndex: 0, explanation: 'Records are immutable value carriers.' },
      { prompt: 'Which visibility lets only classes in the same package AND subclasses access a member?', options: ['private', 'protected', 'public', 'default'], correctIndex: 1, explanation: 'protected grants package + subclass access.' },
      { prompt: 'What happens if a record holds a mutable Date or List without copying?', options: ['Callers can still mutate the referenced object', 'Compiler makes it deep-immutable', 'JVM throws error', 'GC freezes'], correctIndex: 0, explanation: 'Records are shallowly immutable; copy mutable inputs in the compact constructor.' },
      { prompt: 'Why prefer Constructor Injection over field injection?', options: ['Guarantees required collaborators are non-null and testable without reflection', 'Faster bytecode', 'Avoids final', 'Requires Spring XML'], correctIndex: 0, explanation: 'Dependencies are explicit and immutable.' },
    ],
  },
  // Week 3 — JS closures, async and event loop, TS
  {
    id: 'CS03-1',
    title: 'JS closures',
    prereqs: ['JavaScript functions & lexical scope'],
    objectives_override: true,
    summary: 'A closure is a function bundled with its lexical environment—it remembers outer variables even after the outer function returns. Closures power private state, memoization, debouncing, and React hook state.',
    codeLang: 'ts',
    code: `function makeCounter(start = 0) {
  let count = start;
  return () => ++count;
}`,
    tradeoff: 'Closures encapsulate state without classes, though retaining large outer buffers inside long-lived event listeners can keep memory alive.',
    pitfall: 'Capturing loop `var i` (function-scoped) instead of `let i` (block-scoped) inside async callbacks.',
    qa: ['Why did `for (var i = 0; i < 3; i++) setTimeout(() => log(i))` print 3,3,3?', 'var creates one shared function-scoped binding; using let creates a fresh per-iteration lexical binding.'],
    mcqs: [
      { prompt: 'What does a JS closure capture?', options: ['Lexical scope bindings from its enclosing function', 'Only global variables', 'A copy of the DOM', 'Only primitive numbers'], correctIndex: 0, explanation: 'Functions retain references to their enclosing lexical environment.' },
      { prompt: 'Why does `let` fix the classic loop setTimeout closure bug?', options: ['let creates a fresh block-scoped binding per iteration', 'let runs synchronously', 'let disables async callbacks', 'let freezes variables'], correctIndex: 0, explanation: 'Each callback closes over its own iteration variable.' },
      { prompt: 'Which practical utility relies on closures?', options: ['Debounce / throttle wrappers', 'HTML tags', 'CSS Grid', 'JSON.parse'], correctIndex: 0, explanation: 'Debounce stores the timer ID privately in the enclosing closure.' },
      { prompt: 'What is a stale closure in React?', options: ['An effect/callback referencing an outdated state/prop value from an earlier render', 'A syntax error', 'An unhandled Promise', 'A memory overflow'], correctIndex: 0, explanation: 'Occurs when dependency arrays omit referenced reactive values.' },
      { prompt: 'Can a closure leak memory if attached to window and referencing a huge detached DOM tree?', options: ['Yes, because retained scope keeps references reachable from GC roots', 'No, closures are always freed immediately', 'Only in Safari', 'Only with const'], correctIndex: 0, explanation: 'Remove event listeners on cleanup.' },
    ],
  },
  {
    id: 'CS03-2',
    title: 'Promises and async/await',
    prereqs: ['CS03-1'],
    summary: 'Promises represent eventual completion (`fulfilled`) or failure (`rejected`) of an async operation. Use `Promise.all` for fail-fast parallel independent awaits, and `Promise.allSettled` when partial failures should still report all results.',
    codeLang: 'ts',
    code: `async function fetchDashboard(orgId: string) {
  const [tasks, invoices] = await Promise.all([
    fetchTasks(orgId),
    fetchInvoices(orgId),
  ]);
  return { tasks, invoices };
}`,
    tradeoff: 'Sequential `await a(); await b();` doubles latency when operations are independent; `Promise.all` runs them concurrently.',
    pitfall: 'Using `array.forEach(async (item) => ...)` which does NOT await inner promises before continuing!',
    qa: ['Difference between Promise.all and Promise.allSettled?', 'Promise.all rejects immediately on the first rejection; Promise.allSettled waits for all and returns {status, value|reason} objects.'],
    mcqs: [
      { prompt: 'What happens if you use `await` inside `items.forEach(async x => ...)`?', options: ['The outer function awaits every item sequentially', 'forEach ignores returned Promises and finishes before async work completes', 'SyntaxError', 'Runs in a Worker thread'], correctIndex: 1, explanation: 'Use `for (const x of items)` or `Promise.all(items.map(...))`.' },
      { prompt: 'Which combinator waits for ALL promises even if some reject?', options: ['Promise.all', 'Promise.race', 'Promise.allSettled', 'Promise.any'], correctIndex: 2, explanation: 'allSettled never short-circuits on rejections.' },
      { prompt: 'What does an async function always return?', options: ['Raw value', 'A Promise', 'An Observable', 'undefined'], correctIndex: 1, explanation: 'Async functions wrap return values in resolved Promises.' },
      { prompt: 'When should you avoid sequential awaits in a loop?', options: ['When requests are independent and safe to parallelize with Promise.all', 'When request 2 needs request 1\'s output', 'When rate limits forbid concurrency', 'Never'], correctIndex: 0, explanation: 'Parallelizing independent I/O cuts total wall-clock latency.' },
      { prompt: 'Which combinator resolves as soon as the first promise fulfills (ignoring rejections unless all reject)?', options: ['Promise.all', 'Promise.any', 'Promise.race', 'Promise.allSettled'], correctIndex: 1, explanation: 'Promise.race settles on the first settled (even rejected); Promise.any waits for first fulfilled.' },
    ],
  },
  {
    id: 'CS03-3',
    title: 'Event loop and microtasks',
    prereqs: ['CS03-2'],
    summary: 'JavaScript executes synchronous call stack code to completion, then drains the **entire microtask queue** (`Promise.then`, `queueMicrotask`, `MutationObserver`) before taking the next **macrotask** (`setTimeout`, UI events, I/O) or rendering a browser frame.',
    codeLang: 'js',
    code: `console.log('1');
setTimeout(() => console.log('2'), 0);
Promise.resolve().then(() => console.log('3'));
console.log('4');
// Output: 1, 4, 3, 2`,
    tradeoff: 'Microtasks run immediately after the current turn with minimal overhead, but recursively scheduling infinite microtasks starves rendering and timers.',
    pitfall: 'Assuming `setTimeout(fn, 0)` runs before resolved Promise `.then` callbacks.',
    qa: ['In what order do call stack, microtasks, and setTimeout(0) run?', 'Synchronous stack first -> all queued microtasks -> next macrotask (setTimeout) / render turn.'],
    mcqs: [
      { prompt: 'What is printed by: log(A); setTimeout(() => log(B), 0); Promise.resolve().then(() => log(C)); log(D);?', options: ['A, B, C, D', 'A, D, B, C', 'A, D, C, B', 'C, A, D, B'], correctIndex: 2, explanation: 'Synchronous A, D run first, then microtask C, then macrotask B.' },
      { prompt: 'Which queue is drained completely between macrotasks?', options: ['Microtask queue', 'Animation frame queue', 'GPU queue', 'Network queue'], correctIndex: 0, explanation: 'The microtask checkpoint drains every pending Promise reaction before proceeding.' },
      { prompt: 'What happens if a Promise `.then` recursively queues another resolved Promise forever?', options: ['UI rendering and setTimeout callbacks starve', 'JS runs it on a second CPU core', 'setTimeout preempts it after 4ms', 'Stack overflow immediately'], correctIndex: 0, explanation: 'Microtasks do not blow the call stack, but starving the checkpoint blocks rendering.' },
      { prompt: 'In browsers, when does requestAnimationFrame normally run relative to macrotasks?', options: ['Before the paint step of a rendering frame', 'Inside every microtask', 'Only when offline', 'After setTimeout(1000)'], correctIndex: 0, explanation: 'rAF aligns visual updates with display refresh.' },
      { prompt: 'Does JavaScript async/await create OS threads automatically?', options: ['No, it yields cooperatively on the single event loop', 'Yes, 1 thread per await', 'Only for JSON', 'Only in Safari'], correctIndex: 0, explanation: 'Use Web Workers / Node Worker Threads for parallel CPU work.' },
    ],
  },
  {
    id: 'CS03-4',
    title: 'TypeScript generics',
    prereqs: ['CS03-3'],
    summary: 'Generics parameterize types (`ApiResponse<T>`, `Pick<T, K>`, `Record<K, V>`) while preserving strict inference. Use `unknown` instead of `any` for untrusted inputs and narrow via Zod or type predicates before property access.',
    codeLang: 'ts',
    code: `export interface Result<T, E = Error> {
  ok: boolean;
  data?: T;
  error?: E;
}
function pluck<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}`,
    tradeoff: 'Strict generics catch contract mismatches at build time with zero runtime JS overhead.',
    pitfall: 'Casting API JSON with `as User` without runtime validation (if the server sends unexpected fields, TS trusts your lie).',
    qa: ['Why prefer `unknown` over `any`?', '`any` disables type checking everywhere it touches; `unknown` forces explicit narrowing before accessing properties or calling methods.'],
    mcqs: [
      { prompt: 'What does `K extends keyof T` enforce?', options: ['K must be a valid property key of T', 'K is a class', 'T is an array', 'Runtime key sorting'], correctIndex: 0, explanation: 'Constrains K to the union of T\'s keys.' },
      { prompt: 'How does `unknown` differ from `any`?', options: ['unknown requires narrowing/type guards before use; any bypasses type checking', 'They are identical', 'unknown cannot hold numbers', 'any is checked at runtime'], correctIndex: 0, explanation: 'unknown is the type-safe top type.' },
      { prompt: 'What does `Partial<User>` produce?', options: ['All properties of User become optional', 'All properties become readonly', 'Removes methods', 'Picks 1 property'], correctIndex: 0, explanation: 'Maps each key K to optional ?.' },
      { prompt: 'Do TypeScript generic types exist in emitted JavaScript at runtime?', options: ['No, TypeScript types are erased during compilation', 'Yes, inside V8 hidden classes', 'Only interfaces', 'Only enums'], correctIndex: 0, explanation: 'Use runtime validators like Zod for external JSON/XLSX data.' },
      { prompt: 'What does `Omit<Task, "notes">` do?', options: ['Constructs a type with all Task fields except notes', 'Deletes notes at runtime', 'Makes notes required', 'Renames notes'], correctIndex: 0, explanation: 'Omit excludes specified keys from a type.' },
    ],
  },
  {
    id: 'CS03-5',
    title: 'Node error handling',
    prereqs: ['CS03-4'],
    summary: 'Distinguish **operational errors** (validation 400, network timeout, 404) from **programmer bugs** (null dereference, assertion failure). Never swallow `unhandledRejection` or continue running corrupted state after `uncaughtException`.',
    codeLang: 'ts',
    code: `class AppError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}
// Central Express/Nest error handler maps AppError -> structured JSON without leaking stack traces in prod`,
    tradeoff: 'Returning safe user-facing messages while logging correlation IDs + stack traces server-side avoids leaking internal SQL/paths.',
    pitfall: 'Leaking raw PostgreSQL constraint strings or stack traces to HTTP clients in production.',
    qa: ['Why exit gracefully on uncaughtException in Node?', 'An uncaught synchronous error can leave shared module state or open sockets inconsistent; log, stop accepting requests, and let the process supervisor restart cleanly.'],
    mcqs: [
      { prompt: 'Which error should return HTTP 400 without restarting the Node server?', options: ['Invalid user JSON payload (operational error)', 'OutOfMemory', 'Corrupted module invariant', 'SyntaxError in loaded config'], correctIndex: 0, explanation: 'Operational input errors are expected and handled gracefully per request.' },
      { prompt: 'Why strip stack traces from production HTTP error bodies?', options: ['Prevents leaking internal file paths, dependencies, and DB structure', 'Saves 100ms CPU', 'Required by HTTP/2', 'Browser rejects JSON stacks'], correctIndex: 0, explanation: 'Keep stack traces in structured server logs with requestId.' },
      { prompt: 'What triggers `unhandledRejection` in Node.js?', options: ['A rejected Promise with no .catch() or try/catch await handler', 'Returning null', '404 HTTP status', 'Empty array'], correctIndex: 0, explanation: 'Always await or attach rejection handlers.' },
      { prompt: 'What should a global error filter attach to logs for debugging?', options: ['Correlation/requestId + timestamp + redacted context', 'User plaintext password', 'JWT secret', 'Full DB dump'], correctIndex: 0, explanation: 'Never log secrets or PII.' },
      { prompt: 'In Express 4, why did async route errors sometimes hang unless wrapped?', options: ['Express 4 only caught synchronous throws automatically, not returned rejected Promises', 'Node had no Promises', 'JSON middleware blocked', 'CORS'], correctIndex: 0, explanation: 'Wrap async handlers or upgrade to Express 5 / NestJS filters.' },
    ],
  },
  {
    id: 'CS03-6',
    title: 'Build small typed API',
    prereq: 'CS03-5',
    summary: 'Combines Zod request validation, typed service layer, repository separation, and explicit HTTP status codes (201 Created, 400 Bad Request, 404 Not Found, 409 Conflict) into a clean backend endpoint.',
    codeLang: 'ts',
    code: `const CreateTaskDto = z.object({
  title: z.string().min(1).max(160),
  priority: z.enum(['low', 'medium', 'high']),
});`,
    tradeoff: 'Runtime schema validation at API boundaries + TypeScript inference (`z.infer<typeof CreateTaskDto>`) eliminates duplicate type maintenance.',
    pitfall: 'Trusting `req.body as CreateTaskDto` without running `safeParse` at runtime.',
    qa: ['Why validate DTOs at the controller boundary?', 'TypeScript types vanish at runtime; validating incoming JSON blocks malformed types and mass-assignment before reaching business logic.'],
    mcqs: [
      { prompt: 'Which HTTP status is best when creating a new resource succeeds?', options: ['200 OK only', '201 Created', '204 No Content', '302 Found'], correctIndex: 1, explanation: '201 Created (optionally with Location header) signals resource creation.' },
      { prompt: 'How does `z.infer<typeof Schema>` reduce duplication?', options: ['Derives static TypeScript types directly from the runtime validator', 'Generates SQL tables', 'Encrypts payloads', 'Compiles CSS'], correctIndex: 0, explanation: 'Single source of truth for runtime validation and compile-time types.' },
      { prompt: 'What vulnerability occurs when passing raw `req.body` directly into `db.update(user, req.body)`?', options: ['Mass assignment (e.g. caller sends role: "admin")', 'XSS', 'DNS spoofing', 'CSRF'], correctIndex: 0, explanation: 'Whitelist allowed fields via DTO schemas.' },
      { prompt: 'Which status code signals an invalid JSON body or missing required field?', options: ['400 Bad Request (or 422)', '401 Unauthorized', '403 Forbidden', '500 Internal Server Error'], correctIndex: 0, explanation: '400/422 represents client validation failure.' },
      { prompt: 'Why separate controller, service, and repository layers?', options: ['Decouples HTTP transport from domain rules and SQL persistence for testability', 'Adds extra files for fun', 'Required by JSON', 'Avoids TypeScript'], correctIndex: 0, explanation: 'Unit tests can exercise domain services cleanly.' },
    ],
  },
  // Week 4 — HTTP, TCP, DNS, TLS
  {
    id: 'CS04-1',
    title: 'HTTP methods and status',
    prereq: 'CS03-6',
    summary: 'HTTP methods carry clear **safety** (GET/HEAD do not mutate state) and **idempotency** (GET, PUT, DELETE repeated N times yield the same resource state; POST is not idempotent by default unless paired with an Idempotency-Key).',
    codeLang: 'http',
    code: `POST /v1/orders HTTP/1.1
Host: api.example.com
Idempotency-Key: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d
Content-Type: application/json`,
    tradeoff: '401 Unauthorized means unauthenticated (missing/invalid credentials); 403 Forbidden means authenticated but lacking permission.',
    pitfall: 'Using GET endpoints to perform state mutations (vulnerable to prefetching and CSRF).',
    qa: ['Difference between PUT and PATCH, and 401 vs 403?', 'PUT replaces the full resource idempotently; PATCH applies partial updates. 401 = not authenticated; 403 = authenticated without authorization.'],
    mcqs: [
      { prompt: 'Which HTTP method is idempotent by specification?', options: ['POST', 'PUT', 'CONNECT', 'None'], correctIndex: 1, explanation: 'Repeating identical PUT produces the same server resource state.' },
      { prompt: 'Which status code means "authenticated user does not have permission"?', options: ['401', '403', '404', '409'], correctIndex: 1, explanation: '401 = unauthenticated; 403 = forbidden.' },
      { prompt: 'Which status code signals optimistic locking / duplicate conflict?', options: ['409 Conflict', '202 Accepted', '304 Not Modified', '502 Bad Gateway'], correctIndex: 0, explanation: '409 Conflict indicates resource state conflict.' },
      { prompt: 'Why must GET requests never mutate server state?', options: ['Browsers, proxies, and crawlers may prefetch or retry GETs automatically', 'GET has no headers', 'TLS blocks GET writes', 'HTTP forbids JSON responses'], correctIndex: 0, explanation: 'GET must be safe and cacheable.' },
      { prompt: 'What does 204 No Content mean?', options: ['Request succeeded with empty response body (common for DELETE)', 'Resource not found', 'Server crashed', 'Redirect'], correctIndex: 0, explanation: '204 indicates success with no payload body.' },
    ],
  },
  {
    id: 'CS04-2',
    title: 'TCP vs UDP',
    prereq: 'CS04-1',
    summary: 'TCP provides a reliable, ordered, congestion-controlled byte stream via 3-way handshake (`SYN`, `SYN-ACK`, `ACK`), sequence numbers, retransmissions, and flow/congestion windows. UDP sends lightweight datagrams without handshakes or delivery guarantees—ideal for DNS, VoIP, gaming, and QUIC/HTTP3.',
    codeLang: 'text',
    code: `TCP 3-Way Handshake:
Client -- SYN (seq=x) ---------> Server
Client <-- SYN-ACK (seq=y, ack=x+1) -- Server
Client -- ACK (ack=y+1) -------> Server`,
    tradeoff: 'TCP guarantees delivery at the cost of handshake RTT and head-of-line blocking; UDP avoids HoL blocking so QUIC builds multiplexed streams on top of UDP.',
    pitfall: 'Assuming TCP `read()` returns one message per `send()` (TCP is a byte stream, not message-framed—use length prefixes or delimiters).',
    qa: ['Why does HTTP/3 switch from TCP to QUIC (over UDP)?', 'In HTTP/2 over TCP, one lost TCP packet stalls ALL multiplexed streams (head-of-line blocking); QUIC isolates packet loss per independent stream and reduces handshake latency.'],
    mcqs: [
      { prompt: 'What are the 3 packets of a TCP connection establishment?', options: ['GET, POST, ACK', 'SYN, SYN-ACK, ACK', 'FIN, ACK, RST', 'PING, PONG, OK'], correctIndex: 1, explanation: 'Synchronize sequence numbers in both directions.' },
      { prompt: 'Why can TCP cause Head-of-Line blocking for HTTP/2?', options: ['TCP delivers a single ordered byte stream, so one dropped packet pauses all multiplexed HTTP/2 streams', 'TCP is stateless', 'UDP is encrypted', 'TCP has no ports'], correctIndex: 0, explanation: 'Transport-level ordering stalls the whole socket.' },
      { prompt: 'Which protocol is connectionless and preserves datagram boundaries?', options: ['TCP', 'UDP', 'TLS', 'SSH'], correctIndex: 1, explanation: 'UDP sends discrete datagrams without connection state.' },
      { prompt: 'What prevents a fast TCP sender from overwhelming a slow receiver buffer?', options: ['Flow control (advertised receive window)', 'DNS', 'NAT', 'ARP'], correctIndex: 0, explanation: 'Flow control matches receiver capacity; congestion control protects network links.' },
      { prompt: 'Why is TIME_WAIT state useful after closing a TCP socket?', options: ['Ensures delayed duplicate packets from the old connection do not corrupt a new one on the same 4-tuple', 'Speeds up DNS', 'Encrypts payloads', 'Compresses headers'], correctIndex: 0, explanation: 'Lasts 2*MSL to let stray segments expire.' },
    ],
  },
  {
    id: 'CS04-3',
    title: 'DNS resolution',
    prereq: 'CS04-2',
    summary: 'DNS translates domain names to IP addresses hierarchically: Browser/OS cache -> Recursive Resolver -> Root (`.`) -> TLD (`.com`) -> Authoritative Nameserver. Records include `A` (IPv4), `AAAA` (IPv6), `CNAME` (alias), `TXT`, and `MX`.',
    codeLang: 'text',
    code: `Browser/OS Cache -> Recursive Resolver -> Root (.) -> TLD (.dev) -> Authoritative NS -> 93.184.216.34 (TTL=300s)`,
    tradeoff: 'Short TTLs speed up failover migrations at the expense of higher DNS query volume and slightly higher tail latency.',
    pitfall: 'Setting a CNAME on the apex domain (`example.com`), which violates DNS rules alongside SOA/NS records (use ALIAS/ANAME or A records).',
    qa: ['How do you prepare DNS before migrating a server IP with minimal downtime?', 'Lower the DNS TTL (e.g. from 3600s to 60s) well ahead of the cutover so resolvers refresh quickly when the IP changes.'],
    mcqs: [
      { prompt: 'Which DNS record maps a hostname directly to an IPv4 address?', options: ['CNAME', 'A', 'AAAA', 'MX'], correctIndex: 1, explanation: 'A = IPv4, AAAA = IPv6.' },
      { prompt: 'What controls how long resolvers cache a DNS lookup?', options: ['MTU', 'TTL (Time To Live)', 'TCP Window', 'Port number'], correctIndex: 1, explanation: 'TTL specifies cache lifetime in seconds.' },
      { prompt: 'Which server is authoritative for a domain\'s actual DNS records?', options: ['Browser cache', 'Root server', 'Authoritative nameserver', 'ISP DHCP'], correctIndex: 2, explanation: 'The authoritative NS holds the zone\'s source-of-truth records.' },
      { prompt: 'What does a CNAME record store?', options: ['IPv6 address', 'Canonical alias hostname', 'Mail exchanger priority', 'TLS certificate'], correctIndex: 1, explanation: 'CNAME points one hostname to another hostname.' },
      { prompt: 'Which transport protocol does standard DNS lookup primarily use for small queries?', options: ['UDP port 53 (falling back to TCP for large/DNSSEC payloads)', 'SMTP', 'FTP', 'ICMP'], correctIndex: 0, explanation: 'UDP avoids 3-way handshake latency for single-packet lookups.' },
    ],
  },
  {
    id: 'CS04-4',
    title: 'HTTPS and TLS',
    prereq: 'CS04-3',
    summary: 'TLS provides **confidentiality** (symmetric AEAD encryption like AES-GCM/ChaCha20), **integrity** (authenticated tags), and **authentication** (X.509 certificate chain signed by trusted CA). Asymmetric ECDHE key exchange negotiates an ephemeral symmetric session key with **Forward Secrecy**.',
    codeLang: 'text',
    code: `TLS 1.3 (1-RTT):
ClientHello + KeyShare (ECDHE) ---> Server
Client <--- ServerHello + KeyShare + EncryptedExtensions + Certificate + Finished`,
    tradeoff: 'TLS uses asymmetric crypto ONLY during the handshake to agree on symmetric keys, then encrypts bulk HTTP data with fast symmetric AES-GCM.',
    pitfall: 'Disabling certificate verification (`rejectUnauthorized: false`) in staging/client scripts—opening full MITM vulnerabilities.',
    qa: ['Why does TLS use both asymmetric and symmetric cryptography?', 'Asymmetric crypto (ECDHE/RSA) handles authentication and key exchange without pre-shared secrets, while symmetric AES-GCM encrypts bulk traffic orders of magnitude faster.'],
    mcqs: [
      { prompt: 'What does Forward Secrecy (via ECDHE) guarantee?', options: [
        'Compromising the server private key later cannot decrypt past recorded TLS sessions',
        'No certificates are needed',
        'Passwords are stored in plaintext',
        'TLS skips DNS',
      ], correctIndex: 0, explanation: 'Ephemeral session keys are discarded after the connection.' },
      { prompt: 'How many network round trips does a fresh TLS 1.3 handshake require?', options: ['0', '1 RTT', '3 RTT', '5 RTT'], correctIndex: 1, explanation: 'TLS 1.3 sends key shares in ClientHello, completing handshake in 1 RTT.' },
      { prompt: 'What verifies that a server\'s TLS certificate is legitimate?', options: [
        'Chain of trust signatures leading to a trusted root Certificate Authority + hostname match + validity dates',
        'Server IP ping',
        'HTTP User-Agent',
        'Base64 decoding only',
      ], correctIndex: 0, explanation: 'Browsers validate the CA signature chain and SAN hostname.' },
      { prompt: 'Why not encrypt all HTTP body bytes with RSA?', options: [
        'Asymmetric encryption is orders of magnitude slower and size-limited compared to symmetric AES-GCM',
        'RSA cannot encrypt text',
        'Browsers lack RSA',
        'AES does not need keys',
      ], correctIndex: 0, explanation: 'Hybrid encryption gets the best of both.' },
      { prompt: 'What does HSTS (Strict-Transport-Security) prevent?', options: [
        'SSL-stripping downgrade attacks back to plaintext HTTP',
        'SQL injection',
        'Buffer overflows',
        'DNS caching',
      ], correctIndex: 0, explanation: 'HSTS instructs browsers to connect strictly via HTTPS.' },
    ],
  },
  {
    id: 'CS04-5',
    title: 'WebSockets and SSE',
    prereq: 'CS04-4',
    summary: 'Compare real-time transport options: **Short polling** (wasteful), **SSE (Server-Sent Events)** (simple HTTP/1.1+ unidirectional server-to-client stream with auto-reconnect and `Last-Event-ID`), and **WebSockets** (full-duplex bidirectional persistent frames upgraded via `101 Switching Protocols`).',
    codeLang: 'ts',
    code: `// SSE client with built-in automatic reconnect
const es = new EventSource('/v1/alerts/stream');
es.addEventListener('alert', (e) => console.log(JSON.parse(e.data)));`,
    tradeoff: 'Choose SSE for dashboards, AI token streaming, and alert feeds (Heimdall) where data flows server -> client; choose WebSockets for chat or multiplayer editing requiring low-latency bidirectional frames.',
    pitfall: 'Running stateful in-memory WebSocket maps on 3 backend replicas without a Redis Pub/Sub backplane (messages sent to instance A never reach sockets on instance B).',
    qa: ['When is SSE better than WebSockets?', 'When communication is server-to-client (alerts, notifications, live feeds): SSE works over plain HTTP, handles auto-reconnect natively, and simplifies load balancing.'],
    mcqs: [
      { prompt: 'Which real-time protocol uses standard HTTP response `Content-Type: text/event-stream` and supports automatic reconnect?', options: ['WebSockets', 'Server-Sent Events (SSE)', 'UDP', 'FTP'], correctIndex: 1, explanation: 'EventSource automatically reconnects and sends Last-Event-ID.' },
      { prompt: 'Which protocol is genuinely full-duplex bidirectional?', options: ['SSE', 'WebSockets', 'Long polling', 'HEAD'], correctIndex: 1, explanation: 'Both client and server can push frames simultaneously over a WebSocket.' },
      { prompt: 'What HTTP status code completes a WebSocket upgrade handshake?', options: ['200 OK', '101 Switching Protocols', '204 No Content', '301 Moved'], correctIndex: 1, explanation: 'Upgrade: websocket completes with 101.' },
      { prompt: 'How do horizontally scaled WebSocket servers broadcast events across instances?', options: [
        'Via a shared Pub/Sub broker like Redis Pub/Sub or NATS',
        'Local JS variables',
        'CSS transitions',
        'Browser cookies',
      ], correctIndex: 0, explanation: 'Cross-instance routing requires a pub/sub backplane.' },
      { prompt: 'Why add jitter to WebSocket reconnect backoff?', options: [
        'Prevents thundering herd reconnect storms when a server restarts',
        'Compresses JSON',
        'Changes port 443 to 80',
        'Disables TLS',
      ], correctIndex: 0, explanation: 'Random jitter spreads reconnect load over time.' },
    ],
  },
  {
    id: 'CS04-6',
    title: 'Explain network request',
    prereq: 'CS04-5',
    summary: 'End-to-end "What happens when you visit https://app.example.com": URL parse & HSTS check -> DNS lookup -> TCP 3-way handshake -> TLS 1.3 negotiation -> HTTP request -> CDN/Load Balancer -> Backend service/DB -> Response headers & browser HTML/CSS/JS parse & render pipeline.',
    codeLang: 'text',
    code: `1. Parse URL + HSTS check
2. DNS (Cache -> Resolver -> Root -> TLD -> Auth NS)
3. TCP Handshake (SYN, SYN-ACK, ACK)
4. TLS 1.3 Handshake (ECDHE + X.509 Verify)
5. HTTP/2 GET -> LB -> App -> Postgres/Redis -> 200 OK -> Render`,
    tradeoff: 'HTTP/2 multiplexing + CDN edge caching + keep-alive connection pooling eliminate repeated DNS/TCP/TLS handshakes.',
    pitfall: 'Skipping TLS certificate verification or omitting HTTP caching/ETag explanations in interview walkthroughs.',
    qa: ['Where can latency sneak into an initial HTTPS page load?', 'Cold DNS lookup (1 RTT), TCP handshake (1 RTT), TLS handshake (1 RTT), unindexed DB query on backend, and render-blocking scripts on frontend.'],
    mcqs: [
      { prompt: 'Which step happens BEFORE TCP connection establishment for an uncached domain?', options: ['TLS Finished', 'DNS resolution to IP address', 'DOMContentLoaded', 'HTTP 200'], correctIndex: 1, explanation: 'The client needs the server IP before opening a TCP socket.' },
      { prompt: 'Which HTTP feature lets multiple requests share one TCP connection concurrently without opening 6 sockets?', options: ['HTTP/2 stream multiplexing', 'HTTP/1.0 close', 'Base64', 'Cookies'], correctIndex: 0, explanation: 'HTTP/2 interleaves binary frames over one connection.' },
      { prompt: 'What header lets a browser revalidate a cached resource without re-downloading unchanged bodies?', options: ['If-None-Match (ETag) -> 304 Not Modified', 'User-Agent', 'Set-Cookie', 'Origin'], correctIndex: 0, explanation: '304 saves bandwidth when the ETag matches.' },
      { prompt: 'What role does a Reverse Proxy / Load Balancer play?', options: [
        'Terminates TLS, distributes requests across healthy backend instances, and enforces rate limits',
        'Renders React components',
        'Replaces DNS root servers',
        'Compiles Java bytecode',
      ], correctIndex: 0, explanation: 'Reverse proxies handle edge TLS, routing, and health checks.' },
      { prompt: 'What happens if a DNS lookup fails (NXDOMAIN)?', options: [
        'Browser cannot obtain an IP and fails before TCP/TLS',
        'Browser guesses 127.0.0.1',
        'TLS fixes it',
        'Server returns 500',
      ], correctIndex: 0, explanation: 'No IP address means no socket connection.' },
    ],
  },
  // Week 5 — DB normalization, keys, ACID
  {
    id: 'CS05-1',
    title: 'Normal forms',
    prereq: 'Relational table basics',
    summary: 'Normalization eliminates update/insert/delete anomalies: **1NF** (atomic values, no repeating groups), **2NF** (no partial dependency on part of a composite key), **3NF** (no transitive non-key -> non-key dependencies; "every non-key attribute depends on the key, the whole key, and nothing but the key").',
    codeLang: 'sql',
    code: `-- 3NF: store org_name in organizations(id, name), NOT duplicated on every users row
CREATE TABLE users (id BIGINT PRIMARY KEY, org_id BIGINT REFERENCES organizations(id), email TEXT);`,
    tradeoff: 'Normalize to 3NF by default for clean integrity; selectively denormalize read-heavy counters/snapshots only when measured query bottlenecks justify it.',
    pitfall: 'Storing comma-separated tag IDs inside a relational SQL column when you need to filter/join on individual tags (violates 1NF).',
    qa: ['When is intentional denormalization justified?', 'For read-heavy analytics or immutable invoice snapshots (storing historical billing_address on an invoice so user profile edits do not alter past invoices).'],
    mcqs: [
      { prompt: 'What rule defines First Normal Form (1NF)?', options: [
        'Atomic column values with no repeating array/CSV groups',
        'Zero foreign keys',
        'No indexes allowed',
        'Exactly 3 columns',
      ], correctIndex: 0, explanation: 'Each cell holds a single atomic value.' },
      { prompt: 'Which anomaly happens when updating a duplicated organization name misses 2 out of 500 task rows?', options: ['Update anomaly', 'Deadlock', 'Phantom read', 'Buffer overflow'], correctIndex: 0, explanation: 'Duplicated attributes drift out of sync.' },
      { prompt: 'Third Normal Form (3NF) removes:', options: ['Primary keys', 'Transitive dependencies between non-key columns', 'Foreign keys', 'Indexes'], correctIndex: 1, explanation: 'Non-key attributes should depend directly on the primary key.' },
      { prompt: 'Why store a snapshot of product price on order_items even in a normalized schema?', options: [
        'Historical orders must preserve the price paid at purchase time even if catalog prices change later',
        'To break 1NF',
        'Because JOINs are impossible',
        'To avoid primary keys',
      ], correctIndex: 0, explanation: 'Immutable point-in-time facts are distinct from live catalog attributes.' },
      { prompt: '2NF applies specifically when a table has:', options: ['A composite primary key', 'No columns', 'JSONB only', 'Only 1 row'], correctIndex: 0, explanation: 'Partial dependency can only occur when a key has multiple columns.' },
    ],
  },
  {
    id: 'CS05-2',
    title: 'Primary/foreign keys',
    prereq: 'CS05-1',
    summary: 'Primary keys uniquely identify rows (non-null, immutable). Surrogate keys (`BIGINT GENERATED ALWAYS AS IDENTITY` or `UUIDv7`) decouple identity from mutable business fields like email. Foreign keys enforce referential integrity with `ON DELETE RESTRICT / CASCADE / SET NULL`.',
    codeLang: 'sql',
    code: `CREATE TABLE tasks (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  assignee_id BIGINT REFERENCES users(id) ON DELETE SET NULL
);`,
    tradeoff: 'Random UUIDv4 primary keys cause B-tree page splits and fragmentation under high insert rates; sequential BIGINT or time-ordered UUIDv7 keeps B-tree inserts localized to the rightmost leaf page.',
    pitfall: 'Assuming PostgreSQL automatically creates an index on foreign-key columns (it indexes the referenced PK, NOT the referencing FK column!).',
    qa: ['Does PostgreSQL automatically create an index on a FOREIGN KEY column?', 'No! You must create an explicit index on child foreign-key columns (e.g. tasks(project_id)) for fast joins and parent DELETE checks.'],
    mcqs: [
      { prompt: 'Does PostgreSQL automatically create an index on a referencing FOREIGN KEY column?', options: ['Yes always', 'No, you must explicitly index FK columns for fast joins/deletes', 'Only for UUIDs', 'Only on nullable FKs'], correctIndex: 1, explanation: 'PostgreSQL only auto-indexes PRIMARY KEY and UNIQUE constraints.' },
      { prompt: 'Why can random UUIDv4 primary keys hurt write throughput on large B-tree tables?', options: [
        'Random insertion spreads writes across all leaf pages, causing cache misses and page splits',
        'UUIDs cannot be indexed',
        'SQL forbids 128-bit keys',
        'Random UUIDs violate 3NF',
      ], correctIndex: 0, explanation: 'Monotonic BIGINT or UUIDv7 appends cleanly at the right edge.' },
      { prompt: 'What does `ON DELETE SET NULL` do when a referenced user is deleted?', options: [
        'Deletes all tasks too',
        'Sets tasks.assignee_id to NULL while keeping the tasks',
        'Rejects the delete',
        'Drops the table',
      ], correctIndex: 1, explanation: 'Preserves child records while clearing the dangling reference.' },
      { prompt: 'Why avoid using mutable user email as a primary key referenced by 10 child tables?', options: [
        'Changing an email forces cascading updates across every child table',
        'Emails cannot be unique',
        'Emails are always null',
        'B-tree cannot index text',
      ], correctIndex: 0, explanation: 'Keep email UNIQUE, and use an immutable surrogate PK.' },
      { prompt: 'Difference between UNIQUE constraint and PRIMARY KEY?', options: [
        'A table has at most one PRIMARY KEY (implicitly NOT NULL), whereas multiple UNIQUE constraints (allowing NULLs unless NOT NULL) can exist',
        'No difference',
        'UNIQUE allows duplicate non-null values',
        'PRIMARY KEY allows NULL',
      ], correctIndex: 0, explanation: 'Primary key defines the canonical non-null row identity.' },
    ],
  },
  {
    id: 'CS05-3',
    title: 'ACID',
    prereq: 'CS05-2',
    summary: '**Atomicity** (all-or-nothing via undo/WAL rollback), **Consistency** (constraints & invariants preserved before/after commit), **Isolation** (concurrent transactions do not corrupt each other), **Durability** (committed changes survive crashes via Write-Ahead Logging `fsync`).',
    codeLang: 'text',
    code: `WAL (Write-Ahead Log):
1. Append mutation to WAL buffer -> fsync WAL to disk BEFORE confirming COMMIT
2. Dirty data pages flush lazily to heap tables in background checkpoints`,
    tradeoff: 'Strict durability (`synchronous_commit = on`) guarantees zero committed data loss on power loss with a small fsync latency cost.',
    pitfall: 'Assuming two separate HTTP requests share a database transaction, or confusing ACID consistency with distributed CAP consistency.',
    qa: ['How does PostgreSQL achieve Durability without rewriting random heap pages on every COMMIT?', 'By appending sequential records to the Write-Ahead Log (WAL) and fsyncing only the sequential log on COMMIT; dirty pages flush asynchronously during checkpoints.'],
    mcqs: [
      { prompt: 'Which ACID property ensures all operations in a transfer (debit + credit) succeed together or fail together?', options: ['Atomicity', 'Isolation', 'Durability', 'Availability'], correctIndex: 0, explanation: 'Atomicity prevents half-completed transactions.' },
      { prompt: 'What mechanism makes PostgreSQL commits durable against sudden crashes?', options: ['Write-Ahead Log (WAL) flushed to disk before commit ACK', 'Browser localStorage', 'RAM-only cache', 'JSON export'], correctIndex: 0, explanation: 'Crash recovery replays committed WAL records.' },
      { prompt: 'Which ACID property governs how concurrent transactions see each other\'s uncommitted/committed writes?', options: ['Atomicity', 'Isolation', 'Durability', 'Normalization'], correctIndex: 1, explanation: 'Isolation levels control concurrency anomalies.' },
      { prompt: 'Does ACID Consistency prevent a buggy app from setting an incorrect title if no constraint forbids it?', options: [
        'No, DB consistency only enforces declared schema constraints/triggers/atomicity rules',
        'Yes, DB reads developer intent',
        'Only in MySQL',
        'Only with Redis',
      ], correctIndex: 0, explanation: 'Declare CHECK, NOT NULL, UNIQUE, and FK constraints so the DB enforces invariants.' },
      { prompt: 'What does ROLLBACK do?', options: [
        'Discards all changes made in the current uncommitted transaction',
        'Deletes the table',
        'Restarts the DB',
        'Clears indexes',
      ], correctIndex: 0, explanation: 'Undoes uncommitted work cleanly.' },
    ],
  },
  {
    id: 'CS05-4',
    title: 'SQL joins',
    prereq: 'CS05-3',
    summary: 'Physical join execution strategies in PostgreSQL: **Nested Loop Join** (great for small outer set + indexed inner lookup), **Hash Join** (builds in-memory hash table on smaller input, great for large unsorted equi-joins), and **Merge Join** (scans two pre-sorted inputs in O(N+M)).',
    codeLang: 'sql',
    code: `EXPLAIN ANALYZE
SELECT u.email, o.name
FROM users u
JOIN organizations o ON o.id = u.org_id;`,
    tradeoff: 'PostgreSQL planner picks Hash Join for bulk joins, Nested Loop when one side is tiny/filtered with an index, and Merge Join when inputs are already sorted by join key.',
    pitfall: 'Writing an N+1 loop in backend code (1 query for projects, then 100 queries for tasks) instead of 1 SQL JOIN or `WHERE project_id = ANY($1)`.',
    qa: ['When does PostgreSQL prefer Nested Loop Join over Hash Join?', 'When the outer filtered set has very few rows and the inner table has an index on the join key, avoiding building a full hash table.'],
    mcqs: [
      { prompt: 'Which physical join strategy is ideal when joining 5 filtered projects against an indexed 10M-row tasks table?', options: ['Nested Loop with Index Scan', 'Cross Join', 'Bubble Sort Join', 'Sequential Full Scan both'], correctIndex: 0, explanation: '5 indexed lookups take microseconds.' },
      { prompt: 'Which physical join handles large unsorted equi-joins best?', options: ['Hash Join', 'Cartesian Join', 'Nested Loop without index', 'Recursion'], correctIndex: 0, explanation: 'Hash Join hashes the smaller table and probes once per row of the larger table.' },
      { prompt: 'What is an N+1 query bug?', options: [
        'Fetching N parent rows in 1 query, then firing N separate queries inside a loop for each child list',
        'Joining N+1 tables',
        'Having N+1 indexes',
        'Using OFFSET N+1',
      ], correctIndex: 0, explanation: 'Replace with a JOIN or batched IN / ANY($1) query.' },
      { prompt: 'When can Merge Join run without an explicit Sort step?', options: [
        'When both inputs are already ordered by the join key (e.g. via B-tree index scans)',
        'Always',
        'Never',
        'Only on NULL keys',
      ], correctIndex: 0, explanation: 'Ordered index scans feed Merge Join directly.' },
      { prompt: 'What happens if work_mem is too small for a Hash Join?', options: [
        'PostgreSQL spills hash batches to temporary disk files',
        'Query returns wrong rows',
        'Index drops automatically',
        'Crash',
      ], correctIndex: 0, explanation: 'Multi-batch disk hash joins slow down noticeably.' },
    ],
  },
  {
    id: 'CS05-5',
    title: 'Index basics',
    prereq: 'CS05-4',
    summary: 'B+Tree indexes maintain sorted keys in balanced shallow trees (typically depth 3–4 even for tens of millions of rows) with linked leaf pages pointing to heap tuple IDs (`ctid`). Supports `=`, `<`, `<=`, `>`, `>=`, `BETWEEN`, and prefix `LIKE \'abc%\'`.',
    codeLang: 'sql',
    code: `CREATE INDEX idx_users_org_active ON users (org_id, active);`,
    tradeoff: 'Reads drop from O(N) sequential scan to O(log N) tree traversal, while writes pay extra B-tree maintenance and storage.',
    pitfall: 'Wrapping an indexed column in a function (`WHERE LOWER(email) = ...`) without creating a matching functional index (`ON users (LOWER(email))`).',
    qa: ['Why do B+Trees stay only 3–4 levels deep for millions of rows?', 'High fan-out! Each 8 KB index page holds hundreds of keys/pointers, so 300^3 = 27 million entries fit in 3 levels.'],
    mcqs: [
      { prompt: 'What makes a query predicate "sargable"?', options: [
        'The indexed column sits unmodified on one side of a comparison so the engine can use an index range scan',
        'It uses SELECT *',
        'It contains OR across 5 tables',
        'It uses OFFSET',
      ], correctIndex: 0, explanation: 'Sargable = Search ARGument ABLE.' },
      { prompt: 'Which lookup can use a standard B-tree index on `email`?', options: [
        "WHERE email LIKE 'ananya%'",
        "WHERE email LIKE '%@example.com'",
        "WHERE LOWER(email) = 'a@b.com' (without expression index)",
        "WHERE email ~ '.*a.*'",
      ], correctIndex: 0, explanation: 'Prefix pattern \'ananya%\' forms a contiguous B-tree range.' },
      { prompt: 'What is the approximate height of a B+Tree holding 50 million rows?', options: ['3 to 4 levels', '50 levels', '1,000 levels', '25 million levels'], correctIndex: 0, explanation: 'High branching factor keeps depth tiny.' },
      { prompt: 'How can `WHERE LOWER(email) = $1` use an index in PostgreSQL?', options: [
        'Create an expression index: CREATE INDEX ON users (LOWER(email))',
        'Impossible',
        'Add LIMIT 1',
        'Use VARCHAR(10)',
      ], correctIndex: 0, explanation: 'PostgreSQL indexes arbitrary deterministic expressions.' },
      { prompt: 'What is the cost of adding 10 unnecessary indexes on a write-heavy table?', options: [
        'Every INSERT/UPDATE/DELETE must update all 10 B-trees and generate extra WAL',
        'Zero cost',
        'Slower SELECTs only',
        'Breaks ACID',
      ], correctIndex: 0, explanation: 'Index only columns that queries actually filter/sort/join on.' },
    ],
  },
  {
    id: 'CS05-6',
    title: 'Design schema',
    prereq: 'CS05-5',
    summary: 'Schema design workshop: translate product requirements (like EOP multi-tenant organizations, projects, tasks, tickets, invoices, and audit events) into normalized tables, constraints, cascade rules, and query-driven composite indexes.',
    codeLang: 'sql',
    code: `-- Query-driven check constraint + partial unique index
ALTER TABLE invoices ADD CONSTRAINT chk_positive_amount CHECK (amount >= 0);`,
    tradeoff: 'Enforcing invariants at the DB layer (`CHECK`, `NOT NULL`, `UNIQUE`, `FK`) protects data integrity even when multiple services or scripts write to the DB.',
    pitfall: 'Soft-deleting (`deleted_at`) rows while keeping a plain `UNIQUE(email)` constraint (blocks re-registering an email unless using `UNIQUE(email) WHERE deleted_at IS NULL`).',
    qa: ['How do you enforce unique emails only among non-deleted users in PostgreSQL?', 'Use a partial unique index: `CREATE UNIQUE INDEX uq_active_email ON users(LOWER(email)) WHERE deleted_at IS NULL;`'],
    mcqs: [
      { prompt: 'How do you enforce uniqueness only for active (non-soft-deleted) rows in PostgreSQL?', options: [
        'Partial unique index with WHERE deleted_at IS NULL',
        'Application-only check',
        'PRIMARY KEY',
        'DISABLE TRIGGER',
      ], correctIndex: 0, explanation: 'Partial unique indexes enforce constraints conditionally.' },
      { prompt: 'Why add CHECK (amount >= 0) in SQL even when the API validates input?', options: [
        'Defense-in-depth protects data from scripts, migrations, or future buggy endpoints',
        'Replaces API validation',
        'Improves network speed',
        'Removes need for backups',
      ], correctIndex: 0, explanation: 'Database constraints are the final integrity guardrail.' },
      { prompt: 'Which data type represents exact monetary values safely in PostgreSQL?', options: ['FLOAT4', 'DOUBLE PRECISION', 'NUMERIC(12,2) or BIGINT minor units', 'TEXT'], correctIndex: 2, explanation: 'NUMERIC / integer cents avoid binary floating-point rounding.' },
      { prompt: 'When designing a multi-tenant table, which column should almost always be NOT NULL + indexed?', options: ['org_id', 'notes', 'avatar_url', 'bio'], correctIndex: 0, explanation: 'Tenant scoping relies on org_id.' },
      { prompt: 'What should you verify before finalizing a schema migration?', options: [
        'Core access patterns (top queries) have matching indexes and zero N+1 joins',
        'Random column names',
        'No foreign keys',
        'No constraints',
      ], correctIndex: 0, explanation: 'Design tables and indexes hand-in-hand with actual queries.' },
    ],
  },
  // Week 6 — Isolation levels, deadlocks, B-tree plans
  {
    id: 'CS06-1',
    title: 'Isolation anomalies',
    prereqs: ['CS05-3'],
    summary: 'Concurrency anomalies: **Dirty Read** (reading uncommitted writes), **Non-Repeatable Read** (re-reading a row sees another committed update), **Phantom Read** (re-running a range query sees newly inserted matching rows), and **Write Skew** (two transactions read overlapping sets and make disjoint updates that violate a global invariant). PostgreSQL defaults to **Read Committed** (no dirty reads) and implements **Repeatable Read** + **Serializable** (SSI) via MVCC.',
    codeLang: 'sql',
    code: `BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT SUM(amount) FROM invoices WHERE org_id = 1;
-- Sees a consistent snapshot taken at first statement`,
    tradeoff: 'Read Committed avoids serialization retries; Repeatable Read gives consistent multi-query snapshots (e.g. reports/backups); Serializable prevents even Write Skew at the cost of `40001` retry handling.',
    pitfall: 'Assuming PostgreSQL Repeatable Read prevents Write Skew—only `SERIALIZABLE` (or explicit `FOR UPDATE` locking) prevents Write Skew.',
    qa: ['How does PostgreSQL MVCC avoid readers blocking writers?', 'Each row version carries xmin/xmax transaction IDs; readers inspect the snapshot matching their transaction visibility without taking read locks against writers.'],
    mcqs: [
      { prompt: 'What is PostgreSQL\'s default transaction isolation level?', options: ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'], correctIndex: 1, explanation: 'Read Committed prevents dirty reads and takes a fresh snapshot per statement.' },
      { prompt: 'Which anomaly occurs when a query repeated in the same transaction sees new rows inserted by a concurrent commit?', options: ['Dirty Read', 'Phantom Read', 'Syntax Error', 'Index Corruption'], correctIndex: 1, explanation: 'Range predicates pick up newly committed rows under Read Committed.' },
      { prompt: 'How does PostgreSQL handle Read Uncommitted if requested?', options: [
        'Treats it as Read Committed (PostgreSQL never allows dirty reads)',
        'Reads dirty pages',
        'Throws error',
        'Uses table locks',
      ], correctIndex: 0, explanation: 'MVCC inherently prevents dirty reads.' },
      { prompt: 'Which anomaly can still occur under PostgreSQL Snapshot Isolation (Repeatable Read)?', options: ['Dirty read', 'Write skew', 'Lost update on same row', 'Non-repeatable read'], correctIndex: 1, explanation: 'Use SERIALIZABLE or explicit locks to prevent disjoint-row write skew.' },
      { prompt: 'What must application code do when using SERIALIZABLE isolation?', options: [
        'Retry the transaction cleanly on SQLSTATE 40001 serialization_failure',
        'Ignore errors',
        'Disable WAL',
        'Use SELECT *',
      ], correctIndex: 0, explanation: 'SSI aborts conflicting transactions with 40001 so the client retries.' },
    ],
  },
  {
    id: 'CS06-2',
    title: 'Deadlocks',
    prereqs: ['CS06-1'],
    summary: 'A deadlock occurs when Transaction A holds Lock 1 waiting for Lock 2, while Transaction B holds Lock 2 waiting for Lock 1. PostgreSQL runs a deadlock detector after `deadlock_timeout` (default 1s) and aborts one victim transaction (`40P01`). Prevention: **acquire locks in a consistent canonical order** (e.g. sort account IDs ascending before `SELECT ... FOR UPDATE`).',
    codeLang: 'sql',
    code: `-- Lock accounts in ascending ID order to prevent A->B / B->A deadlocks
SELECT id, balance FROM accounts WHERE id IN (10, 25) ORDER BY id FOR UPDATE;`,
    tradeoff: 'Consistent lock ordering eliminates circular-wait deadlocks cleanly without requiring global table locks.',
    pitfall: 'Updating rows inside a long transaction while calling slow external HTTP APIs (holding DB locks for seconds).',
    qa: ['Name the 4 Coffman conditions and which one canonical lock ordering breaks.', 'Mutual exclusion, hold-and-wait, no preemption, circular wait. Canonical lock ordering breaks circular wait.'],
    mcqs: [
      { prompt: 'What is the simplest effective rule to prevent two-row update deadlocks in SQL?', options: [
        'Always lock rows in consistent ascending primary-key order',
        'Retry forever without delay',
        'Use Read Uncommitted',
        'Drop foreign keys',
      ], correctIndex: 0, explanation: 'Consistent ordering breaks circular wait.' },
      { prompt: 'How does PostgreSQL resolve a detected deadlock?', options: [
        'Hangs forever',
        'Aborts one victim transaction with deadlock_detected (40P01) so the other proceeds',
        'Restarts the cluster',
        'Commits both halfway',
      ], correctIndex: 1, explanation: 'The victim rolls back cleanly and can be retried.' },
      { prompt: 'Why never make external HTTP calls inside an open database transaction?', options: [
        'Network stalls hold row locks and connection pool slots open, escalating contention and deadlocks',
        'HTTP fails inside SQL',
        'JSON cannot serialize',
        'WAL overflows',
      ], correctIndex: 0, explanation: 'Keep DB transactions short and local.' },
      { prompt: 'Which Coffman condition is broken by locking all needed rows in sorted order?', options: ['Mutual exclusion', 'Circular wait', 'Atomicity', 'Durability'], correctIndex: 1, explanation: 'No cycle can form in a total order.' },
      { prompt: 'What does `FOR UPDATE SKIP LOCKED` enable in job queues?', options: [
        'Workers claim distinct unlocked pending jobs immediately without blocking each other',
        'Skips ACID',
        'Deletes jobs',
        'Causes deadlocks',
      ], correctIndex: 0, explanation: 'Ideal for PostgreSQL-backed worker queues.' },
    ],
  },
  {
    id: 'CS06-3',
    title: 'B-tree and query plans',
    prereqs: ['CS05-5'],
    summary: '`EXPLAIN (ANALYZE, BUFFERS)` runs the query and prints planned vs actual rows, execution time, and buffer hits/reads. Watch for **bad row-count estimates** (outdated `ANALYZE` statistics causing wrong join choices) and **Sort Method: external merge Disk** (`work_mem` pressure).',
    codeLang: 'sql',
    code: `EXPLAIN (ANALYZE, BUFFERS)
SELECT t.id, t.title FROM tasks t WHERE t.project_id = 1 AND t.status = 'open';`,
    tradeoff: 'Always test `EXPLAIN ANALYZE` on realistic data volume—on 10-row dev tables, Postgres rightly picks Seq Scan.',
    pitfall: 'Running `EXPLAIN ANALYZE` on an `INSERT/UPDATE/DELETE` in production without wrapping it in `BEGIN; ... ROLLBACK;`.',
    qa: ['Difference between EXPLAIN and EXPLAIN ANALYZE?', 'EXPLAIN shows planner estimates only without running the query; EXPLAIN ANALYZE actually executes the query and reports real row counts and timings.'],
    mcqs: [
      { prompt: 'What happens when you run `EXPLAIN ANALYZE DELETE FROM tasks` outside a transaction?', options: [
        'It actually deletes the rows because ANALYZE executes the query',
        'It only simulates deletion',
        'PostgreSQL refuses',
        'It restores rows afterward',
      ], correctIndex: 0, explanation: 'Wrap write EXPLAIN ANALYZE calls in BEGIN; ... ROLLBACK;.' },
      { prompt: 'What does a huge gap between `rows=10` estimated and `actual rows=100000` indicate?', options: [
        'Stale table statistics (run ANALYZE) or correlated columns needing extended statistics',
        'SSD failure',
        'Broken SQL syntax',
        'Too much RAM',
      ], correctIndex: 0, explanation: 'Bad cardinality estimates lead to suboptimal join algorithms.' },
      { prompt: 'What does `BUFFERS` add to `EXPLAIN ANALYZE`?', options: [
        'Shared cache hits vs physical disk reads per plan node',
        'Network packet capture',
        'User permissions',
        'Row locks',
      ], correctIndex: 0, explanation: 'Shows true I/O work independent of cold/warm timing jitter.' },
      { prompt: 'Which scan reads only the index without visiting heap table pages (when visibility map marks pages all-visible)?', options: ['Seq Scan', 'Index Only Scan', 'Bitmap Heap Scan', 'Tid Scan'], correctIndex: 1, explanation: 'Index Only Scan skips heap fetches.' },
      { prompt: 'Why might an Index Scan beat Bitmap Heap Scan, and vice versa?', options: [
        'Index Scan excels for very few rows; Bitmap Heap Scan sorts heap page pointers to avoid random I/O for moderate match sets',
        'Bitmap scans are for images only',
        'Index Scans require no index',
        'Identical',
      ], correctIndex: 0, explanation: 'Bitmap scans coalesce multiple index matches per heap page.' },
    ],
  },
  {
    id: 'CS06-4',
    title: 'Composite indexes',
    prereq: 'CS06-3',
    summary: 'Order columns in composite indexes using **Equality -> Sort -> Range** (ESR rule). Putting a range column (`created_at > ...`) before an equality column (`status = ...`) breaks index ordering for `status`.',
    codeLang: 'sql',
    code: `-- Query: WHERE org_id = $1 AND status = 'open' ORDER BY due_date ASC
CREATE INDEX idx_tasks_org_status_due ON tasks (org_id, status, due_date);`,
    tradeoff: 'One well-designed composite index `(org_id, status, due_date)` eliminates separate sorting and covers single-column `org_id` queries via leftmost prefix.',
    pitfall: 'Creating `(a)`, `(a, b)`, and `(a, b, c)` separately—`(a, b, c)` already accelerates `(a)` and `(a, b)`.',
    qa: ['Why follow Equality -> Sort -> Range when ordering composite index columns?', 'Equality filters pin exact subtrees so subsequent columns remain sorted for ORDER BY or a final range scan.'],
    mcqs: [
      { prompt: 'Using the ESR rule for `WHERE org_id = $1 AND created_at >= $2 ORDER BY priority`, wait—if query is `WHERE org_id = $1 AND status = $2 ORDER BY created_at DESC`, what is the best index?', options: [
        '(created_at, org_id, status)',
        '(org_id, status, created_at DESC)',
        '(status, created_at)',
        '(id)',
      ], correctIndex: 1, explanation: 'Equality columns (org_id, status) first, then sort column created_at DESC.' },
      { prompt: 'If you already have index `(org_id, project_id)`, do you usually also need a separate index on `(org_id)` alone?', options: [
        'No, `(org_id, project_id)` serves `(org_id)` lookups via its leftmost prefix',
        'Yes always',
        'Only for BIGINT',
        'Only in SQLite',
      ], correctIndex: 0, explanation: 'Leftmost prefixes reuse the same B-tree.' },
      { prompt: 'What happens if a range condition `due_date > ...` comes BEFORE equality `status = ...` in index `(due_date, status)`?', options: [
        'Inside the range of due_dates, status values are no longer contiguous, reducing index efficiency',
        'Faster than equality-first',
        'Postgres rejects the index',
        'Sorts automatically',
      ], correctIndex: 0, explanation: 'Put equality predicates before range predicates.' },
      { prompt: 'Which index property lets `ORDER BY created_at DESC` avoid an explicit Sort node?', options: [
        'Index leaf order matching the ORDER BY direction',
        'Hash index',
        'GIN index',
        'Partial index without order',
      ], correctIndex: 0, explanation: 'B-trees store entries sorted so forward/backward index scans emit ordered rows.' },
      { prompt: 'Can a Hash index serve range queries like `amount > 100`?', options: ['No, Hash indexes only support equality `=`', 'Yes', 'Only on dates', 'Only with LIMIT'], correctIndex: 0, explanation: 'Use B-tree for ranges and ordering.' },
    ],
  },
  {
    id: 'CS06-5',
    title: 'Transactions and rollback',
    prereq: 'CS06-2',
    summary: 'Savepoints (`SAVEPOINT sp1; ... ROLLBACK TO sp1;`) allow partial rollback inside a larger transaction without aborting earlier valid work. Keep transactions free of user I/O and handle idempotent retries cleanly.',
    codeLang: 'sql',
    code: `BEGIN;
INSERT INTO organizations(id, name) VALUES (99, 'Temp');
SAVEPOINT before_user;
-- risky insert; if it fails: ROLLBACK TO SAVEPOINT before_user;
COMMIT;`,
    tradeoff: 'Excessive subtransactions/savepoints (>64 per transaction in high-concurrency Postgres) add subtrans SLRU overhead—use sparingly.',
    pitfall: 'Catching an error in app code after a failed SQL statement inside `BEGIN` and firing more queries without `ROLLBACK` or `ROLLBACK TO SAVEPOINT` (Postgres rejects with `25P02 current transaction is aborted`).',
    qa: ['What does PostgreSQL error 25P02 ("current transaction is aborted") mean?', 'An earlier statement in the same transaction threw an error; PostgreSQL refuses further commands until ROLLBACK or ROLLBACK TO SAVEPOINT.'],
    mcqs: [
      { prompt: 'What SQL construct rolls back only part of an active transaction?', options: ['SAVEPOINT + ROLLBACK TO SAVEPOINT', 'TRUNCATE', 'VACUUM', 'EXPLAIN'], correctIndex: 0, explanation: 'Savepoints mark intermediate rollback checkpoints.' },
      { prompt: 'What happens if your app catches a unique violation inside `BEGIN...COMMIT` and tries another INSERT without rolling back?', options: [
        'PostgreSQL throws 25P02: current transaction is aborted',
        'It commits the failed row too',
        'Auto-commits',
        'Drops the constraint',
      ], correctIndex: 0, explanation: 'Must issue ROLLBACK (or use ON CONFLICT / SAVEPOINT).' },
      { prompt: 'Why prefer `INSERT ... ON CONFLICT DO NOTHING` over `SAVEPOINT` for bulk upserts?', options: [
        'Avoids subtransaction overhead and keeps bulk throughput high',
        'Disables ACID',
        'Skips WAL',
        'Only works on 1 row',
      ], correctIndex: 0, explanation: 'ON CONFLICT handles expected duplicates cleanly without subtransaction churn.' },
      { prompt: 'When is a transaction visible to other connections?', options: ['Only after COMMIT completes', 'Immediately on INSERT', 'On SAVEPOINT', 'Before BEGIN'], correctIndex: 0, explanation: 'Uncommitted writes remain invisible under PostgreSQL MVCC.' },
      { prompt: 'What happens if a database connection drops mid-transaction before COMMIT?', options: [
        'PostgreSQL automatically rolls back the uncommitted transaction',
        'Commits half the rows',
        'Locks the DB forever',
        'Deletes the schema',
      ], correctIndex: 0, explanation: 'Atomicity guarantees uncommitted work is rolled back.' },
    ],
  },
  {
    id: 'CS06-6',
    title: 'SQL mock',
    prereq: 'CS06-5',
    summary: 'End-to-end SQL interview synthesis: combine joins, CTEs, window rankings, sargable date ranges, composite indexes, and transaction isolation into timed whiteboard explanations.',
    codeLang: 'sql',
    code: `WITH org_totals AS (
  SELECT org_id, SUM(amount) AS paid_total
  FROM invoices WHERE status = 'paid'
  GROUP BY org_id
)
SELECT o.name, COALESCE(ot.paid_total, 0) AS paid_total
FROM organizations o LEFT JOIN org_totals ot ON ot.org_id = o.id;`,
    tradeoff: 'Always explain both query correctness (NULL/zero-row edge cases) and index strategy (`(status, org_id) INCLUDE (amount)`).',
    pitfall: 'Forgetting `COALESCE` or `LEFT JOIN` when asked for "all organizations including those with zero paid invoices".',
    qa: ['Checklist before declaring a SQL interview answer done?', 'Verify NULLs, duplicate rows from 1:N joins, zero-match outer rows (LEFT JOIN + COALESCE), tie-breakers, and index sargability.'],
    mcqs: [
      { prompt: 'Which edge case should you check first on any "per organization" report?', options: [
        'Organizations with 0 matching child rows (LEFT JOIN + COUNT(child.id) / COALESCE)',
        'Font color',
        'HTML escaping',
        'CSS layout',
      ], correctIndex: 0, explanation: 'Inner joins silently drop zero-activity organizations.' },
      { prompt: 'Which clause replaces correlated top-1-per-group subqueries cleanly?', options: [
        'ROW_NUMBER() / DENSE_RANK() OVER (PARTITION BY ... ORDER BY ...)',
        'CROSS JOIN',
        'UNION',
        'HAVING TRUE',
      ], correctIndex: 0, explanation: 'Window functions compute top-N-per-group in a single pass.' },
      { prompt: 'How do you prevent division-by-zero in completion ratio SQL?', options: ['NULLIF(total, 0)', 'COALESCE(0, total)', 'DISTINCT', 'LIMIT 0'], correctIndex: 0, explanation: 'Dividing by NULLIF(total, 0) yields NULL safely.' },
      { prompt: 'To find items in A missing from B safely with NULLs, prefer:', options: ['NOT EXISTS', 'NOT IN', 'CROSS JOIN', 'NATURAL JOIN'], correctIndex: 0, explanation: 'NOT EXISTS is immune to NULLs in the subquery.' },
      { prompt: 'What index serves `WHERE org_id = $1 AND status = $2 ORDER BY created_at DESC`?', options: ['(org_id, status, created_at DESC)', '(created_at)', '(status)', '(id)'], correctIndex: 0, explanation: 'Follows Equality -> Sort order.' },
    ],
  },
  // Week 7 — OS: Processes, threads, scheduling, concurrency, mutex/semaphore
  {
    id: 'CS07-1',
    title: 'Process vs thread',
    prereq: 'Computer architecture basics',
    summary: 'A **process** is an OS isolation unit with its own virtual address space, file descriptor table, and PCB. A **thread** is an execution unit inside a process sharing heap/code/open files while maintaining its own stack, registers, and program counter.',
    codeLang: 'text',
    code: `Process Address Space:
[ Code | Data | Heap (SHARED by threads) ... <--- Thread 1 Stack | Thread 2 Stack ]`,
    tradeoff: 'Processes give strong fault isolation (one crash does not corrupt peers) with heavier IPC/context-switch cost; threads share memory cheaply but risk data races.',
    pitfall: 'Assuming two threads automatically have isolated heaps (they share heap memory, requiring synchronization for mutable shared state).',
    qa: ['What does a thread keep private vs share with sibling threads?', 'Private: stack, registers, program counter, thread-local storage. Shared: virtual address space (code, globals, heap) and open file descriptors.'],
    mcqs: [
      { prompt: 'Which memory region is private to each thread rather than shared across threads in a process?', options: ['Heap', 'Global static data', 'Thread call stack & CPU registers', 'Code segment'], correctIndex: 2, explanation: 'Each thread needs an independent call stack and register context.' },
      { prompt: 'Why is inter-thread communication faster than IPC between separate processes?', options: [
        'Threads share the same virtual address space directly without kernel pipe/socket copies',
        'Threads have no OS scheduler',
        'Processes cannot use RAM',
        'Threads skip CPU caches',
      ], correctIndex: 0, explanation: 'Shared heap avoids crossing address-space boundaries.' },
      { prompt: 'What happens if one thread dereferences an invalid pointer (SIGSEGV)?', options: [
        'The entire parent process typically terminates',
        'Only that function skips',
        'Other processes crash too',
        'OS ignores it',
      ], correctIndex: 0, explanation: 'Threads share one fault domain.' },
      { prompt: 'Why do browsers isolate tabs into separate processes?', options: [
        'Security sandboxing and crash isolation across origins',
        'To disable JavaScript',
        'Because threads cannot run HTTP',
        'To avoid virtual memory',
      ], correctIndex: 0, explanation: 'A hung or compromised tab cannot read another process\'s memory.' },
      { prompt: 'What stores per-process OS metadata (PID, state, page table pointer)?', options: ['PCB (Process Control Block)', 'DOM', 'JWT', 'WAL'], correctIndex: 0, explanation: 'OS tracks processes via PCBs.' },
    ],
  },
  {
    id: 'CS07-2',
    title: 'CPU scheduling',
    prereq: 'CS07-1',
    summary: 'Schedulers balance **throughput**, **turnaround time**, **response time**, and **fairness**: FCFS (convoy effect), SJF (optimal avg wait, needs burst prediction), Round Robin (time quantum `q`, great response time), and MLFQ (multi-level feedback queues prioritizing interactive I/O-bound tasks).',
    codeLang: 'text',
    code: `Round Robin Quantum Trade-off:
- Too small q -> high context-switch overhead
- Too large q -> degrades into FCFS (poor interactive responsiveness)`,
    tradeoff: 'Linux CFS (Completely Fair Scheduler) / EEVDF allocates CPU proportionally by virtual runtime (`vruntime`), preventing starvation.',
    pitfall: 'Starvation in strict priority scheduling without priority aging (fixed in MLFQ by periodic priority boost).',
    qa: ['What is the convoy effect in FCFS?', 'A single long CPU-bound job holds the CPU while many short I/O-bound jobs wait behind it, hurting average response time.'],
    mcqs: [
      { prompt: 'What happens in Round Robin if the time quantum q is tiny (e.g. 10 microseconds)?', options: [
        'Context-switch overhead dominates useful CPU work',
        'Throughput doubles',
        'No context switches happen',
        'Turns into SJF',
      ], correctIndex: 0, explanation: 'Switching registers/TLB too often wastes CPU cycles.' },
      { prompt: 'Which problem does priority aging solve in MLFQ?', options: ['Starvation of low-priority CPU-bound jobs', 'Disk fragmentation', 'SQL injection', 'Cache misses'], correctIndex: 0, explanation: 'Periodically boosting long-waiting tasks prevents indefinite starvation.' },
      { prompt: 'What is the convoy effect?', options: [
        'Short jobs stuck waiting behind one long CPU-bound job in FCFS',
        'Deadlock between mutexes',
        'Memory paging',
        'TCP congestion',
      ], correctIndex: 0, explanation: 'Hurts response time and device utilization.' },
      { prompt: 'Which metric measures time from request submission to first response?', options: ['Response time', 'Throughput', 'Page fault rate', 'Disk IOPS'], correctIndex: 0, explanation: 'Interactive apps optimize response time; batch systems optimize throughput.' },
      { prompt: 'Difference between preemptive and cooperative scheduling?', options: [
        'Preemptive interrupts running tasks via timer tick; cooperative waits for task yield/block',
        'No difference',
        'Cooperative uses multiple CPUs only',
        'Preemptive forbids threads',
      ], correctIndex: 0, explanation: 'Modern OSes use preemptive multitasking so runaway loops cannot freeze the machine.' },
    ],
  },
  {
    id: 'CS07-3',
    title: 'Context switching',
    prereq: 'CS07-2',
    summary: 'A context switch saves the outgoing task\'s CPU registers, stack pointer, and program counter, then loads the incoming task\'s state. Switching **processes** also switches virtual memory address space (page table / CR3 + potential TLB cold misses), making process switches costlier than thread switches.',
    codeLang: 'text',
    code: `Context Switch Costs:
1. Direct: Save/restore registers, kernel mode trap overhead (~microseconds)
2. Indirect: Cold L1/L2 CPU cache + TLB misses after switching`,
    tradeoff: 'Async event loops / virtual threads (Java 21 `Thread.ofVirtual()`) handle 100k+ concurrent I/O waits without 100k OS thread stacks and kernel context switches.',
    pitfall: 'Spawning 5,000 OS platform threads on an 8-core machine (thrashing CPU caches and burning 5 GB just on 1 MB stacks).',
    qa: ['Why are Java 21 Virtual Threads much cheaper than OS platform threads for I/O-bound workloads?', 'Virtual threads are user-mode continuations multiplexed over a small ForkJoinPool of carrier OS threads; blocking on I/O unmounts the continuation without blocking an OS kernel thread.'],
    mcqs: [
      { prompt: 'Why is switching between two processes more expensive than switching two threads of the same process?', options: [
        'Process switch changes virtual memory page tables (causing TLB/cache invalidation)',
        'Threads have no registers',
        'Processes do not use RAM',
        'Threads skip the CPU',
      ], correctIndex: 0, explanation: 'Sibling threads share the same virtual address space.' },
      { prompt: 'What is the hidden indirect cost of frequent context switching?', options: [
        'Cold CPU caches (L1/L2) and TLB misses',
        'DNS failures',
        'Disk formatting',
        'Higher heap allocation',
      ], correctIndex: 0, explanation: 'Warm cache lines are evicted by competing tasks.' },
      { prompt: 'For CPU-bound computation on an 8-core CPU, roughly how many worker threads maximize throughput?', options: ['~8 (number of physical/logical cores)', '5,000', '1', '100,000'], correctIndex: 0, explanation: 'Extra CPU-bound threads only add context-switch overhead.' },
      { prompt: 'What makes virtual threads / coroutines ideal for high-concurrency I/O?', options: [
        'They park cheaply in user space when awaiting I/O without tying up kernel threads',
        'They double CPU clock speed',
        'They bypass networks',
        'They replace databases',
      ], correctIndex: 0, explanation: 'Millions of parked I/O tasks consume kilobytes rather than megabytes.' },
      { prompt: 'What hardware structure caches recent virtual-to-physical page translations?', options: ['TLB (Translation Lookaside Buffer)', 'ALU', 'BIOS', 'NIC'], correctIndex: 0, explanation: 'TLB accelerates virtual memory translation.' },
    ],
  },
  {
    id: 'CS07-4',
    title: 'Concurrency',
    prereqs: ['CS07-3'],
    summary: '**Concurrency** is structuring multiple independent tasks that make progress via interleaving (even on 1 core); **Parallelism** is executing multiple tasks simultaneously on multiple CPU cores. Java provides `ExecutorService`, `CompletableFuture`, `volatile` (visibility + happens-before, NOT atomicity!), and `AtomicInteger` (CAS).',
    codeLang: 'java',
    code: `// count++ is NOT atomic even with volatile! Use AtomicInteger (CAS)
private final AtomicInteger counter = new AtomicInteger(0);
public int increment() { return counter.incrementAndGet(); }`,
    tradeoff: 'Lock-free `Atomic*` CAS scales better than `synchronized` under light/moderate contention, while `synchronized`/`ReentrantLock` is clearer for multi-variable invariants.',
    pitfall: 'Marking a counter `volatile int count` and assuming `count++` is thread-safe (`count++` is read-modify-write: 3 separate steps!).',
    qa: ['Why is `volatile int count; count++;` NOT thread-safe?', 'volatile guarantees cross-thread visibility and ordering, NOT atomicity of read-modify-write; two threads can both read 5 and write 6.'],
    mcqs: [
      { prompt: 'What does Java `volatile` guarantee?', options: [
        'Visibility across threads and happens-before ordering, NOT atomicity of compound ops like x++',
        'Mutual exclusion on x++',
        'Persistence to disk',
        'Deadlock prevention',
      ], correctIndex: 0, explanation: 'Use AtomicInteger or locks for compound updates.' },
      { prompt: 'Which CPU instruction underpins Java AtomicInteger.incrementAndGet()?', options: ['Compare-And-Swap (CAS)', 'BIOS interrupt', 'DNS query', 'Disk fsync'], correctIndex: 0, explanation: 'Optimistic hardware CAS retries on contention without OS locks.' },
      { prompt: 'Difference between concurrency and parallelism?', options: [
        'Concurrency is dealing with multiple tasks at once (interleaving); parallelism is executing multiple tasks simultaneously on multiple cores',
        'Identical',
        'Concurrency requires 8 GPUs',
        'Parallelism only works in JS',
      ], correctIndex: 0, explanation: 'Concurrency is structure; parallelism is simultaneous execution.' },
      { prompt: 'Why use bounded thread pools (`ThreadPoolExecutor`) instead of `new Thread()` per request?', options: [
        'Prevents unbounded memory/context-switch exhaustion under traffic spikes',
        'Threads cannot run without pools',
        'Pools disable GC',
        'Eliminates TCP',
      ], correctIndex: 0, explanation: 'Bounded pools + bounded queues apply backpressure cleanly.' },
      { prompt: 'What is the ABA problem in lock-free CAS?', options: [
        'Value changes A -> B -> A between read and CAS, fooling pointer-based CAS unless versioned',
        'Alphabetical sorting',
        'JSON error',
        'Thread starvation only',
      ], correctIndex: 0, explanation: 'Solved via AtomicStampedReference (value + stamp).' },
    ],
  },
  {
    id: 'CS07-5',
    title: 'Mutex and semaphore',
    prereq: 'CS07-4',
    summary: 'A **Mutex** enforces exclusive ownership: only the thread that locked it may unlock it (protecting critical sections). A **Semaphore** is a signaling/counting permit pool (`acquire()` / `release()`) that need not have single-thread ownership—ideal for bounding concurrent DB connections or rate slots.',
    codeLang: 'java',
    code: `Semaphore poolPermits = new Semaphore(10); // Max 10 concurrent downstream calls
poolPermits.acquire();
try { callDownstream(); } finally { poolPermits.release(); }`,
    tradeoff: 'Always release locks/permits inside `finally { ... }` so exceptions never permanently leak a lock.',
    pitfall: 'Releasing a Semaphore without `finally`, or forgetting that a binary semaphore lacks owner-checking compared to a mutex.',
    qa: ['Mutex vs Binary Semaphore?', 'A mutex has strict thread ownership (only the locker unlocks, and supports priority inheritance), whereas any thread can signal/release a semaphore.'],
    mcqs: [
      { prompt: 'Key difference between a Mutex and a Counting Semaphore?', options: [
        'Mutex enforces exclusive ownership by the locking thread; Semaphore tracks N permits and any thread can release',
        'Semaphore only works in browsers',
        'Mutex allows 10 threads inside at once',
        'No difference',
      ], correctIndex: 0, explanation: 'Ownership and counting semantics differ.' },
      { prompt: 'Where must lock.unlock() or semaphore.release() ALWAYS be placed?', options: ['In a finally block', 'Before try', 'Only on happy path', 'In a constructor'], correctIndex: 0, explanation: 'Guarantees release even when exceptions occur.' },
      { prompt: 'Which Java class allows multiple concurrent readers OR one exclusive writer?', options: ['ReadWriteLock / ReentrantReadWriteLock', 'HashSet', 'StringBuilder', 'Semaphore(1)'], correctIndex: 0, explanation: 'Read locks share safely when no writer holds the write lock.' },
      { prompt: 'When does a Condition Variable (`await()` / `signal()`) help?', options: [
        'Threads sleep efficiently until a predicate (like queue non-empty) becomes true instead of busy-waiting',
        'Sorting arrays',
        'Encrypting tokens',
        'DNS caching',
      ], correctIndex: 0, explanation: 'Always check condition inside a `while (!ready) cond.await()` loop to handle spurious wakeups.' },
      { prompt: 'Why use `while (!condition)` rather than `if (!condition)` around wait()/await()?', options: [
        'Guards against spurious wakeups and another thread consuming the condition first',
        'Faster loop',
        'Required by SQL',
        'Prevents null',
      ], correctIndex: 0, explanation: 'Re-checking the predicate after wakeup is mandatory.' },
    ],
  },
  {
    id: 'CS07-6',
    title: 'OS mock',
    prereq: 'CS07-5',
    summary: 'OS round synthesis: trace process creation (`fork`/`exec`), thread synchronization (`ReentrantLock` + `Condition`), virtual memory, and I/O blocking models.',
    codeLang: 'java',
    code: `// Bounded producer-consumer buffer skeleton using Lock + Condition
// Always guard await() with while (count == capacity) / while (count == 0)`,
    tradeoff: 'Choose non-blocking event loops or virtual threads for I/O-bound fan-out; choose bounded platform thread pools for CPU-bound work.',
    pitfall: 'Busy-spinning `while (!flag) {}` instead of blocking on a condition/semaphore, burning 100% CPU.',
    qa: ['How do you implement a thread-safe bounded blocking queue in an OS interview?', 'Use a fixed array/ring buffer + Mutex/ReentrantLock + two Condition variables (`notFull` and `notEmpty`) checked in `while` loops inside `try/finally`.'],
    mcqs: [
      { prompt: 'Why avoid busy-waiting (`while (!ready) {}`) on single- or few-core systems?', options: [
        'Burns 100% CPU and starves the thread trying to set `ready`',
        'Causes syntax error',
        'Clears heap',
        'Disables TCP',
      ], correctIndex: 0, explanation: 'Block on a condition variable or semaphore so the scheduler runs useful work.' },
      { prompt: 'How many Condition variables make a bounded blocking queue cleanest?', options: ['Two (notFull and notEmpty) sharing one lock', 'Zero', 'Ten', 'One per element'], correctIndex: 0, explanation: 'Separate wait queues avoid waking producers when you only needed a consumer.' },
      { prompt: 'What system call creates a child process in POSIX/Linux?', options: ['fork() / clone()', 'malloc()', 'printf()', 'chmod()'], correctIndex: 0, explanation: 'fork() clones process context using copy-on-write.' },
      { prompt: 'What is Copy-on-Write (CoW) during fork()?', options: [
        'Parent and child share read-only memory pages until one writes, copying only modified pages',
        'Copies all RAM eagerly',
        'Disables virtual memory',
        'Deletes files',
      ], correctIndex: 0, explanation: 'Makes fork()+exec() fast and memory-efficient.' },
      { prompt: 'What state is a thread in while waiting for disk or socket read?', options: ['Blocked / Waiting (not consuming CPU)', 'Running', 'Terminated', 'Zombie'], correctIndex: 0, explanation: 'The OS deschedules blocked threads until I/O completion interrupt arrives.' },
    ],
  },
];

export const CS_LESSONS_BATCH_1: LessonDocument[] = [
  ...BATCH_1_SEEDS.map(buildCsLesson),
  ...COMPACT_BATCH_1.map((c) =>
    buildCsLesson({
      id: c.id,
      title: c.title,
      prereqs: c.prereqs ?? (c.prereq ? [c.prereq] : ['Core CS fundamentals']),
      objectives: [`Master core mechanics and interview trade-offs of ${c.title}`],
      markdown: c.summary,
      codeTitle: `${c.title} — Reference Example`,
      language: c.codeLang,
      code: c.code,
      codeExplanation: `Concise practical illustration for ${c.title}.`,
      tradeoffs: c.tradeoff,
      mermaid: `flowchart LR
  C["${c.title}"] --> P["Core Mechanism"] --> T["Production Trade-off"]`,
      diagramDesc: `Conceptual flow for ${c.title} linking core mechanism to engineering trade-offs.`,
      pitfalls: [c.pitfall],
      qaQuestion: c.qa[0],
      qaAnswer: c.qa[1],
      mcqs: c.mcqs,
      exercise: `Write a 5-bullet summary and code trace explaining ${c.title} without notes.`,
    }),
  ),
];
