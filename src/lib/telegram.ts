const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const API_BASE = `https://api.telegram.org/bot${BOT_TOKEN}`;

// Telegram's legacy "Markdown" parse mode treats _, *, `, [ as formatting
// control characters. User-controlled text (subject names, room names, etc.)
// that contains one of these can produce unbalanced entities, which makes
// the Telegram API reject the whole message with a 400 — silently dropping
// the notification. Escape such text before interpolating it into a template.
export function escapeMarkdown(text: string): string {
  return text.replace(/([_*`\[])/g, "\\$1");
}

// useMarkdown defaults to true for every existing call site (all of which escape their
// own user-controlled interpolations with escapeMarkdown above). Pass false for free-form
// text whose *bold*/_italic_/`code` markers can't be told apart from literal user content
// (e.g. the chatbot webhook's reply, which is also rendered as-is in the web chat UI) —
// escaping the whole thing would mangle intentional formatting, but leaving Markdown mode on
// risks the Telegram API rejecting the message outright over unbalanced entities.
export async function sendTelegram(chatId: string, text: string, useMarkdown = true) {
  if (!BOT_TOKEN) {
    console.log("[Telegram] Bot token not configured, skipping:", text);
    return null;
  }

  const res = await fetch(`${API_BASE}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      ...(useMarkdown ? { parse_mode: "Markdown" } : {}),
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ description: "Telegram send failed" }));
    console.error("[Telegram] Send failed:", err);
    throw new Error(err.description || "Telegram send failed");
  }

  return res.json();
}

export function formatPreClassReminder(
  subjectName: string,
  startTime: string,
  room: string | null,
  currentPct: number,
  minPct: number
) {
  const roomStr = room ? ` in 📍 ${escapeMarkdown(room)}` : "";
  const pctStatus = currentPct < minPct
    ? `⚠️ Your attendance is *${currentPct}%* (below the ${minPct}% minimum!). You really need to attend this one. 🏃‍♂️💨`
    : `🟢 Attendance: *${currentPct}%* (You're in the safe zone 🛡️)`;

  return `📚 *AttendEase Class Reminder*\n\nYour class for *${escapeMarkdown(subjectName)}* starts at 🕒 ${startTime}${roomStr}.\n\n${pctStatus}\n\nHave a great class! ✨`;
}

export function formatDangerAlert(
  subjectName: string,
  currentPct: number,
  minPct: number,
  mustAttend: number
) {
  return `🚨 *Danger Alert — ${escapeMarkdown(subjectName)}* 🚨\n\nYour attendance has dropped to *${currentPct}%* (minimum required: ${minPct}%).\n\n💀 You must attend the next *${mustAttend} classes* to recover and stay safe.\n\nTime to lock in! 🔒📚`;
}

export function formatDailyBrief(
  classes: { name: string; time: string; room: string | null; pct: number }[],
  overallPct: number
) {
  if (classes.length === 0) {
    return `☕ *Good morning!*\n\n🏖️ No classes today. Enjoy your day off and relax!\n\n📈 Overall attendance: *${overallPct}%*`;
  }

  const classLines = classes.map((c, i) => {
    const roomStr = c.room ? ` (📍 ${escapeMarkdown(c.room)})` : "";
    return `   ${i + 1}. *${escapeMarkdown(c.name)}* — 🕒 ${c.time}${roomStr} [${c.pct}%]`;
  }).join("\n");

  return `☕ *Good morning! Here's your schedule for today:*\n\n${classLines}\n\n📈 Overall attendance: *${overallPct}%*\n\nHave a great day! 🔥`;
}

export function formatWeeklyReport(
  stats: { name: string; pct: number; attended: number; total: number }[],
  overallPct: number
) {
  const lines = stats.map((s) => {
    const emoji = s.pct >= 75 ? "🟢" : s.pct >= 65 ? "🟡" : "🔴";
    return `${emoji} *${escapeMarkdown(s.name)}*: ${s.pct}% (${s.attended}/${s.total})`;
  }).join("\n");

  return `📊 *Weekly Attendance Report*\n\n${lines}\n\n📈 *Overall: ${overallPct}%*\n\nKeep up the grind! 🚀`;
}

export function formatReminderTelegram(
  title: string,
  dueDate: string,
  dueTime?: string,
  subjectName?: string,
  description?: string
) {
  const subStr = subjectName ? `\n📚 Subject: ${escapeMarkdown(subjectName)}` : "";
  const timeStr = dueTime ? ` at 🕒 ${dueTime}` : "";
  const descStr = description ? `\n📝 ${escapeMarkdown(description)}` : "";
  return `🔔 *AttendEase Reminder Alert*\n\n📌 *${escapeMarkdown(title)}*${subStr}\n📅 Due Date: ${dueDate}${timeStr}${descStr}\n\nLet's get it done! 🎯`;
}
