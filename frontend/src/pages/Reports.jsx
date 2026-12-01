
import React, { useEffect, useState } from "react";

function Reports() {
  const [reportData, setReportData] = useState(null);

  const loadReports = () => {
    try {
      const readStorage = (key, fallback) => {
        try {
          const value = JSON.parse(localStorage.getItem(key));
          return value ?? fallback;
        } catch {
          return fallback;
        }
      };

      const columns = readStorage("samar-tasks", []);
      const projects = readStorage("samar-projects", []);
      const projectTaskStorage = readStorage(
        "samar-project-tasks",
        {}
      );

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const getDaysUntil = (date) => {
        if (!date) return null;

        const deadline = new Date(`${date}T00:00:00`);

        if (Number.isNaN(deadline.getTime())) return null;

        return Math.ceil(
          (deadline.getTime() - today.getTime()) /
            (1000 * 60 * 60 * 24)
        );
      };

      // GENERAL TASKS

      const generalTasks = columns.flatMap((column) =>
        (column.tasks || []).map((task) => ({
          ...task,
          column: column.title
        }))
      );

      const totalGeneralTasks = generalTasks.length;

      const completedGeneralTasks = generalTasks.filter(
        (task) => task.column === "Done"
      ).length;

      const activeGeneralTasks =
        totalGeneralTasks - completedGeneralTasks;

      const overdueGeneralTasks = generalTasks.filter((task) => {
        if (task.column === "Done" || !task.dueDate) return false;

        const difference = getDaysUntil(task.dueDate);

        return difference !== null && difference < 0;
      }).length;

      const upcomingGeneralTasks = generalTasks.filter((task) => {
        if (task.column === "Done" || !task.dueDate) return false;

        const difference = getDaysUntil(task.dueDate);

        return difference !== null &&
          difference >= 0 &&
          difference <= 7;
      }).length;

      // PROJECT TASKS

      const projectTaskGroups =
        projectTaskStorage &&
        typeof projectTaskStorage === "object" &&
        !Array.isArray(projectTaskStorage)
          ? Object.values(projectTaskStorage)
          : [];

      const projectTasks = projectTaskGroups.flatMap((tasks) =>
        Array.isArray(tasks) ? tasks : []
      );

      const isCompleted = (task) =>
        task.status === "Done" || task.completed === true;

      const totalProjectTasks = projectTasks.length;

      const completedProjectTasks = projectTasks.filter(
        isCompleted
      ).length;

      const activeProjectTasks =
        totalProjectTasks - completedProjectTasks;

      const overdueProjectTasks = projectTasks.filter((task) => {
        if (isCompleted(task) || !task.dueDate) return false;

        const difference = getDaysUntil(task.dueDate);

        return difference !== null && difference < 0;
      }).length;

      const upcomingProjectTasks = projectTasks.filter((task) => {
        if (isCompleted(task) || !task.dueDate) return false;

        const difference = getDaysUntil(task.dueDate);

        return difference !== null &&
          difference >= 0 &&
          difference <= 7;
      }).length;

      // COMBINED TASK STATISTICS

      const totalTasks = totalGeneralTasks + totalProjectTasks;

      const completedTasks =
        completedGeneralTasks + completedProjectTasks;

      const pendingTasks = totalTasks - completedTasks;

      const overallCompletion = totalTasks === 0
        ? 0
        : Math.round((completedTasks / totalTasks) * 100);

      const totalOverdueTasks =
        overdueGeneralTasks + overdueProjectTasks;

      const totalUpcomingTasks =
        upcomingGeneralTasks + upcomingProjectTasks;

      // PRIORITY DISTRIBUTION

      const allTasks = [...generalTasks, ...projectTasks];

      const priorityCounts = {
        High: 0,
        Medium: 0,
        Low: 0
      };

      allTasks.forEach((task) => {
        const priority = task.priority || "Medium";

        if (priorityCounts[priority] !== undefined) {
          priorityCounts[priority] += 1;
        }
      });

      // PROJECT STATISTICS

      const completedProjects = projects.filter(
        (project) =>
          project.status === "Completed" ||
          Number(project.progress) === 100
      ).length;

      const onHoldProjects = projects.filter(
        (project) => project.status === "On Hold"
      ).length;

      const notStartedProjects = projects.filter(
        (project) => project.status === "Not Started"
      ).length;

      const inProgressProjects = projects.filter(
        (project) =>
          project.status === "In Progress" &&
          Number(project.progress) < 100
      ).length;

      const averageProjectProgress = projects.length === 0
        ? 0
        : Math.round(
            projects.reduce(
              (total, project) =>
                total + Math.min(
                  100,
                  Math.max(0, Number(project.progress) || 0)
                ),
              0
            ) / projects.length
          );

      const projectDetails = projects.map((project) => {
        const tasks = Array.isArray(projectTaskStorage[project.id])
          ? projectTaskStorage[project.id]
          : [];

        const completed = tasks.filter(isCompleted).length;

        let deadlineStatus = "On Track";

        if (
          project.status === "Completed" ||
          Number(project.progress) === 100
        ) {
          deadlineStatus = "Completed";
        } else if (!project.deadline) {
          deadlineStatus = "No Deadline";
        } else {
          const difference = getDaysUntil(project.deadline);

          if (difference === null) {
            deadlineStatus = "No Deadline";
          } else if (difference < 0) {
            deadlineStatus = "Overdue";
          } else if (difference <= 7) {
            deadlineStatus = "Due Soon";
          }
        }

        return {
          ...project,
          progress: Math.min(
            100,
            Math.max(0, Number(project.progress) || 0)
          ),
          taskCount: tasks.length,
          completedTaskCount: completed,
          taskProgress: tasks.length === 0
            ? 0
            : Math.round((completed / tasks.length) * 100),
          deadlineStatus
        };
      });

      const overdueProjects = projectDetails.filter(
        (project) => project.deadlineStatus === "Overdue"
      ).length;

      const upcomingProjects = projectDetails.filter(
        (project) => project.deadlineStatus === "Due Soon"
      ).length;

      setReportData({
        totalTasks,
        completedTasks,
        pendingTasks,
        overallCompletion,
        totalOverdueTasks,
        totalUpcomingTasks,

        totalGeneralTasks,
        completedGeneralTasks,
        activeGeneralTasks,
        overdueGeneralTasks,
        upcomingGeneralTasks,

        totalProjectTasks,
        completedProjectTasks,
        activeProjectTasks,
        overdueProjectTasks,
        upcomingProjectTasks,

        priorityCounts,

        totalProjects: projects.length,
        completedProjects,
        inProgressProjects,
        notStartedProjects,
        onHoldProjects,
        averageProjectProgress,
        overdueProjects,
        upcomingProjects,
        projectDetails
      });
    } catch (error) {
      console.error("Could not generate reports:", error);
      setReportData(null);
    }
  };

  useEffect(() => {
    loadReports();

    window.addEventListener("focus", loadReports);

    return () => {
      window.removeEventListener("focus", loadReports);
    };
  }, []);

  if (!reportData) {
    return (
      <div className="reports-page">
        <h2>Reports</h2>
        <p>Unable to load report data.</p>
        <button onClick={loadReports}>Try Again</button>
      </div>
    );
  }

  const {
    totalTasks,
    completedTasks,
    pendingTasks,
    overallCompletion,
    totalOverdueTasks,
    totalUpcomingTasks,
    totalGeneralTasks,
    completedGeneralTasks,
    totalProjectTasks,
    completedProjectTasks,
    overdueGeneralTasks,
    upcomingGeneralTasks,
    overdueProjectTasks,
    upcomingProjectTasks,
    priorityCounts,
    totalProjects,
    completedProjects,
    inProgressProjects,
    notStartedProjects,
    onHoldProjects,
    averageProjectProgress,
    overdueProjects,
    upcomingProjects,
    projectDetails
  } = reportData;

  const percentage = (value, total) =>
    total === 0 ? 0 : Math.round((value / total) * 100);

  return (
    <div className="reports-page">

      <div className="reports-header">
        <div>
          <p className="reports-eyebrow">
            YOUR PRODUCTIVITY OVERVIEW
          </p>
          <h1>Reports & Analytics</h1>
          <p>
            Track your tasks, projects and progress in one place.
          </p>
        </div>

        <button
          className="reports-refresh-button"
          onClick={loadReports}
        >
          Refresh Reports
        </button>
      </div>

      {/* OVERALL SUMMARY */}

      <section className="reports-section">
        <div className="reports-section-heading">
          <div>
            <p className="reports-eyebrow">AT A GLANCE</p>
            <h2>Overall Performance</h2>
          </div>
        </div>

        <div className="reports-summary-grid">

          <div className="reports-summary-card">
            <span>Total Tasks</span>
            <h3>{totalTasks}</h3>
            <p>
              {totalGeneralTasks} general · {totalProjectTasks} project
            </p>
          </div>

          <div className="reports-summary-card">
            <span>Completed Tasks</span>
            <h3>{completedTasks}</h3>
            <p>
              {percentage(completedTasks, totalTasks)}% of all tasks
            </p>
          </div>

          <div className="reports-summary-card">
            <span>Pending Tasks</span>
            <h3>{pendingTasks}</h3>
            <p>Tasks not yet completed</p>
          </div>

          <div className="reports-summary-card">
            <span>Overdue Tasks</span>
            <h3>{totalOverdueTasks}</h3>
            <p>Tasks past their deadlines</p>
          </div>

        </div>
      </section>

      {/* TASK COMPLETION */}

      <section className="reports-section">
        <div className="reports-section-heading">
          <div>
            <p className="reports-eyebrow">TASK ANALYSIS</p>
            <h2>Task Completion</h2>
          </div>

          <strong>{overallCompletion}%</strong>
        </div>

        <div className="reports-progress-card">
          <div className="reports-progress-track">
            <div
              className="reports-progress-fill"
              style={{ width: `${overallCompletion}%` }}
            />
          </div>

          <div className="reports-progress-labels">
            <span>{completedTasks} completed</span>
            <span>{pendingTasks} remaining</span>
          </div>

          <div className="reports-breakdown-grid">
            <div>
              <span>General Tasks</span>
              <strong>
                {completedGeneralTasks} / {totalGeneralTasks}
              </strong>
              <small>
                {percentage(
                  completedGeneralTasks,
                  totalGeneralTasks
                )}% completed
              </small>
            </div>

            <div>
              <span>Project Tasks</span>
              <strong>
                {completedProjectTasks} / {totalProjectTasks}
              </strong>
              <small>
                {percentage(
                  completedProjectTasks,
                  totalProjectTasks
                )}% completed
              </small>
            </div>
          </div>
        </div>
      </section>

      {/* DEADLINES */}

      <section className="reports-section">
        <div className="reports-section-heading">
          <div>
            <p className="reports-eyebrow">TIME MANAGEMENT</p>
            <h2>Deadline Overview</h2>
            <p>Upcoming means within the next seven days.</p>
          </div>
        </div>

        <div className="reports-deadline-grid">

          <div className="reports-detail-card">
            <span>Overdue Tasks</span>
            <h3>{totalOverdueTasks}</h3>
            <p>
              {overdueGeneralTasks} general · {overdueProjectTasks} project
            </p>
          </div>

          <div className="reports-detail-card">
            <span>Upcoming Tasks</span>
            <h3>{totalUpcomingTasks}</h3>
            <p>
              {upcomingGeneralTasks} general · {upcomingProjectTasks} project
            </p>
          </div>

          <div className="reports-detail-card">
            <span>Overdue Projects</span>
            <h3>{overdueProjects}</h3>
            <p>Projects past their deadlines</p>
          </div>

          <div className="reports-detail-card">
            <span>Upcoming Projects</span>
            <h3>{upcomingProjects}</h3>
            <p>Projects due within seven days</p>
          </div>

        </div>
      </section>

      {/* PRIORITIES */}

      <section className="reports-section">
        <div className="reports-section-heading">
          <div>
            <p className="reports-eyebrow">WORKLOAD</p>
            <h2>Priority Distribution</h2>
          </div>
        </div>

        <div className="reports-priority-card">

          {["High", "Medium", "Low"].map((priority) => (
            <div
              className="reports-priority-row"
              key={priority}
            >
              <div className="reports-priority-label">
                <span>{priority} Priority</span>
                <strong>{priorityCounts[priority]}</strong>
              </div>

              <div className="reports-priority-track">
                <div
                  className={`reports-priority-fill ${priority.toLowerCase()}`}
                  style={{
                    width: `${percentage(
                      priorityCounts[priority],
                      totalTasks
                    )}%`
                  }}
                />
              </div>
            </div>
          ))}

        </div>
      </section>

      {/* PROJECT OVERVIEW */}

      <section className="reports-section">
        <div className="reports-section-heading">
          <div>
            <p className="reports-eyebrow">PROJECT ANALYSIS</p>
            <h2>Project Overview</h2>
          </div>

          <strong>
            {averageProjectProgress}% average progress
          </strong>
        </div>

        <div className="reports-project-summary">

          <div>
            <span>Total Projects</span>
            <strong>{totalProjects}</strong>
          </div>

          <div>
            <span>Completed</span>
            <strong>{completedProjects}</strong>
          </div>

          <div>
            <span>In Progress</span>
            <strong>{inProgressProjects}</strong>
          </div>

          <div>
            <span>Not Started</span>
            <strong>{notStartedProjects}</strong>
          </div>

          <div>
            <span>On Hold</span>
            <strong>{onHoldProjects}</strong>
          </div>

        </div>

        <div className="reports-project-list">
          <h3>Individual Project Progress</h3>

          {projectDetails.length === 0 ? (
            <p>No projects have been added yet.</p>
          ) : (
            projectDetails.map((project) => (
              <div
                className="reports-project-item"
                key={project.id}
              >
                <div className="reports-project-item-top">
                  <div>
                    <strong>{project.name}</strong>
                    <span>{project.deadlineStatus}</span>
                  </div>

                  <strong>{project.progress}%</strong>
                </div>

                <div className="reports-progress-track">
                  <div
                    className="reports-progress-fill"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>

                <p>
                  {project.completedTaskCount} of {project.taskCount} project tasks completed
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      <div className="reports-footer">
        <p>
          Reports are calculated from your currently saved SAMAR tasks and projects.
        </p>
      </div>

    </div>
  );
}

export default Reports;
