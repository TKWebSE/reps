// Supabase: sign-in and the events table. The key is the public (publishable) one; row level security limits each user to their own rows.
const SB_URL = "https://ssfshwbaorixrazrpzkw.supabase.co", SB_KEY = "sb_publishable_rYo9ROl19yqGVlBY9y4TCQ_eloIp87m";
export const sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, detectSessionInUrl: true, flowType: "implicit" } });

// The last 400 days of records, oldest first.
export async function loadRows() {
  const since = new Date(Date.now() - 400 * 864e5).toISOString(), r = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from("events").select("id, at, kind, value, unit, source, note").gte("at", since).order("at").range(from, from + 999);
    if (error) throw error; r.push(...data); if (data.length < 1000) break;
  }
  return r.map(x => ({ id: x.id, at: new Date(x.at), kind: x.kind, value: Number(x.value), note: x.note || "" }));
}
export async function insertEvent(kind, value, unit, note, at) {
  const { data, error } = await sb.from("events").insert({ at: new Date(at).toISOString(), kind, value: Number(value), unit, source: "アプリ", note: note || null }).select("id").single();
  if (error) throw error;
  return data.id;
}
export async function updateEvent(id, fields) {
  const f = { ...fields }; if (f.at) f.at = new Date(f.at).toISOString();
  const { error } = await sb.from("events").update(f).eq("id", Number(id));
  if (error) throw error;
}
export async function deleteEvent(id) {
  const { error } = await sb.from("events").delete().eq("id", Number(id));
  if (error) throw error;
}

// Supabase auth errors in plain Japanese.
export const jaErr = e => {
  const c = String(e?.code || ""), m = String(e?.message || e || "");
  if (/over_email_send_rate_limit|rate limit/i.test(c + m)) return /after \d+ seconds/.test(m) ? "続けて押したので少し待ってください(1分ほど)。メールは前に送ったものが届きます。" : "メールを送れる回数の上限です。1時間ほどあけてから試してください。";
  if (/invalid_credentials|Invalid login/i.test(c + m)) return "メールアドレスかパスワードが違います。";
  if (/weak_password|at least/i.test(c + m)) return "パスワードは8文字以上にしてください。";
  if (/signup_disabled|not allowed/i.test(c + m)) return "このアドレスは登録されていません。";
  return "うまくいきませんでした(" + m + ")";
};
