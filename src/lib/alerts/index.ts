import { AlertPayload, UserAlertConfig } from './types'

export function formatTelegramMarkdown(alert: AlertPayload): string {
  const icon =
    alert.action === 'BUY' ? '🟢 🚀' : alert.action === 'SELL' ? '🔴 ⚠️' : '⚡ 🔔'

  return `
${icon} *StockLens AI & HiTrade Alert*
*Symbol:* \`${alert.symbol}\` (${alert.name})
*Signal:* *${alert.action}*
*Event:* ${alert.title}
*Current Price:* ₹${alert.price.toLocaleString('en-IN')}
${alert.level ? `*Trigger Level:* ₹${alert.level.toLocaleString('en-IN')}\n` : ''}
📝 *Analysis:*
${alert.message}

🕒 *Time:* ${new Date(alert.timestamp).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
🔗 [Open Stock Analysis](https://stocklens.ai/stock/${alert.symbol})
`.trim()
}

export async function sendTelegramAlert(
  config: UserAlertConfig,
  alert: AlertPayload
): Promise<{ success: boolean; error?: string }> {
  const botToken = config.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN
  const chatId = config.telegramChatId || process.env.TELEGRAM_CHAT_ID

  if (!botToken || !chatId) {
    return {
      success: false,
      error: 'Telegram Bot Token and Chat ID are required. Please configure them in Settings.',
    }
  }

  try {
    const text = formatTelegramMarkdown(alert)
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'Markdown',
        disable_web_page_preview: false,
      }),
    })

    const data = await res.json()
    if (!res.ok || !data.ok) {
      return {
        success: false,
        error: data.description || 'Telegram API returned an error',
      }
    }

    return { success: true }
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Network error connecting to Telegram Bot API',
    }
  }
}

export async function sendWebhookAlert(
  config: UserAlertConfig,
  alert: AlertPayload
): Promise<{ success: boolean; error?: string }> {
  const webhookUrl = config.webhookUrl || process.env.CUSTOM_WEBHOOK_URL

  if (!webhookUrl) {
    return { success: false, error: 'Webhook URL is not configured' }
  }

  try {
    // Discord, Slack, and generic webhook compatible payload
    const payload = {
      content: `🔔 **${alert.action} Alert:** ${alert.symbol} — ${alert.title} (₹${alert.price})`,
      username: 'StockLens AI Alert Bot',
      embeds: [
        {
          title: `${alert.symbol} — ${alert.title}`,
          description: alert.message,
          color: alert.action === 'BUY' ? 0x10b981 : alert.action === 'SELL' ? 0xef4444 : 0x3b82f6,
          fields: [
            { name: 'Price', value: `₹${alert.price}`, inline: true },
            { name: 'Action', value: alert.action, inline: true },
            { name: 'Timestamp', value: alert.timestamp, inline: true },
          ],
        },
      ],
      alert,
    }

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      return { success: false, error: `Webhook returned status ${res.status}` }
    }

    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message || 'Webhook dispatch failed' }
  }
}

export async function dispatchAlert(
  config: UserAlertConfig,
  alert: AlertPayload
): Promise<{ telegram?: { success: boolean; error?: string }; webhook?: { success: boolean; error?: string } }> {
  const results: any = {}

  const botToken = config.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN
  const chatId = config.telegramChatId || process.env.TELEGRAM_CHAT_ID

  if (config.telegramEnabled && botToken && chatId) {
    results.telegram = await sendTelegramAlert(config, alert)
  }

  const webhookUrl = config.webhookUrl || process.env.CUSTOM_WEBHOOK_URL
  if (config.webhookEnabled && webhookUrl) {
    results.webhook = await sendWebhookAlert(config, alert)
  }

  return results
}
