import { media, parse } from "./parser";
import { reactions } from "./reaction";

const stop = new Set(
  "は が を に の です ます する ある いる こと もの これ それ あれ この その あの 私 僕 俺 さん くん ちゃん ね よ 笑 て で と も から まで へ や た だ し な ん か ない い う けど じゃ ました まし って ので たい だっ なら だけ".split(
    " ",
  ),
);

export function report(input: string) {
  const { title, messages } = parse(input);
  const rows = messages
    .filter((m) => m.kind === "message")
    .sort((a, b) => a.datetime - b.datetime);
  if (!rows.length) return null;
  const segmenter = new Intl.Segmenter("ja", { granularity: "word" });
  const people = new Map<
    string,
    { name: string; count: number; chars: number; words: Map<string, number> }
  >();
  const heat = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  const types = new Map(media.map((m) => [m, 0]));
  const start = rows[0].date,
    end = rows[rows.length - 1].date;
  const days = new Map<string, number>();
  for (let t = Date.parse(start); t <= Date.parse(end); t += 86400000) {
    days.set(new Date(t).toISOString().slice(0, 10), 0);
  }
  for (const { sender, date, datetime, time, text, mediaType } of rows) {
    const p = people.get(sender) ?? {
      name: sender,
      count: 0,
      chars: 0,
      words: new Map<string, number>(),
    };
    people.set(sender, p);
    p.count++;
    p.chars += [...text].length;
    days.set(date, (days.get(date) ?? 0) + 1);
    heat[(new Date(datetime).getUTCDay() + 6) % 7][Number(time.slice(0, 2))]++;
    if (mediaType !== "text") {
      types.set(mediaType, types.get(mediaType)! + 1);
      continue;
    }
    const clean = text.replace(/(?:https?:\/\/|www\.)[^\s、。！？]+/gi, " ");
    for (const { segment, isWordLike } of segmenter.segment(clean)) {
      if (
        isWordLike &&
        !stop.has(segment) &&
        !/^\p{N}+(?:[.,．，]\p{N}+)*$/u.test(segment)
      )
        p.words.set(segment, (p.words.get(segment) ?? 0) + 1);
    }
  }
  const speakers = [...people.values()]
    .sort((a, b) => b.count - a.count)
    .map((p) => ({
      ...p,
      words: [...p.words].sort((a, b) => b[1] - a[1]).slice(0, 20),
    }));
  return {
    title,
    start,
    end,
    total: rows.length,
    speakers,
    heat,
    days: [...days],
    types: [...types],
    pairs: reactions(rows),
  };
}
