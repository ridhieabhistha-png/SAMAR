
import React from "react";

function Sidebar({ activePage, setActivePage }) {
  const menuItems = [
    { name: "Dashboard", icon: "▦" },
    { name: "Tasks", icon: "☷" },
    { name: "Calendar", icon: "▣" },
    { name: "Calendar Settings", icon: "⚙" },
    { name: "Projects", icon: "◫" },
    { name: "Reports", icon: "▤" },
    { name: "Notes", icon: "✎" },
    { name: "Flashcard Centre", icon: "▤" },
    { name: "Help & Guide", icon: "?" }
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h1>SAMAR</h1>
        <p>Your personal workspace</p>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">WORKSPACE</p>

        <nav className="sidebar-navigation">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`sidebar-link ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="sidebar-icon">{item.icon}</span>
              <span>{item.name}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <p>Built for better days.</p>
        <span>SAMAR · 2026</span>
      </div>
    </aside>
  );
}

export default Sidebar;
