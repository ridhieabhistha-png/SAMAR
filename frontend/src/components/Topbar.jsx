
import React from "react";

function Topbar({ activePage }) {
  return (
    <header className="topbar">
      <div className="topbar-heading">
        <p className="topbar-greeting">YOUR COMMAND CENTRE</p>
        <h2>{activePage}</h2>
      </div>

      <div className="topbar-actions">
        <div className="search-box">
          <span>⌕</span>
          <input
            type="text"
            placeholder="Search SAMAR..."
            aria-label="Search SAMAR"
          />
          <span className="search-shortcut">Ctrl K</span>
        </div>

        <button className="notification-button" aria-label="Notifications">
          ♧
          <span className="notification-dot"></span>
        </button>

        <button className="profile-button" aria-label="Profile">
          A
        </button>
      </div>
    </header>
  );
}

export default Topbar;

