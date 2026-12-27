import { IconArrowRight, IconCheck } from "./Icons";
import { money, shortMoney } from "../lib/format";

export default function PlanCard({ plan, index = 0, onOpen }) {
  const perDay = Math.round((plan.amount * plan.dailyPercent) / 100);
  const total = Math.round((plan.amount * plan.dailyPercent * plan.days) / 100);
  const media = plan.image || `/generated/plan-${plan.id}.jpg`;

  return (
    <article className={`plan-card${plan.highlight ? " is-featured" : ""}`}>
      <div className="plan-media">
        <img src={media} alt={plan.name} loading="lazy" width="800" height="350" />
        <span className="plan-media-shade" aria-hidden="true" />
        <div className="plan-top">
          <span className="plan-tier">{String(index + 1).padStart(2, "0")} / 05</span>
          {plan.tag && <span className={`tag ${plan.highlight ? "tag-gold" : "tag-mint"}`}>{plan.tag}</span>}
        </div>
      </div>

      <div className="plan-body">
        <h3 className="plan-name">{plan.name}</h3>
        <p className="plan-desc">{plan.summary}</p>

        <div className="plan-amount">
          <span>Vốn đầu tư</span>
          <div className="plan-amount-value">
            <i>₫</i>
            {shortMoney(plan.amount)}
          </div>
        </div>

        <div className="plan-metrics">
          <div>
            <b>{String(plan.dailyPercent).replace(".", ",")}%</b>
            <span>mỗi ngày</span>
          </div>
          <div>
            <b>{plan.days}</b>
            <span>ngày</span>
          </div>
          <div>
            <b>{shortMoney(perDay)}</b>
            <span>₫/ngày</span>
          </div>
        </div>

        <div className="plan-total">
          Tổng lãi dự kiến <b>{money(total)}</b>
        </div>

        <ul className="plan-features">
          {plan.features.map((feature) => (
            <li key={feature}>
              <IconCheck size={14} />
              {feature}
            </li>
          ))}
        </ul>

        <button type="button" className={`btn ${plan.highlight ? "btn-primary" : "btn-ghost"} btn-block`} onClick={onOpen}>
          Mở gói
          <IconArrowRight size={16} />
        </button>
      </div>
    </article>
  );
}
