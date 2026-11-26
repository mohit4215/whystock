# HiTrade — AI Co-Pilot for Retail Traders

HiTrade is an algorithmic trading companion and risk management copilot for Indian retail traders (NSE / BSE).

---

## ⚡ Key Features

1. **Scientific Position Sizing**:
   - Calculates dynamic volatility using 14-period **ATR (Average True Range)**.
   - Computes Stop Loss at 2x ATR below entry price.
   - Strictly enforces the **2% Golden Rule** of capital preservation:
     $$\text{Safe Quantity} = \frac{\text{Capital} \times \text{Risk } \%}{\text{Entry} - \text{Stop Loss}}$$

2. **Trend & Momentum Scanning**:
   - 9 EMA & 21 EMA crossover detection.
   - Identifies high-momentum breakout opportunities across 2,000+ NSE equity symbols (`EQUITY_L.csv`).

3. **Trading Academy**:
   - Three modules: Beginner (Market Basics), Intermediate (Risk Logic & Position Sizing), and Advanced (9/21 EMA & Technical Indicator Synergy).

---

## 🚀 Running the Streamlit App

1. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

2. Run the application:
   ```bash
   streamlit run frountend.py
   ```

---

## 🌐 Next.js Full Fusion Integration

All core HiTrade features have also been natively integrated into the root **StockLens AI** Next.js application:
- **Interactive Risk & Position Sizer**: Available on every stock page (`/stock/[symbol]`).
- **HiTrade 9/21 EMA + ATR Scanner**: Available in the AI Scanners section (`/scanners`).
- **Interactive Academy**: Accessible at `/academy` with interactive mini-calculator and quizzes.
