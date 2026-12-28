export function normalizeTelegramToken(raw?: string): string {
  const trimmed = (raw ?? "").trim();
  return trimmed.replace(/^bot(?=\d+:)/i, "");
}

export function normalizeTelegramChatId(raw?: string): string {
  return (raw ?? "").trim();
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Telegram Bot API (HTML mode) підтримує лише обмежений набір тегів
 * (b, strong, i, em, u, ins, s, strike, del, code, pre, a, blockquote, tg-spoiler)
 * і НЕ підтримує <br>, <p>, <div>, <ul>, <li> тощо.
 */
export function normalizeTelegramMessageHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<p[^>]*>/gi, "");
}

export interface TelegramSendResult {
  sent: boolean;
  mode: "telegram" | "demo";
  error?: string;
}

export async function sendTelegramNotification(
  rawHtml: string,
): Promise<TelegramSendResult> {
  const botToken = normalizeTelegramToken(process.env.TELEGRAM_BOT_TOKEN);
  const chatId = normalizeTelegramChatId(process.env.TELEGRAM_CHAT_ID);

  if (!botToken || !chatId) {
    return { sent: false, mode: "demo" };
  }

  const normalizedMessage = normalizeTelegramMessageHtml(rawHtml);

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: normalizedMessage,
          parse_mode: "HTML",
          link_preview_options: {
            is_disabled: true,
          },
        }),
        signal: AbortSignal.timeout(8000),
      },
    );

    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      description?: string;
      error_code?: number;
    } | null;

    if (!response.ok || !payload?.ok) {
      const description =
        payload?.description?.trim() ||
        `Telegram API відповів зі статусом ${response.status}`;
      return {
        sent: false,
        mode: "telegram",
        error: description,
      };
    }

    return { sent: true, mode: "telegram" };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Мережева помилка при зверненні до Telegram Bot API";
    return {
      sent: false,
      mode: "telegram",
      error: message,
    };
  }
}
