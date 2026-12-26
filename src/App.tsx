import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { report } from "./lib/report";
import { sample } from "./sample";
import "./style.css";

function Illustration() {
  return (
    <svg width="228" height="130" viewBox="0 0 228 130" aria-hidden="true">
      <g transform="rotate(-10 75 60)">
        <path
          fill="#7663ee"
          d="M40 24h65q16 0 16 16v31q0 16-16 16H68L47 101V87h-7q-16 0-16-16V40q0-16 16-16"
        />
        {[49, 66, 83].map((x) => (
          <circle key={x} cx={x} cy="55" r="5" fill="white" />
        ))}
      </g>
      <path
        fill="#69dfbd"
        d="M138 15h49q14 0 14 14v24q0 13-14 13v12l-18-12h-31q-14 0-14-14V29q0-14 14-14"
      />
      <path
        d="M146 33h35m-35 12h24"
        stroke="white"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M145 92l29 26"
        stroke="#282648"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <circle
        cx="119"
        cy="71"
        r="38"
        fill="white"
        stroke="#282648"
        strokeWidth="7"
      />
      {[17, 34, 24, 42].map((h, i) => (
        <rect
          key={i}
          x={96 + i * 13}
          y={91 - h}
          width="8"
          rx="4"
          height={h}
          fill={i % 2 ? "#7361e9" : "#51cda9"}
        />
      ))}
      <path
        fill="#ffb638"
        d="M21 4q1 13 13 14-12 1-13 14Q20 19 8 18 20 17 21 4M202 81q1 16 16 17-15 1-16 17-1-16-16-17 15-1 16-17"
      />
    </svg>
  );
}

function App() {
  const file = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<ReturnType<typeof report>>(null);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [me, setMe] = useState("");
  function open(text: string) {
    const result = report(text);
    if (!result)
      return setError(
        "メッセージが見つかりません。LINEから書き出した履歴を選んでください。",
      );
    setError("");
    setMe(result.speakers[0].name);
    setData(result);
  }
  async function read(f?: File) {
    if (!f) return;
    if (!/\.txt$/i.test(f.name))
      return setError(".txt ファイルを選んでください。");
    try {
      open(await f.text());
    } catch {
      setError(
        "読み込めませんでした。ファイルとブラウザの対応状況をご確認ください。",
      );
    }
  }
  return (
    <>
      <header>
        <strong>
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
            <path
              fill="#6a54e8"
              d="M9 2h14q8 0 8 8v9q0 8-8 8h-9L5 32v-6q-4-2-4-7v-9q0-8 8-8"
            />
            <path
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              d="M10 13v5m6-10v10m6-7v7"
            />
          </svg>
          talk-lens
        </strong>
        {data && (
          <button onClick={() => file.current?.click()}>
            別のファイルを開く
          </button>
        )}
      </header>
      <aside>
        <svg
          width="18"
          height="20"
          viewBox="0 0 20 22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M10 2L2 5v6q0 5 8 9 8-4 8-9V5Z" />
          <path d="M6 10l3 3 5-6" />
        </svg>
        データはこのブラウザの中だけで処理され、外部に送信されることはありません
      </aside>
      <input
        hidden
        ref={file}
        type="file"
        accept=".txt"
        onChange={(e) => {
          read(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {error && <p role="alert">{error}</p>}
      {data ? (
        <Dashboard data={data} me={me} change={setMe} />
      ) : (
        <main className="home">
          <Illustration />
          <h1>
            LINEのトークを、<em>見える化。</em>
          </h1>
          <p>
            メッセージ数や返信の早さ、よく使う言葉から、会話の傾向を見つけよう。
          </p>
          <section>
            <div
              className={drag ? "drop active" : "drop"}
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                read(e.dataTransfer.files[0]);
              }}
            >
              <svg
                width="36"
                height="40"
                viewBox="0 0 36 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinejoin="round"
                strokeLinecap="round"
              >
                <path d="M21 3H7q-3 0-3 3v28q0 3 3 3h22q3 0 3-3V14L21 3v11h11M18 30V19m-5 5 5-5 5 5" />
              </svg>
              <h2>トーク履歴をドラッグ＆ドロップ</h2>
              <small>LINEの「トーク履歴を送信」で保存した .txt ファイル</small>
              <button className="primary" onClick={() => file.current?.click()}>
                ファイルを選択
              </button>
            </div>
            <div className="or">または</div>
            <button className="sample" onClick={() => open(sample)}>
              サンプルで試す　→
            </button>
          </section>
        </main>
      )}
    </>
  );
}

type Data = NonNullable<ReturnType<typeof report>>;
function Charts({ heat, days }: Data) {
  const max = Math.max(...heat.flat());
  const top = days.reduce((n, d) => Math.max(n, d[1]), 0);
  const width = Math.max(340, days.length * 48);
  const step = width / days.length;
  return (
    <>
      <section>
        <h2>曜日・時間帯別メッセージ数</h2>
        <div className="scroll">
          <table className="heat">
            <thead>
              <tr>
                <th />
                {heat[0].map((_, i) => (
                  <th key={i}>{i}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[..."月火水木金土日"].map((day, i) => (
                <tr key={day}>
                  <th>{day}</th>
                  {heat[i].map((n, h) => (
                    <td
                      key={h}
                      title={day + "曜 " + h + "時台 " + n + "件"}
                      style={{
                        background: n
                          ? "rgba(101,76,221," + (0.15 + (0.85 * n) / max) + ")"
                          : "#f0eff7",
                        color: n / max > 0.5 ? "white" : "inherit",
                      }}
                    >
                      {n || ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <small>
          横軸は時刻（0〜23時）。色が濃いほど件数が多く、最大は{max}件です。
        </small>
      </section>
      <section>
        <h2>日別メッセージ数</h2>
        <div className="scroll">
          <svg
            width="100%"
            style={{ minWidth: width }}
            height="188"
            role="img"
            aria-label="日別の件数"
          >
            {days.map(([date, n], i) => {
              const h = (n / top) * 130;
              return (
                <g key={date}>
                  <svg
                    x={((i + 0.5) * 100) / days.length + "%"}
                    overflow="visible"
                  >
                    <title>
                      {date}　{n}件
                    </title>
                    <rect
                      x={-Math.min(step * 0.3, 28)}
                      y={155 - h}
                      width={Math.min(step * 0.6, 56)}
                      height={h}
                      rx="5"
                      fill="#7963ed"
                    />
                    <text y={148 - h}>{n}</text>
                    <text y="178">{date.slice(5).replace("-", "/")}</text>
                  </svg>
                </g>
              );
            })}
          </svg>
        </div>
      </section>
    </>
  );
}
function duration(value: number) {
  const n = Math.round(value);
  return Math.floor(n / 60) + "時間" + (n % 60) + "分";
}
function Dashboard({
  data: d,
  me,
  change,
}: {
  data: Data;
  me: string;
  change: (s: string) => void;
}) {
  const name = (s: string) => (s === me ? <em>{s}（自分）</em> : s);
  return (
    <main>
      <div className="row">
        <h1>{d.title ?? "トーク履歴"}</h1>
        <label>
          自分　
          <select value={me} onChange={(e) => change(e.target.value)}>
            {d.speakers.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
        </label>
      </div>
      <section>
        <div className="row">
          <span>
            総メッセージ数　<b>{d.total.toLocaleString()}</b> 件
          </span>
          <small>
            対象期間　{d.start} 〜 {d.end}
          </small>
        </div>
        <table>
          <thead>
            <tr>
              <th>話者</th>
              <th>件数</th>
              <th>文字数</th>
              <th>シェア</th>
            </tr>
          </thead>
          <tbody>
            {d.speakers.map((p) => (
              <tr key={p.name}>
                <td>{name(p.name)}</td>
                <td>{p.count}</td>
                <td>{p.chars}</td>
                <td>{((100 * p.count) / d.total).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <Charts {...d} />
      <section>
        <h2>反応時間分析</h2>
        <div className="scroll">
          <table className="pairs">
            <thead>
              <tr>
                <th>投げかけた人 → 返した人</th>
                <th>件数</th>
                <th>平均</th>
                <th>中央値</th>
              </tr>
            </thead>
            <tbody>
              {d.pairs.map((p, i) => (
                <tr key={i}>
                  <td>
                    {name(p.from)} → {name(p.to)}
                  </td>
                  <td>{p.count}</td>
                  <td>{duration(p.average)}</td>
                  <td>{duration(p.median)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!d.pairs.length && <p>集計できる返信はありません。</p>}
        <p>
          「3時間以上やり取りが空いた後の最初のメッセージ」を新しい投げかけ（セッション開始）と定義する。
          <br />
          投げかけた人に対して、相手（別の話者）が最初に返すまでの時間が「反応時間」。投げかけた本人が続けて送ったメッセージは反応に数えない。ラリー中（3時間未満の間隔）の返信は数えない。
        </p>
        <small>
          履歴の先頭も投げかけに含め、返信のない投げかけは除外します。表示は分単位で四捨五入しています。
        </small>
      </section>
      <section>
        <h2>メディア種別</h2>
        <div className="grid">
          {d.types.map(([m, n]) => (
            <div className="row" key={m}>
              {m}
              <em>{n}件</em>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>よく使う単語 TOP 20</h2>
        <div className="grid">
          {d.speakers.map((p) => (
            <article key={p.name}>
              <h3>{name(p.name)}</h3>
              {!p.words.length && "該当なし"}
              {p.words.map(([word, n], i) => (
                <div className="row" key={word}>
                  <span>
                    <small>{i + 1}　</small>
                    {word}
                  </span>
                  <em>{n}回</em>
                </div>
              ))}
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
