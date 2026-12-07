// Visual reference data copied from Frontend/app.js. API integration follows in Step 8.
export interface DemoNote { id: string; title: string; description: string; code: string; department: string; university: string; publisher: string; likes: number; detail?: string; resource?: { label: string; url: string } | null }
export const demoNotes: DemoNote[] = [
  {
    "title": "Trees, Graphs & Heaps",
    "description": "A quick route through the structures behind fast algorithms.",
    "code": "CS101",
    "department": "cs",
    "university": "mit",
    "id": "sample-01",
    "publisher": "Jordan Lee",
    "detail": "This guide moves from tree traversal to graph search and heap operations, using small examples to show when each structure helps.",
    "resource": {
      "label": "MIT OpenCourseWare · Algorithms",
      "url": "https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/"
    },
    "likes": 18
  },
  {
    "title": "Linear Algebra, Visually",
    "description": "See what matrices do before memorising how they work.",
    "code": "MATH201",
    "department": "math",
    "university": "buet",
    "id": "sample-02",
    "publisher": "Farhan Islam",
    "detail": "The examples pair matrix calculations with geometric sketches so the meaning of each step stays visible.",
    "resource": {
      "label": "MIT OpenCourseWare · Linear Algebra",
      "url": "https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/"
    },
    "likes": 12
  },
  {
    "title": "Deadlocks, Explained",
    "description": "Locks, waits, and the small mistakes that freeze a system.",
    "code": "CS302",
    "department": "cs",
    "university": "du",
    "id": "sample-03",
    "publisher": "Samir Das",
    "detail": "A step-by-step look at the conditions behind deadlock, with a short checklist for recognizing unsafe lock order.",
    "resource": null,
    "likes": 9
  },
  {
    "title": "Neural Networks: First Pass",
    "description": "A compact introduction to layers and backpropagation.",
    "code": "CS601",
    "department": "cs",
    "university": "stanford",
    "id": "sample-04",
    "publisher": "Maya Chen",
    "detail": "Start with a single neuron, then follow how layers and gradients produce a trainable network.",
    "resource": null,
    "likes": 14
  },
  {
    "title": "Proofs That Actually Click",
    "description": "Clear steps for vectors, spans, and linear independence.",
    "code": "MATH201",
    "department": "math",
    "university": "harvard",
    "id": "sample-05",
    "publisher": "Noah Brooks",
    "detail": "",
    "resource": null,
    "likes": 7
  },
  {
    "title": "Sorting Without Guessing",
    "description": "Compare the common algorithms through simple examples.",
    "code": "CS101",
    "department": "cs",
    "university": "buet",
    "id": "sample-06",
    "publisher": "Nadia Rahman",
    "detail": "",
    "resource": null,
    "likes": 6
  },
  {
    "title": "Memory & Processes",
    "description": "The essentials of scheduling and virtual memory.",
    "code": "CS302",
    "department": "cs",
    "university": "berkeley",
    "id": "sample-07",
    "publisher": "Priya Shah",
    "detail": "",
    "resource": null,
    "likes": 11
  },
  {
    "title": "Gradient Descent by Hand",
    "description": "Follow each update to understand how a model learns.",
    "code": "CS601",
    "department": "cs",
    "university": "mit",
    "id": "sample-08",
    "publisher": "Jordan Lee",
    "detail": "A worked gradient update shows what the learning rate changes and why the direction of the step matters.",
    "resource": null,
    "likes": 16
  },
  {
    "title": "Matrices in Motion",
    "description": "Transformations, eigenvectors, and a few useful sketches.",
    "code": "MATH201",
    "department": "math",
    "university": "du",
    "id": "sample-09",
    "publisher": "Aisha Khan",
    "detail": "",
    "resource": null,
    "likes": 8
  },
  {
    "title": "Graph Traversal Patterns",
    "description": "When to use BFS, DFS, and a careful visited set.",
    "code": "CS101",
    "department": "cs",
    "university": "harvard",
    "id": "sample-10",
    "publisher": "Sara Patel",
    "detail": "",
    "resource": null,
    "likes": 10
  },
  {
    "title": "Concurrency Cheat Sheet",
    "description": "Threads, semaphores, and safe shared state at a glance.",
    "code": "CS302",
    "department": "cs",
    "university": "stanford",
    "id": "sample-11",
    "publisher": "Maya Chen",
    "detail": "",
    "resource": null,
    "likes": 5
  },
  {
    "title": "Eigenvectors in Context",
    "description": "Connect the equations to geometry and real examples.",
    "code": "MATH201",
    "department": "math",
    "university": "berkeley",
    "id": "sample-12",
    "publisher": "Daniel Kim",
    "detail": "",
    "resource": null,
    "likes": 8
  },
  {
    "title": "Binary Search Trees",
    "description": "Insertion, deletion, and why balance changes the cost.",
    "code": "CS101",
    "department": "cs",
    "university": "buet",
    "id": "sample-13",
    "publisher": "Nadia Rahman",
    "detail": "Insertion and deletion are traced on a small tree before comparing balanced and unbalanced cases.",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Scheduling Made Concrete",
    "description": "Compare policies with a small timeline of processes.",
    "code": "CS302",
    "department": "cs",
    "university": "du",
    "id": "sample-14",
    "publisher": "Samir Das",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Backpropagation Worked Out",
    "description": "Follow gradients through a tiny network by hand.",
    "code": "CS601",
    "department": "cs",
    "university": "mit",
    "id": "sample-15",
    "publisher": "Jordan Lee",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Determinants as Area",
    "description": "Connect the formula to scaling and orientation.",
    "code": "MATH201",
    "department": "math",
    "university": "stanford",
    "id": "sample-16",
    "publisher": "Liam Carter",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Hash Tables from Scratch",
    "description": "Buckets, collisions, and the tradeoffs behind fast lookup.",
    "code": "CS101",
    "department": "cs",
    "university": "harvard",
    "id": "sample-17",
    "publisher": "Sara Patel",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Virtual Memory Map",
    "description": "Pages, frames, and the illusion of a large address space.",
    "code": "CS302",
    "department": "cs",
    "university": "berkeley",
    "id": "sample-18",
    "publisher": "Priya Shah",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Choosing an Activation",
    "description": "A practical comparison of common nonlinearities.",
    "code": "CS601",
    "department": "cs",
    "university": "buet",
    "id": "sample-19",
    "publisher": "Nadia Rahman",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "The Rank of a Matrix",
    "description": "Read independence from rows, columns, and pivots.",
    "code": "MATH201",
    "department": "math",
    "university": "du",
    "id": "sample-20",
    "publisher": "Aisha Khan",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Stacks, Queues & Uses",
    "description": "Small structures that solve surprisingly big problems.",
    "code": "CS101",
    "department": "cs",
    "university": "mit",
    "id": "sample-21",
    "publisher": "Jordan Lee",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Race Conditions Lab",
    "description": "Spot shared-state bugs before they reach production.",
    "code": "CS302",
    "department": "cs",
    "university": "stanford",
    "id": "sample-22",
    "publisher": "Maya Chen",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Overfitting and Regularization",
    "description": "Find the gap between memorising and learning.",
    "code": "CS601",
    "department": "cs",
    "university": "harvard",
    "id": "sample-23",
    "publisher": "Sara Patel",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Orthogonality Toolkit",
    "description": "Dot products, normal vectors, and useful identities.",
    "code": "MATH201",
    "department": "math",
    "university": "berkeley",
    "id": "sample-24",
    "publisher": "Daniel Kim",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Big O in Plain English",
    "description": "Estimate growth without getting lost in notation.",
    "code": "CS101",
    "department": "cs",
    "university": "buet",
    "id": "sample-25",
    "publisher": "Nadia Rahman",
    "detail": "The note follows gradients backward through a compact network and keeps the chain rule visible at every step.",
    "resource": null,
    "likes": 13
  },
  {
    "title": "Semaphores vs Mutexes",
    "description": "Know which synchronization tool fits the problem.",
    "code": "CS302",
    "department": "cs",
    "university": "du",
    "id": "sample-26",
    "publisher": "Samir Das",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "CNNs without the Mystery",
    "description": "Filters, pooling, and feature maps in one sketch.",
    "code": "CS601",
    "department": "cs",
    "university": "mit",
    "id": "sample-27",
    "publisher": "Jordan Lee",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Change of Basis",
    "description": "Describe the same vector in a new coordinate system.",
    "code": "MATH201",
    "department": "math",
    "university": "stanford",
    "id": "sample-28",
    "publisher": "Liam Carter",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Recursive Thinking",
    "description": "Base cases, call stacks, and a reliable way to reason.",
    "code": "CS101",
    "department": "cs",
    "university": "harvard",
    "id": "sample-29",
    "publisher": "Sara Patel",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "File Systems, Unpacked",
    "description": "Follow a file from directory entry to disk block.",
    "code": "CS302",
    "department": "cs",
    "university": "berkeley",
    "id": "sample-30",
    "publisher": "Priya Shah",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Attention: The Core Idea",
    "description": "Understand queries, keys, and values intuitively.",
    "code": "CS601",
    "department": "cs",
    "university": "buet",
    "id": "sample-31",
    "publisher": "Nadia Rahman",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Least Squares by Hand",
    "description": "Fit an imperfect system with a projection.",
    "code": "MATH201",
    "department": "math",
    "university": "du",
    "id": "sample-32",
    "publisher": "Aisha Khan",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Dijkstra Step by Step",
    "description": "Trace shortest paths through a weighted graph.",
    "code": "CS101",
    "department": "cs",
    "university": "mit",
    "id": "sample-33",
    "publisher": "Jordan Lee",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "How Paging Works",
    "description": "A visual guide to translation and page faults.",
    "code": "CS302",
    "department": "cs",
    "university": "stanford",
    "id": "sample-34",
    "publisher": "Maya Chen",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Reading a Confusion Matrix",
    "description": "Turn classification counts into useful decisions.",
    "code": "CS601",
    "department": "cs",
    "university": "harvard",
    "id": "sample-35",
    "publisher": "Sara Patel",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "SVD: A Visual Map",
    "description": "Rotate, stretch, and rotate again to see the idea.",
    "code": "MATH201",
    "department": "math",
    "university": "berkeley",
    "id": "sample-36",
    "publisher": "Daniel Kim",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Union-Find Patterns",
    "description": "Track connected components with path compression.",
    "code": "CS101",
    "department": "cs",
    "university": "buet",
    "id": "sample-37",
    "publisher": "Nadia Rahman",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Producer–Consumer Walkthrough",
    "description": "Build a bounded buffer without missed wakeups.",
    "code": "CS302",
    "department": "cs",
    "university": "du",
    "id": "sample-38",
    "publisher": "Samir Das",
    "detail": "",
    "resource": null,
    "likes": 7
  },
  {
    "title": "A Better Training Loop",
    "description": "Batching, validation, and checkpoints that help.",
    "code": "CS601",
    "department": "cs",
    "university": "mit",
    "id": "sample-39",
    "publisher": "Jordan Lee",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Projection and Distance",
    "description": "Find the nearest point in a subspace.",
    "code": "MATH201",
    "department": "math",
    "university": "stanford",
    "id": "sample-40",
    "publisher": "Liam Carter",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Dynamic Programming Primer",
    "description": "Turn repeated work into a reusable table.",
    "code": "CS101",
    "department": "cs",
    "university": "harvard",
    "id": "sample-41",
    "publisher": "Sara Patel",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Thread Pools in Practice",
    "description": "Control concurrency without spawning endlessly.",
    "code": "CS302",
    "department": "cs",
    "university": "berkeley",
    "id": "sample-42",
    "publisher": "Priya Shah",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Embeddings in Practice",
    "description": "How vectors encode similarity in learned spaces.",
    "code": "CS601",
    "department": "cs",
    "university": "buet",
    "id": "sample-43",
    "publisher": "Nadia Rahman",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Diagonalization Checklist",
    "description": "Know when it works and what the pieces mean.",
    "code": "MATH201",
    "department": "math",
    "university": "du",
    "id": "sample-44",
    "publisher": "Aisha Khan",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Heap Operations",
    "description": "Build, insert, and remove with visual examples.",
    "code": "CS101",
    "department": "cs",
    "university": "mit",
    "id": "sample-45",
    "publisher": "Jordan Lee",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "System Calls at a Glance",
    "description": "See what changes when code crosses into the kernel.",
    "code": "CS302",
    "department": "cs",
    "university": "stanford",
    "id": "sample-46",
    "publisher": "Maya Chen",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Bias and Variance",
    "description": "Diagnose when a model is too simple or too fragile.",
    "code": "CS601",
    "department": "cs",
    "university": "harvard",
    "id": "sample-47",
    "publisher": "Sara Patel",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Tries and Prefix Search",
    "description": "Store words for fast autocomplete and matching.",
    "code": "CS101",
    "department": "cs",
    "university": "berkeley",
    "id": "sample-48",
    "publisher": "Priya Shah",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Cache Coherence Basics",
    "description": "Why shared memory can still surprise fast code.",
    "code": "CS302",
    "department": "cs",
    "university": "buet",
    "id": "sample-49",
    "publisher": "Nadia Rahman",
    "detail": "",
    "resource": null,
    "likes": 0
  },
  {
    "title": "Clustering Notes",
    "description": "Compare k-means with density-based grouping.",
    "code": "CS601",
    "department": "cs",
    "university": "du",
    "id": "sample-50",
    "publisher": "Samir Das",
    "detail": "",
    "resource": null,
    "likes": 0
  }
];
export const sampleDiscussions: Record<number, { name: string; time: string; text: string }[]> = {
  "0": [
    {
      "name": "Maya Chen",
      "time": "2 days ago",
      "text": "The side-by-side heap and graph examples made the trade-offs much easier to follow. Is there a practice problem for the final section?"
    },
    {
      "name": "Rafi Ahmed",
      "time": "Yesterday",
      "text": "I drew the heap after each insert on page 3. That helped me catch where the parent-child swap happens."
    }
  ],
  "2": [
    {
      "name": "Nadia Rahman",
      "time": "3 days ago",
      "text": "The four conditions checklist is useful. I would add a small example showing how lock order can prevent a circular wait."
    }
  ],
  "7": [
    {
      "name": "Samir Das",
      "time": "5 hours ago",
      "text": "The worked update clarified the sign of the gradient for me. The diagram on page 2 is the key part."
    }
  ],
  "24": [
    {
      "name": "Emily Zhang",
      "time": "4 days ago",
      "text": "I kept losing track of the chain rule. Writing the local derivative beside each arrow made the example click."
    },
    {
      "name": "Priya Shah",
      "time": "2 days ago",
      "text": "A one-layer example before the full network would make this even easier to revise."
    }
  ]
};
