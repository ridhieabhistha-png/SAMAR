
import React, { useMemo, useState } from "react";

function Help() {
  const [search, setSearch] = useState("");
  const [openSection, setOpenSection] = useState("Getting Started");

  const guides = [
    {
      title: "Getting Started",
      description: "Learn the basics of navigating SAMAR.",
      articles: [
        {
          title: "Navigating SAMAR",
          steps: [
            "Use the sidebar on the left to switch between different sections.",
            "The Dashboard gives you an overview of your tasks and productivity.",
            "Use the search bar where available to find information.",
            "Your current data is stored in your browser."
          ]
        },
        {
          title: "Saving your information",
          steps: [
            "Most SAMAR sections save changes automatically.",
            "Refresh the page to check that your information persists.",
            "Currently, data is stored locally in your browser. It does not automatically sync across different devices or browsers.",
            "Clearing browser site data may erase locally stored information."
          ]
        }
      ]
    },
    {
      title: "Tasks",
      description: "Manage tasks, priorities and checklists.",
      articles: [
        {
          title: "Creating and managing tasks",
          steps: [
            "Open Tasks from the sidebar.",
            "Use the Add New Task form to create a task.",
            "Enter its title, category, priority and due date.",
            "Use the status controls to move tasks between Kanban columns.",
            "Use Edit to modify an existing task.",
            "Use Duplicate to create a copy.",
            "Archive tasks you no longer need in your active task list."
          ]
        },
        {
          title: "Using subtasks",
          steps: [
            "Open a task that supports checklists.",
            "Add individual checklist items.",
            "Select an item when it is completed.",
            "Remove checklist items that are no longer needed."
          ]
        },
        {
          title: "Finding tasks",
          steps: [
            "Use the search field to find tasks by their details.",
            "Use filters to narrow down the task list.",
            "Use sorting to organise tasks.",
            "Use the overdue filter to find tasks past their deadlines."
          ]
        }
      ]
    },
    {
      title: "Projects",
      description: "Organise larger goals into projects and tasks.",
      articles: [
        {
          title: "Creating a project",
          steps: [
            "Open Projects from the sidebar.",
            "Select the create project option.",
            "Enter the project name and description.",
            "Set the start date and deadline.",
            "Choose the project status and progress."
          ]
        },
        {
          title: "Managing project tasks",
          steps: [
            "Open a project to access its individual task tracker.",
            "Add tasks with descriptions, deadlines and priorities.",
            "Update task status as you make progress.",
            "Edit or delete individual project tasks when needed."
          ]
        },
        {
          title: "Tracking project progress",
          steps: [
            "Update project progress as work is completed.",
            "Use the project analytics to review overall progress.",
            "Use deadline indicators to identify overdue and upcoming projects."
          ]
        }
      ]
    },
    {
      title: "Calendar",
      description: "Schedule events, reminders and recurring activities.",
      articles: [
        {
          title: "Creating an event",
          steps: [
            "Open Calendar from the sidebar.",
            "Select Create Event.",
            "Enter the event title and date.",
            "Set the start time and end time, or select All Day.",
            "Add a category, colour, location or description if needed.",
            "Save the event."
          ]
        },
        {
          title: "Changing calendar views",
          steps: [
            "Use Month to see the entire month.",
            "Use Week to see the events scheduled across a week.",
            "Use Day to focus on one date.",
            "Use Agenda to review upcoming events."
          ]
        },
        {
          title: "Creating recurring events",
          steps: [
            "Open the event creation form.",
            "Choose a recurrence frequency: Daily, Weekly, Monthly or Yearly.",
            "Set the recurrence interval.",
            "Choose whether the series continues indefinitely, ends on a date or ends after a set number of occurrences.",
            "Save the event."
          ]
        },
        {
          title: "Editing recurring events",
          steps: [
            "Select Edit on a recurring event.",
            "Choose whether to edit only that occurrence or the entire series.",
            "Make your changes and save."
          ]
        },
        {
          title: "Setting event reminders",
          steps: [
            "Choose a reminder interval while creating or editing an event.",
            "Use the Enable Notifications option in Calendar.",
            "Allow notifications when your browser asks for permission.",
            "Keep SAMAR open in your browser for its reminder checker to run.",
            "Browser notifications may not appear if the browser or page is closed or suspended."
          ]
        },
        {
          title: "Adding event attachments",
          steps: [
            "Open the event creation or editing form.",
            "Use the attachment control to select files.",
            "Supported formats include PDF, DOC, DOCX, TXT, PNG, JPG, JPEG and WEBP.",
            "A maximum of five attachments is allowed per event.",
            "Each attachment can be up to 500 KB.",
            "Open or remove attachments from the event details."
          ]
        },
        {
          title: "Working hours and scheduling warnings",
          steps: [
            "Open Calendar Settings from the sidebar.",
            "Choose your working days.",
            "Set your usual working start and end times.",
            "Set your unavailable hours.",
            "Save your settings.",
            "SAMAR can warn you when an event falls outside working hours, during unavailable hours, or overlaps another event.",
            "These warnings do not prevent you from saving the event."
          ]
        },
        {
          title: "Exporting your calendar to Google Calendar",
          steps: [
            "Open Calendar in SAMAR.",
            "Select Export .ics.",
            "Save the downloaded calendar file.",
            "Open Google Calendar in your browser.",
            "Open Settings using the gear icon.",
            "Select Import & export.",
            "Under Import, select the downloaded .ics file.",
            "Choose the Google Calendar where the events should be added.",
            "Select Import."
          ]
        }
      ]
    },
    {
      title: "Calendar Settings",
      description: "Configure your regular schedule.",
      articles: [
        {
          title: "Setting working days and hours",
          steps: [
            "Open Calendar Settings from the sidebar.",
            "Select the days you normally work or study.",
            "Set your working start and end times.",
            "Set unavailable hours.",
            "Select Save Settings."
          ]
        }
      ]
    },
    {
      title: "Troubleshooting",
      description: "Resolve common problems.",
      articles: [
        {
          title: "My information disappeared",
          steps: [
            "Check whether you are using the same browser and browser profile.",
            "Check whether browser site data was cleared.",
            "SAMAR currently stores much of its data locally, so it does not automatically appear on another device."
          ]
        },
        {
          title: "Notifications are not appearing",
          steps: [
            "Check that browser notifications are enabled for SAMAR.",
            "Check your browser and operating system notification settings.",
            "Keep the SAMAR page open.",
            "Check that the event has a reminder configured."
          ]
        },
        {
          title: "Calendar export is not working",
          steps: [
            "Check whether your browser blocked the download.",
            "Try the export again.",
            "Make sure the downloaded file has an .ics extension.",
            "Import the file through Google Calendar Settings → Import & export."
          ]
        }
      ]
    }
  ];

  const filteredGuides = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return guides;

    return guides
      .map((section) => ({
        ...section,
        articles: section.articles.filter((article) =>
          `${section.title} ${article.title} ${article.steps.join(" ")}`
            .toLowerCase()
            .includes(query)
        )
      }))
      .filter((section) => section.articles.length > 0);
  }, [search]);

  return (
    <section className="help-page">
      <div className="help-header">
        <div>
          <p className="help-eyebrow">SAMAR SUPPORT</p>
          <h2>Help & Guide</h2>
          <p>
            Everything you need to know about using your workspace.
          </p>
        </div>
      </div>

      <div className="help-search">
        <span>⌕</span>
        <input
          type="search"
          placeholder="Search instructions..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="help-content">
        <div className="help-section-list">
          {filteredGuides.length === 0 ? (
            <div className="help-empty">
              <h3>No instructions found</h3>
              <p>Try another search term.</p>
            </div>
          ) : (
            filteredGuides.map((section) => (
              <div className="help-section" key={section.title}>
                <button
                  className="help-section-heading"
                  onClick={() =>
                    setOpenSection(
                      openSection === section.title ? "" : section.title
                    )
                  }
                >
                  <div>
                    <h3>{section.title}</h3>
                    <p>{section.description}</p>
                  </div>

                  <span>
                    {openSection === section.title ? "−" : "+"}
                  </span>
                </button>

                {openSection === section.title && (
                  <div className="help-articles">
                    {section.articles.map((article) => (
                      <article
                        className="help-article"
                        key={article.title}
                      >
                        <h4>{article.title}</h4>

                        <ol>
                          {article.steps.map((step, index) => (
                            <li key={index}>{step}</li>
                          ))}
                        </ol>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="help-footer">
        <h3>Still need help?</h3>
        <p>
          More guides will be added as new SAMAR features are developed.
        </p>
      </div>
    </section>
  );
}

export default Help;
