# AlgoViz

[![CI](https://github.com/0xSHSH/AlgoViz/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/0xSHSH/AlgoViz/actions/workflows/ci.yml)
![Node.js 24](https://img.shields.io/badge/Node.js-24-317548)
![Next.js 16](https://img.shields.io/badge/Next.js-16-171717)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

**Watch algorithms work on your own data.** Step backward through a swap, follow the search window as it shrinks, or see how a shortest path emerges one vertex at a time. Every visualizer works without an account.

[Quick start](#quick-start) · [Learning lab](#learning-lab) · [Architecture](#architecture) · [Testing](#testing) · [Documentation](#documentation)

![Bubble Sort and Merge Sort replaying the same 20 values with independent operation counts](docs/media/comparison.gif)

*Bubble Sort and Merge Sort share a step counter. When one finishes, its final state stays visible while the other continues. The animation samples 49 positions from a real run.*

> The [original hosted demo](https://algoviz-0xshsh.netlify.app/) runs the earlier sorting visualizer. Run this repository locally to try the full application.

## Quick start

Use Node.js 24 and npm. Guest mode needs no database or environment file.

```sh
git clone https://github.com/0xSHSH/AlgoViz.git
cd AlgoViz
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For a first experiment, open **Compare**, enter `8 3 5 1 9 2`, select **Use these values**, then press **Play**. Compare the number of swaps and writes. Repeat with the same numbers in ascending order.

For saved work, follow the [PostgreSQL setup](docs/DATABASE.md) and register at `/account`. You can save arrays and visualization settings, bookmark lessons, track completions and set playback preferences.

## Explore the visualizers

| Route | What to try |
| --- | --- |
| `/sort` | Choose Bubble, Selection, Insertion, Merge, Quick, Heap, Shell, Counting, Radix or Bucket Sort. Pause, step in either direction or scrub the timeline. |
| `/compare` | Compare two to four sorts on identical inputs. Read comparisons, swaps, writes, reads and steps for each run. |
| `/search` | Try Linear Search on arbitrary input or Binary Search on sorted input. Change the target and inspect each probe. |
| `/learn` | Edit a graph, operate on a data structure or fill a dynamic programming table. |
| `/algorithms` | Look up complexity, stability, pseudocode and input requirements before running a sort. |

Custom arrays accept 2–200 integers between −999 and 999. Individual algorithms may restrict the input further. Use the keyboard controls, switch themes or enable reduced motion in your operating system.

### Reading the measurements

Engine time includes generating and recording operations. Animation time depends on playback speed and rendering. Neither predicts asymptotic growth from one run. Compare operation counts across several input sizes and distributions alongside the complexity guide.

![Binary Search compares the midpoint value 8 with the target 16](docs/media/search.png)

## Learning lab

| Area | Lessons |
| --- | --- |
| Graphs | BFS, DFS, Dijkstra, A*, topological sort, Kruskal and Prim |
| Data structures | Arrays, linked lists, stacks, queues, binary search trees, min heaps and hash tables |
| Dynamic programming | Fibonacci, minimum coin change and longest common subsequence length |

[Open Dijkstra locally](http://localhost:3000/learn?lesson=dijkstra) and choose **Finish**. The shortest path from 0 to 4 costs 7. Change the weight of edge 2 → 1 from 2 to 8, apply the graph and see why the route changes.

![Dijkstra finds the path from 0 through 2, 1 and 3 to 4 with total cost 7](docs/media/dijkstra.png)

## Architecture

Next.js and React render the interface with Tailwind CSS. TypeScript engines run the lessons in the browser. Only account features require server storage.

```mermaid
flowchart TD
  UI[React interface] --> Input[Validated inputs]
  Input --> Engine[Sorting and search engines]
  Engine --> Replay[Reversible timelines]
  Input --> Lab[Graph traces, structure history and DP tables]
  Replay --> View[Visualizations and counters]
  Lab --> View
  UI -->|Optional account features| API[Next.js route handlers]
  API --> Auth[Better Auth sessions]
  API --> Services[User-scoped services]
  Auth --> Prisma[Prisma]
  Services --> Prisma
  Prisma --> DB[(PostgreSQL)]
```

Explore the [sorting engine](src/lib/engine), [search engine](src/lib/search), [learning models](src/lib/lab), [UI components](src/components), [server services](src/server) and [database migrations](prisma/migrations). The [original static project](legacy) remains in the repository.

## Testing

```sh
npm run check
npx playwright install --with-deps chromium firefox webkit
npm run test:e2e
```

`npm run check` runs ESLint, strict type checking, Vitest and a production build. Account tests require a disposable database and explicit opt-in. Follow the [testing guide](docs/TESTING.md) for the full suite.

The [modernization merge run](https://github.com/0xSHSH/AlgoViz/actions/runs/49265170752) passed 370 unit and component tests and 48 browser checks. Chromium covered desktop and mobile layouts. Firefox and WebKit ran the learning lab smoke test.

## Documentation

- [Architecture](docs/ARCHITECTURE.md) and [algorithm notes](docs/ALGORITHMS.md)
- [Database setup](docs/DATABASE.md), [API reference](docs/API.md) and [security review](docs/SECURITY.md)
- [Deployment guide](docs/DEPLOYMENT.md) and [implementation status](docs/IMPLEMENTATION_STATUS.md)

The full app requires a Next.js server. Bucket Sort groups values without animating the internal sort of each bucket. Some write-based sorts temporarily show duplicate values while moving elements.


---

If you found this repository useful, you can support [Shanmukh Sharma’s open-source work](https://buymeacoffee.com/shanmukhsharma).

[![Buy me a coffee](https://img.shields.io/badge/Buy_me_a_coffee-FFDD00?style=flat-square&logo=buymeacoffee&logoColor=000000)](https://buymeacoffee.com/shanmukhsharma)
