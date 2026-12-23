// Shows a server-calculated Quote as a list of lines with totals.

import type { Quote, QuoteLine } from "../../types/booking";
import { formatMoney, plural } from "../../utils/format";
import "./PriceBreakdown.css";

function lineDetail(line: QuoteLine, currency: string): string {
  const qty = line.quantity > 1 ? `${line.quantity} × ` : "";
  const per = line.days ? ` × ${plural(line.days, "day")}` : "";
  return `${qty}${formatMoney(line.unit_price, currency)}${per}`;
}

interface PriceBreakdownProps {
  quote: Quote;
  showPayment?: boolean; // deposit now / balance at pickup
  depositLabel?: string;
}

export function PriceBreakdown({ quote, showPayment = true, depositLabel = "Pay now (deposit)" }: PriceBreakdownProps) {
  const lines = [quote.car_line, ...quote.extra_lines];
  const c = quote.currency;

  return (
    <div className="price">
      <ul className="price-lines">
        {lines.map((line) => (
          <li key={line.code}>
            <div>
              <span className="price-label">{line.label}</span>
              <span className="price-detail">{lineDetail(line, c)}</span>
            </div>
            <span className="price-amount">{formatMoney(line.amount, c)}</span>
          </li>
        ))}
      </ul>

      <div className="price-total">
        <span>Total ({plural(quote.rental_days, "day")})</span>
        <strong>{formatMoney(quote.total, c)}</strong>
      </div>

      {showPayment && (
        <div className="price-payment">
          <div>
            <span>{depositLabel}</span>
            <strong>{formatMoney(quote.deposit, c)}</strong>
          </div>
          <div>
            <span>Pay at pickup</span>
            <span>{formatMoney(quote.balance_due, c)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
