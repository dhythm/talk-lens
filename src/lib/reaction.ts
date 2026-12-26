import type { Message } from "./parser";

export function reactions(messages: Message[]) {
  const pairs = new Map<
    string,
    { from: string; to: string; minutes: number[] }
  >();
  let pending: Message | undefined;
  let last = -Infinity;
  for (const m of messages) {
    if (m.kind === "system") continue;
    if (m.datetime - last >= 180 * 60000) pending = m;
    else if (pending && pending.sender !== m.sender) {
      const from = pending.sender,
        to = m.sender;
      const key = JSON.stringify([from, to]);
      const pair = pairs.get(key) ?? { from, to, minutes: [] as number[] };
      pair.minutes.push((m.datetime - pending.datetime) / 60000);
      pairs.set(key, pair);
      pending = undefined;
    }
    last = m.datetime;
  }
  return [...pairs.values()].map(({ from, to, minutes }) => {
    minutes.sort((a, b) => a - b);
    const count = minutes.length;
    const median =
      (minutes[Math.floor((count - 1) / 2)] + minutes[Math.floor(count / 2)]) /
      2;
    return {
      from,
      to,
      count,
      median,
      average: minutes.reduce((a, b) => a + b, 0) / count,
    };
  });
}
