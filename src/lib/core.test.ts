import { report } from "./report";
import { expect, test } from "vitest";
import { parse, media } from "./parser";
import { reactions } from "./reaction";

const read = (s: string) => parse("2026/12/20（日）\n" + s).messages;
test("タイトル・日付切替・複数行", () => {
  const data = parse(
    "[LINE] みくとのトーク履歴\r\n2026/12/20（日）\n09:00\tA\t朝\n続き\n2026/12/21(月)\n10:00\tB\t昼",
  );
  expect(data.title).toBe("みく");
  expect(data.messages.map((m) => [m.date, m.text])).toEqual([
    ["2026-12-20", "朝\n続き"],
    ["2026-12-21", "昼"],
  ]);
  expect(parse("").title).toBeNull();
});
test.each(media)("%s", (m) =>
  expect(read("10:00\tA\t[" + m + "]追加")[0].mediaType).toBe(m),
);
test("システム通知", () =>
  expect(
    read("09:00\tA\ta\nBがグループに参加しました\n10:00\t通知").map(
      (m) => m.kind,
    ),
  ).toEqual(["message", "system", "system"]));
const run = (s: string) =>
  reactions(
    read(
      s
        .split(" ")
        .map((x) => x.slice(0, 5) + "\t" + x[5] + "\tx")
        .join("\n"),
    ),
  );
test("連続送信と179分後のラリー", () =>
  expect(run("08:00A 08:10A 08:15B 11:14C 11:15A")).toEqual([
    { from: "A", to: "B", count: 1, average: 15, median: 15 },
  ]));
test("180分境界・平均・中央値・未返信", () =>
  expect(run("00:00A 00:10B 03:10A 04:10B 08:00A 08:20B 15:00C")).toEqual([
    { from: "A", to: "B", count: 3, average: 30, median: 20 },
  ]));
test("グループと未返信", () => {
  expect(run("01:00A 04:00B 04:01C 04:02A 09:00B 09:04C")).toEqual([
    { from: "B", to: "C", count: 2, average: 2.5, median: 2.5 },
  ]);
  expect(run("00:00A")).toEqual([]);
});

test("日別の空白日・曜日・話者別単語と除外条件", () => {
  const d = report(
    "2026/12/20(日)\n23:00\tA\t猫 猫 は １２３ https://example.org\n23:01\tB\t犬\n2026/12/22（火）\n00:03\tA\t[写真]",
  )!;
  expect(d.days.map((x) => x[1])).toEqual([2, 0, 1]);
  expect(d.heat[6][23]).toBe(2);
  expect(d.heat[1][0]).toBe(1);
  expect(d.speakers.map((p) => p.words)).toEqual([[["猫", 2]], [["犬", 1]]]);
  expect(new Map(d.types).get("写真")).toBe(1);
});
