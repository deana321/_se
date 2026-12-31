import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";

export default function Login() {
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.login(username.trim(), password);
      nav("/desk");
    } catch (err) {
      setError(err instanceof Error ? err.message : "登入失敗");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-checker relative flex min-h-screen items-center justify-center p-4">
      <div className="pointer-events-none absolute inset-0 z-[1]" aria-hidden>
        <div className="absolute inset-0 bg-white/30 backdrop-blur-[2px]" />
        <div className="absolute -left-20 top-1/4 h-80 w-80 rounded-full bg-[#f9a8c9]/50 blur-[90px]" />
        <div className="absolute -right-20 top-1/2 h-80 w-80 rounded-full bg-[#c9b6e4]/50 blur-[90px]" />
      </div>
      <div className="pointer-events-none absolute inset-0 z-[5]" aria-hidden>
        {[
          { e: "🦋", l: "8%", t: "15%", s: 40, r: "-12deg" },
          { e: "🎀", l: "88%", t: "20%", s: 38, r: "10deg" },
          { e: "💿", l: "12%", t: "75%", s: 48, r: "0deg" },
          { e: "👼", l: "85%", t: "72%", s: 40, r: "-8deg" },
          { e: "🌷", l: "25%", t: "8%", s: 32, r: "0deg" },
          { e: "🩰", l: "70%", t: "88%", s: 34, r: "8deg" },
          { e: "🪽", l: "45%", t: "5%", s: 30, r: "-6deg" },
          { e: "💋", l: "60%", t: "90%", s: 28, r: "10deg" },
        ].map((x, i) => (
          <span key={i} className="floaty absolute hidden sm:inline" style={{ left: x.l, top: x.t, fontSize: x.s, ["--rot" as string]: x.r, animationDelay: `${i * 0.4}s`, filter: "saturate(0.8) brightness(1.06) blur(0.6px) drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff) drop-shadow(0 0 8px rgba(233,185,208,0.9))" }}>
            {x.e}
          </span>
        ))}
      </div>
      <form onSubmit={submit} className="win98 win-pop relative z-[6] w-full max-w-sm rounded-[3px] p-[3px]">
        <div className="titlebar98 flex items-center gap-1.5 px-1.5 py-1">
          <span className="font-pixel flex-1 text-[13px] font-bold">🔐 My Diary — 輸入密碼</span>
          <Link to="/" className="bevel-btn px-1.5 text-[11px] font-black text-[#a3123f]" title="回桌面">✕</Link>
        </div>
        <div className="space-y-2.5 p-4 text-[13px]">
          <p className="well font-pixel px-2 py-1 text-center text-[12px]">♡ 本機只有一位主人・不開放註冊 ♡</p>
          <label className="block font-bold">
            帳號
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username"
              className="well mt-1 w-full px-2 py-1.5 outline-none" placeholder="admin" />
          </label>
          <label className="block font-bold">
            密碼
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="current-password"
              className="well mt-1 w-full px-2 py-1.5 outline-none" placeholder="••••••••••" />
          </label>
          {error && <p className="well border-[#e75480] px-2 py-1 font-bold text-[#e75480]">⚠ {error}</p>}
          <button disabled={loading} className="bevel-btn font-pixel w-full rounded-[3px] py-1.5 text-[14px] font-bold text-[#e75480] disabled:opacity-60">
            {loading ? "驗證中…" : "確定 →"}
          </button>
          <Link to="/" className="font-pixel block text-center text-[11px] text-[#655b70] underline">← 回公開桌面</Link>
        </div>
        <div className="well mx-0 px-2 py-[1px] text-[11px] text-[#655b70]">狀態：等候輸入…<span className="blink">▌</span></div>
      </form>
    </div>
  );
}
