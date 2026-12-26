export const media = [
  "スタンプ",
  "写真",
  "動画",
  "ファイル",
  "ボイスメッセージ",
  "通話",
  "音声メッセージ",
  "GIF",
  "連絡先",
  "位置情報",
  "ノート",
  "アルバム",
] as const;
export type MediaType = (typeof media)[number];
export interface Message {
  date: string;
  time: string;
  datetime: number;
  sender: string;
  text: string;
  mediaType: MediaType | "text";
  kind: "message" | "system";
}

export function parse(input: string) {
  const messages: Message[] = [];
  let title: string | null = null;
  let date = "";
  let previous: Message | undefined;
  for (const line of input.replace(/^\uFEFF/, "").split(/\r\n?|\n/)) {
    if (!line.trim()) continue;
    const day = line.match(
      /^(\d{4}\/\d{2}\/\d{2})[（(][月火水木金土日][）)]\s*$/,
    );
    if (day) {
      date = day[1].replaceAll("/", "-");
      if (!Number.isFinite(Date.parse(date))) date = "";
      previous = undefined;
      continue;
    }
    if (!date) {
      title ??= line.match(/^\[LINE\] (.+)とのトーク履歴\s*$/)?.[1] ?? null;
      continue;
    }
    const clock = line.match(/^(?:[01]\d|2[0-3]):[0-5]\d/)?.[0];
    const event =
      /(?:参加しました|招待しました|退出しました|退会しました|送信を取り消しました|変更しました|追加しました)。?$/;
    if (
      !clock &&
      !line.startsWith("\t") &&
      previous?.kind === "message" &&
      !event.test(line)
    ) {
      previous.text += "\n" + line;
      continue;
    }
    const fields = clock ? line.match(/^.{5}\t([^\t]+)\t(.*)$/) : null;
    const sender = fields?.[1].trim() || "";
    const text = fields?.[2] ?? line;
    const time = clock ?? "00:00";
    previous = {
      date,
      time,
      datetime: Date.parse(date + "T" + time + "Z"),
      sender,
      text,
      mediaType: media.find((m) => text.startsWith("[" + m + "]")) ?? "text",
      kind: sender ? "message" : "system",
    };
    messages.push(previous);
  }
  return { title, messages };
}
