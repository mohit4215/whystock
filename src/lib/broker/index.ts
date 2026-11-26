export interface OrderPayload {
  symbol: string
  exchange: 'NSE' | 'BSE'
  quantity: number
  price: number
  stopLoss: number
  target: number
  productType: 'CNC' | 'MIS'
  orderType: 'LIMIT' | 'MARKET'
}

export function generateZerodhaBasketUrl(order: OrderPayload): string {
  // Zerodha Kite Publisher Basket schema
  const basket = [
    {
      variety: 'regular',
      tradingsymbol: order.symbol,
      exchange: order.exchange,
      transaction_type: 'BUY',
      order_type: order.orderType,
      quantity: order.quantity,
      price: order.orderType === 'LIMIT' ? order.price : 0,
      product: order.productType,
      validity: 'DAY',
      readonly: false,
    },
  ]

  const jsonStr = encodeURIComponent(JSON.stringify(basket))
  return `https://kite.zerodha.com/connect/basket?data=${jsonStr}`
}

export function generateUpstoxOrderUrl(order: OrderPayload): string {
  return `https://service.upstox.com/order-placement?symbol=${order.symbol}&exchange=${order.exchange}&action=BUY&quantity=${order.quantity}&price=${order.price}&product=${order.productType}`
}

export function generateGrowwUrl(symbol: string): string {
  return `https://groww.in/stocks/${symbol.toLowerCase()}`
}

export function generateDhanUrl(symbol: string): string {
  return `https://web.dhan.co/charts/NSE:${symbol}-EQ`
}

export function formatGTTInstructions(order: OrderPayload): string {
  const riskPerShare = +(order.price - order.stopLoss).toFixed(2)
  const totalRisk = +(riskPerShare * order.quantity).toFixed(2)
  const totalCost = +(order.price * order.quantity).toFixed(2)

  return `══════════════════════════════════════════════
⚡ HITRADE 1-CLICK GTT ORDER SPECIFICATION
══════════════════════════════════════════════
Stock: ${order.symbol} (${order.exchange})
Action: BUY (${order.productType} — ${order.productType === 'CNC' ? 'Delivery/Swing' : 'Intraday'})
Order Type: ${order.orderType} @ ₹${order.price.toFixed(2)}
Safe Quantity: ${order.quantity} Shares
Total Capital Required: ₹${totalCost.toLocaleString('en-IN')}

🛡️ GTT OCO (ONE-CANCELS-OTHER) TRIGGERS:
• Stop-Loss Trigger: ₹${order.stopLoss.toFixed(2)} (-${(((order.price - order.stopLoss) / order.price) * 100).toFixed(1)}%)
• Target 1:2 Trigger: ₹${order.target.toFixed(2)} (+${(((order.target - order.price) / order.price) * 100).toFixed(1)}%)

📊 RISK PARAMETERS:
• Risk Per Share: ₹${riskPerShare}
• Capped Capital Risk: ₹${totalRisk.toLocaleString('en-IN')}
══════════════════════════════════════════════`
}
