class QueueNode<T> {
  next: QueueNode<T> | null = null;

  constructor(public value: T) {}
}

export class Queue<T> {
  private head: QueueNode<T> | null = null;
  private tail: QueueNode<T> | null = null;
  private count = 0;

  enqueue(value: T): void {
    const node = new QueueNode(value);
    if (this.tail) this.tail.next = node;
    else this.head = node;
    this.tail = node;
    this.count += 1;
  }

  dequeue(): T | undefined {
    if (!this.head) return undefined;
    const node = this.head;
    this.head = node.next;
    if (!this.head) this.tail = null;
    this.count -= 1;
    return node.value;
  }

  peek(): T | undefined {
    return this.head?.value;
  }

  peek_last(): T | undefined {
    return this.tail?.value;
  }

  size(): number {
    return this.count;
  }

  is_empty(): boolean {
    return this.count === 0;
  }

  index_of(matches: (value: T) => boolean): number {
    let index = 0;
    for (let node = this.head; node; node = node.next) {
      if (matches(node.value)) return index;
      index += 1;
    }
    return -1;
  }

  remove(matches: (value: T) => boolean): T | undefined {
    let previous: QueueNode<T> | null = null;
    for (let node = this.head; node; node = node.next) {
      if (matches(node.value)) {
        if (previous) previous.next = node.next;
        else this.head = node.next;
        if (node === this.tail) this.tail = previous;
        this.count -= 1;
        return node.value;
      }
      previous = node;
    }
    return undefined;
  }

  to_array(): T[] {
    const items: T[] = [];
    for (let node = this.head; node; node = node.next) items.push(node.value);
    return items;
  }

  clear(): void {
    this.head = null;
    this.tail = null;
    this.count = 0;
  }
}
