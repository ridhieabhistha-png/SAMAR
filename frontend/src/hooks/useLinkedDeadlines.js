import { useEffect, useRef, useState } from "react";

const readStorage = (key, fallback) => {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    return saved ?? fallback;
  } catch (error) {
    console.error(`Could not read ${key}:`, error);
    return fallback;
  }
};

const isValidDate = (date) => {
  return (
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date)
  );
};

const getLinkedDeadlines = () => {
  const deadlines = [];

  const taskColumns = readStorage("samar-tasks", []);
  const projects = readStorage("samar-projects", []);
  const projectTasks = readStorage("samar-project-tasks", {});

  // General task deadlines.
  if (Array.isArray(taskColumns)) {
    taskColumns.forEach((column) => {
      if (column.title === "Done") return;

      (column.tasks || []).forEach((task) => {
        if (!task.dueDate || !isValidDate(task.dueDate)) return;

        deadlines.push({
          id: `linked-general-task-${task.id}`,
          title: task.title,
          date: task.dueDate,
          allDay: true,
          time: "",
          endTime: "",
          category: "Task Deadline",
          color: "#B85450",
          description: task.description || "",
          location: "",
          attachments: [],
          reminderMinutes: "none",
          isLinkedDeadline: true,
          linkedType: "General Task",
          linkedSourceId: task.id
        });
      });
    });
  }

  if (!Array.isArray(projects)) {
    return deadlines;
  }

  const activeProjects = projects.filter((project) => {
    return (
      project.status !== "Completed" &&
      Number(project.progress) !== 100
    );
  });

  // Project deadlines and project-specific task deadlines.
  activeProjects.forEach((project) => {
    if (project.deadline && isValidDate(project.deadline)) {
      deadlines.push({
        id: `linked-project-${project.id}`,
        title: project.name,
        date: project.deadline,
        allDay: true,
        time: "",
        endTime: "",
        category: "Project Deadline",
        color: "#DAA520",
        description: project.description || "",
        location: "",
        attachments: [],
        reminderMinutes: "none",
        isLinkedDeadline: true,
        linkedType: "Project",
        linkedSourceId: project.id
      });
    }

    const tasks = projectTasks[project.id] || [];

    tasks.forEach((task) => {
      if (
        task.status === "Done" ||
        task.completed === true ||
        !task.dueDate ||
        !isValidDate(task.dueDate)
      ) {
        return;
      }

      deadlines.push({
        id: `linked-project-task-${project.id}-${task.id}`,
        title: task.title,
        date: task.dueDate,
        allDay: true,
        time: "",
        endTime: "",
        category: "Project Task",
        color: "#438F91",
        description: `${project.name}${task.description ? ` — ${task.description}` : ""}`,
        location: "",
        attachments: [],
        reminderMinutes: "none",
        isLinkedDeadline: true,
        linkedType: "Project Task",
        linkedSourceId: task.id,
        linkedProjectId: project.id
      });
    });
  });

  return deadlines;
};

function useLinkedDeadlines() {
  const [deadlines, setDeadlines] = useState(getLinkedDeadlines);

  const firedReminders = useRef(null);

  // Load previously sent reminders once.
  if (firedReminders.current === null) {
    firedReminders.current = new Set(
      readStorage("samar-linked-deadline-fired-reminders", [])
    );
  }

  useEffect(() => {
    const syncDeadlines = () => {
      const currentDeadlines = getLinkedDeadlines();

      setDeadlines(currentDeadlines);

      // Browser notifications must be enabled.
      if (
        typeof Notification === "undefined" ||
        Notification.permission !== "granted"
      ) {
        return;
      }

      const now = new Date();

      currentDeadlines.forEach((deadline) => {
        if (!isValidDate(deadline.date)) return;

        const reminderId = `${deadline.id}-${deadline.date}`;

        // Do not send the same reminder twice.
        if (firedReminders.current.has(reminderId)) return;

        const dueDate = new Date(`${deadline.date}T00:00:00`);
        const reminderDate = new Date(dueDate);

        // Reminder time: 9:00 AM, one day before the deadline.
        reminderDate.setDate(reminderDate.getDate() - 1);
        reminderDate.setHours(9, 0, 0, 0);

        const dueDateStart = new Date(dueDate);
        dueDateStart.setHours(0, 0, 0, 0);

        // Send only during the day before the deadline.
        if (now < reminderDate || now >= dueDateStart) {
          return;
        }

        const notification = new Notification(
          "SAMAR — Deadline Tomorrow",
          {
            body: `${deadline.title} is due tomorrow. Open SAMAR to review it.`,
            tag: reminderId
          }
        );

        notification.onclick = () => {
          window.focus();
          notification.close();
        };

        firedReminders.current.add(reminderId);

        localStorage.setItem(
          "samar-linked-deadline-fired-reminders",
          JSON.stringify([...firedReminders.current])
        );
      });
    };

    syncDeadlines();

    window.addEventListener("storage", syncDeadlines);
    window.addEventListener("focus", syncDeadlines);

    const intervalId = setInterval(syncDeadlines, 1000);

    return () => {
      window.removeEventListener("storage", syncDeadlines);
      window.removeEventListener("focus", syncDeadlines);
      clearInterval(intervalId);
    };
  }, []);

  return deadlines;
}

export default useLinkedDeadlines;