
import React from "react";

function SummaryCards() {
  const summaries = [
    {
      title: "Total Tasks",
      value: "12",
      detail: "Across all projects",
      icon: "▤",
    },
    {
      title: "In Progress",
      value: "05",
      detail: "Tasks you're working on",
      icon: "◷",
    },
    {
      title: "Completed",
      value: "07",
      detail: "Tasks finished so far",
      icon: "✓",
    },
    {
      title: "Current Streak",
      value: "04 days",
      detail: "Keep the momentum going",
      icon: "↗",
    },
  ];

  return (
    <section className="summary-grid">
      {summaries.map((item) => (
        <article className="summary-card" key={item.title}>
          <div className="summary-card-top">
            <span className="summary-icon">{item.icon}</span>
            <span className="summary-indicator">↗</span>
          </div>

          <p className="summary-title">{item.title}</p>
          <h3>{item.value}</h3>
          <p className="summary-detail">{item.detail}</p>
        </article>
      ))}
    </section>
  );
}

export default SummaryCards;
