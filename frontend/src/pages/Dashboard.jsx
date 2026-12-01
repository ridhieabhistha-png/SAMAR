
import React, { useState } from "react";

import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import SummaryCards from "../components/SummaryCards";
import KanbanBoard from "../components/KanbanBoard";
import Projects from "./Projects";
import Calendar from "./Calendar";
import CalendarSettings from "../components/CalendarSettings";
import Help from "./Help";
import Reports from "./Reports";
import Notes from "./Notes";
import FlashcardCentre from "./FlashcardCentre";

function Dashboard() {
  const [activePage, setActivePage] = useState("Dashboard");

  const renderPage = () => {
    switch (activePage) {
      case "Dashboard":
        return (
          <>
            <SummaryCards />
            <KanbanBoard />
          </>
        );

      case "Tasks":
        return <KanbanBoard />;

      case "Projects":
        return <Projects />;

      case "Calendar":
        return <Calendar />;

      case "Calendar Settings":
        return <CalendarSettings />;

      case "Reports":
        return <Reports />;

      case "Notes":
        return <Notes />;

      case "Flashcard Centre":
        return <FlashcardCentre />;

      case "Help & Guide":
        return <Help />;

      default:
        return (
          <div className="placeholder-page">
            <h2>{activePage}</h2>
            <p>This section is being built.</p>
          </div>
        );
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="main-content">
        <Topbar activePage={activePage} />

        <div className="dashboard-content">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
