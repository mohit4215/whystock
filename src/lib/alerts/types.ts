export type AlertTriggerType =
  | 'ema_bullish_cross'
  | 'ema_bearish_cross'
  | 'target_reached'
  | 'stop_loss_breached'
  | 'rsi_oversold'
  | 'rsi_overbought'
  | 'test'

export interface AlertPayload {
  id?: string
  symbol: string
  name: string
  triggerType: AlertTriggerType
  title: string
  message: string
  price: number
  level?: number
  action: 'BUY' | 'SELL' | 'ALERT'
  timestamp: string
}

export interface UserAlertConfig {
  telegramEnabled: boolean
  telegramBotToken?: string
  telegramChatId?: string
  webhookEnabled: boolean
  webhookUrl?: string
  notifyEmaCrossover: boolean
  notifyTargetHit: boolean
  notifyStopLoss: boolean
  notifyRsiExtreme: boolean
}

export const DEFAULT_ALERT_CONFIG: UserAlertConfig = {
  telegramEnabled: false,
  telegramBotToken: '',
  telegramChatId: '',
  webhookEnabled: false,
  webhookUrl: '',
  notifyEmaCrossover: true,
  notifyTargetHit: true,
  notifyStopLoss: true,
  notifyRsiExtreme: true,
}
