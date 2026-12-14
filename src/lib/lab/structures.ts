export const structures = {
  Array:
    "Append at the end in amortized O(1). Remove the first matching value in O(n) by shifting the suffix.",
  "Linked list":
    "Prepend at the head in O(1). Follow next pointers and unlink the first match in O(n).",
  Stack: "Push and pop at the right end. Last in, first out. Amortized O(1).",
  Queue:
    "Enqueue at the right and dequeue from the left. This array implementation shifts in O(n) on removal. A linked queue can dequeue in O(1).",
  "Binary search tree":
    "Smaller keys go left, larger keys right. Delete a two-child node using its successor. O(height), up to O(n). Paths start at the root.",
  "Min heap":
    "Insert then sift up. Extract the minimum and sift the last key down. O(log n). Parent of index i is floor((i−1)/2).",
  "Hash table":
    "Separate chaining stores unique integer keys in five buckets by positive modulo 5. O(1 + n/5) expected with uniform keys, O(n) worst case.",
};
export type Structure = keyof typeof structures;
type Node = { key: number; left?: Node; right?: Node };
type Link = { key: number; next?: Link };
function edit(
  node: Node | undefined,
  x: number,
  remove: boolean,
): Node | undefined {
  if (!node) return remove ? undefined : { key: x };
  if (x < node.key) node.left = edit(node.left, x, remove);
  else if (x > node.key) node.right = edit(node.right, x, remove);
  else if (remove) {
    if (!node.left) return node.right;
    if (!node.right) return node.left;
    let next = node.right;
    while (next.left) next = next.left;
    node.key = next.key;
    node.right = edit(node.right, next.key, true);
  }
  return node;
}
function heap(a: number[], key: number, remove: boolean) {
  const swap = (i: number, j: number) => {
    [a[i], a[j]] = [a[j]!, a[i]!];
  };
  if (!remove) {
    let i = a.push(key) - 1;
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      if (a[p]! <= a[i]!) break;
      swap(i, p);
      i = p;
    }
  } else {
    const last = a.pop();
    if (!a.length) return;
    a[0] = last!;
    let i = 0;
    while (2 * i + 1 < a.length) {
      let j = 2 * i + 1;
      if (j + 1 < a.length && a[j + 1]! < a[j]!) j++;
      if (a[i]! <= a[j]!) break;
      swap(i, j);
      i = j;
    }
  }
}
export type Action = { key: number; remove: boolean };
export function model(kind: Structure, actions: Action[]) {
  if (actions.length > 40) throw Error("Reset after 40 operations.");
  const a: number[] = [],
    buckets = Array.from({ length: 5 }, () => [] as number[]);
  let root: Node | undefined, head: Link | undefined;
  for (const { key: x, remove } of actions) {
    if (!Number.isInteger(x) || Math.abs(x) > 999)
      throw Error("Use an integer from −999 to 999.");
    switch (kind) {
      case "Binary search tree":
        root = edit(root, x, remove);
        break;
      case "Min heap":
        heap(a, x, remove);
        break;
      case "Hash table": {
        const b = buckets[((x % 5) + 5) % 5]!;
        if (remove && b.includes(x)) b.splice(b.indexOf(x), 1);
        if (!remove && !b.includes(x)) b.push(x);
        break;
      }
      case "Linked list": {
        if (!remove) head = { key: x, next: head };
        else if (head?.key === x) head = head.next;
        else {
          let p: Link | undefined = head;
          while (p?.next && p.next.key !== x) p = p.next;
          if (p?.next) p.next = p.next.next;
        }
        break;
      }
      default:
        if (!remove) a.push(x);
        else if (kind === "Queue") a.shift();
        else if (kind === "Stack") a.pop();
        else if (a.includes(x)) a.splice(a.indexOf(x), 1);
    }
  }
  const rows: { label: string; values: number[] }[] = [];
  if (kind === "Hash table")
    buckets.forEach((values, i) => rows.push({ label: "Bucket " + i, values }));
  else if (kind === "Binary search tree") {
    function visit(t: Node | undefined, label: string) {
      if (t) {
        rows.push({ label, values: [t.key] });
        visit(t.left, label + " L");
        visit(t.right, label + " R");
      }
    }
    visit(root, "Root");
  } else if (kind === "Min heap") {
    for (let i = 0; i < a.length; i = i * 2 + 1)
      rows.push({
        label: "Level " + rows.length,
        values: a.slice(i, 2 * i + 1),
      });
  } else {
    if (kind === "Linked list") for (let p = head; p; p = p.next) a.push(p.key);
    rows.push({
      label:
        kind === "Linked list"
          ? "Head"
          : kind === "Queue"
            ? "Front"
            : kind === "Stack"
              ? "Bottom"
              : "Index 0",
      values: a,
    });
  }
  return rows;
}
