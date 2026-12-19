// Tính toán của danh sách kéo thả. Các hàm có 'worklet' để chạy trên luồng giao diện lúc đang kéo.

// Vị trí thả của hàng `from` khi đã kéo đi dy: tâm hàng kéo vượt tâm hàng nào thì chiếm chỗ hàng đó.
export function dropIndex(heights: number[], from: number, dy: number): number {
  'worklet';
  let top = 0;
  for (let i = 0; i < from; i++) top += heights[i];
  const center = top + heights[from] / 2 + dy;
  let to = from;
  let y = 0;
  for (let i = 0; i < heights.length; i++) {
    const mid = y + heights[i] / 2;
    if (i < from && center < mid && to === from) to = i;
    if (i > from && center > mid) to = i;
    y += heights[i];
  }
  return to;
}

// Hàng i dịch bao nhiêu để chừa chỗ khi hàng from đang ở vị trí to.
export function shiftFor(i: number, from: number, to: number, fromHeight: number): number {
  'worklet';
  if (from < to && i > from && i <= to) return -fromHeight;
  if (to < from && i >= to && i < from) return fromHeight;
  return 0;
}

// Khoảng hàng kéo phải dịch để nằm đúng chỗ thả.
export function dropOffset(heights: number[], from: number, to: number): number {
  'worklet';
  let d = 0;
  for (let i = Math.min(from, to); i <= Math.max(from, to); i++) if (i !== from) d += heights[i];
  return to < from ? -d : d;
}

export function moved<T>(list: T[], from: number, to: number): T[] {
  'worklet';
  const out = list.slice();
  const [x] = out.splice(from, 1);
  out.splice(to, 0, x);
  return out;
}
