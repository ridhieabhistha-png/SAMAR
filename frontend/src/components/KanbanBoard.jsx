
import React, { useState, useEffect } from "react";

function KanbanBoard() {
  const [columns, setColumns] = useState(() => {
    try {
      const saved = localStorage.getItem("samar-tasks");

      if (saved) {
        return JSON.parse(saved).map((column) => ({
          ...column,
          tasks: column.tasks.map((task) => ({
            ...task,
            subtasks: task.subtasks || [],
          })),
        }));
      }
    } catch (error) {
      console.error("Could not load tasks:", error);
    }

    return [
      {
        title: "To Do",
        tasks: [
          { id: 1, title: "Complete DSA practice", category: "Learning", priority: "High", dueDate: "", description: "", subtasks: [] },
          { id: 2, title: "Review project documentation", category: "Projects", priority: "Medium", dueDate: "", description: "", subtasks: [] },
          { id: 3, title: "Read research paper", category: "Research", priority: "Low", dueDate: "", description: "", subtasks: [] },
        ],
      },
      {
        title: "In Progress",
        tasks: [
          { id: 4, title: "Build SAMAR dashboard", category: "Development", priority: "High", dueDate: "", description: "", subtasks: [] },
          { id: 5, title: "Work on Rocket AI project", category: "Research", priority: "Medium", dueDate: "", description: "", subtasks: [] },
        ],
      },
      {
        title: "Done",
        tasks: [
          { id: 6, title: "Set up React and Vite", category: "Development", priority: "Low", dueDate: "", description: "", subtasks: [] },
          { id: 7, title: "Create project structure", category: "Development", priority: "Low", dueDate: "", description: "", subtasks: [] },
        ],
      },
    ];
  });

  const [archivedTasks, setArchivedTasks] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("samar-archived-tasks") || "[]"
      );

      // Remove any duplicate archived IDs already saved.
      return saved.filter(
        (task, index, array) =>
          array.findIndex((item) => item.id === task.id) === index
      );
    } catch (error) {
      console.error("Could not load archived tasks:", error);
      return [];
    }
  });

  const [showArchive, setShowArchive] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Learning");
  const [priority, setPriority] = useState("Medium");
  const [dueDate, setDueDate] = useState("");
  const [editingTask, setEditingTask] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sortBy, setSortBy] = useState("default");

  const [subtaskInputs, setSubtaskInputs] = useState({});

  useEffect(() => {
    localStorage.setItem("samar-tasks", JSON.stringify(columns));
  }, [columns]);

  useEffect(() => {
    localStorage.setItem(
      "samar-archived-tasks",
      JSON.stringify(archivedTasks)
    );
  }, [archivedTasks]);

  // Date calculations.

  const today = new Date();

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const isTaskOverdue = (task, columnTitle) =>
    columnTitle !== "Done" &&
    Boolean(task.dueDate) &&
    task.dueDate < todayString;

  // Task analytics.

  const allTasks = columns.flatMap((column) => column.tasks);
  const totalTasks = allTasks.length;

  const completedTasks =
    columns.find((column) => column.title === "Done")?.tasks.length || 0;

  const overdueTasks = columns.reduce(
    (total, column) =>
      total +
      column.tasks.filter((task) =>
        isTaskOverdue(task, column.title)
      ).length,
    0
  );

  const totalSubtasks = allTasks.reduce(
    (total, task) => total + (task.subtasks || []).length,
    0
  );

  const completedSubtasks = allTasks.reduce(
    (total, task) =>
      total +
      (task.subtasks || []).filter((subtask) => subtask.completed).length,
    0
  );

  const remainingSubtasks = totalSubtasks - completedSubtasks;

  const checklistCompletion =
    totalSubtasks === 0
      ? 0
      : Math.round((completedSubtasks / totalSubtasks) * 100);

  const taskCompletion =
    totalTasks === 0
      ? 0
      : Math.round((completedTasks / totalTasks) * 100);

  // Add task.

  const addTask = () => {
    if (!taskTitle.trim()) return;

    const newTask = {
      id: Date.now() + Math.random(),
      title: taskTitle.trim(),
      description: description.trim(),
      category,
      priority,
      dueDate,
      subtasks: [],
    };

    setColumns((previous) =>
      previous.map((column, index) =>
        index === 0
          ? { ...column, tasks: [...column.tasks, newTask] }
          : column
      )
    );

    setTaskTitle("");
    setDescription("");
    setCategory("Learning");
    setPriority("Medium");
    setDueDate("");
    setShowForm(false);
  };

  // Delete active task.

  const deleteTask = (taskId) => {
    setColumns((previous) =>
      previous.map((column) => ({
        ...column,
        tasks: column.tasks.filter((task) => task.id !== taskId),
      }))
    );
  };

  // Duplicate task.

  const duplicateTask = (taskId) => {
    setColumns((previous) =>
      previous.map((column) => {
        const original = column.tasks.find(
          (task) => task.id === taskId
        );

        if (!original) return column;

        const newId = Date.now() + Math.random();

        const copy = {
          ...original,
          id: newId,
          title: `${original.title} (Copy)`,
          subtasks: (original.subtasks || []).map((subtask) => ({
            ...subtask,
            id: `${newId}-${subtask.id}`,
          })),
        };

        return {
          ...column,
          tasks: [...column.tasks, copy],
        };
      })
    );
  };

  // Archive task. Prevent duplicate archive entries.

  const archiveTask = (taskId) => {
    setColumns((previous) => {
      let taskToArchive = null;
      let originalColumn = "";

      const updatedColumns = previous.map((column) => {
        const task = column.tasks.find((item) => item.id === taskId);

        if (task) {
          taskToArchive = task;
          originalColumn = column.title;
        }

        return {
          ...column,
          tasks: column.tasks.filter((item) => item.id !== taskId),
        };
      });

      if (taskToArchive) {
        setArchivedTasks((oldArchived) => {
          const alreadyArchived = oldArchived.some(
            (task) => task.id === taskId
          );

          if (alreadyArchived) return oldArchived;

          return [
            ...oldArchived,
            {
              ...taskToArchive,
              archivedFrom: originalColumn,
              archivedAt: new Date().toISOString(),
            },
          ];
        });
      }

      return updatedColumns;
    });
  };

  // Restore archived task.

  const restoreTask = (taskId) => {
    const taskToRestore = archivedTasks.find(
      (task) => task.id === taskId
    );

    if (!taskToRestore) return;

    const originalIndex = columns.findIndex(
      (column) => column.title === taskToRestore.archivedFrom
    );

    const targetIndex = originalIndex === -1 ? 0 : originalIndex;

    const restoredTask = { ...taskToRestore };
    delete restoredTask.archivedFrom;
    delete restoredTask.archivedAt;

    setColumns((previous) =>
      previous.map((column, index) =>
        index === targetIndex
          ? { ...column, tasks: [...column.tasks, restoredTask] }
          : column
      )
    );

    setArchivedTasks((previous) =>
      previous.filter((task) => task.id !== taskId)
    );
  };

  // Permanently delete archived task.

  const permanentlyDeleteArchivedTask = (taskId) => {
    setArchivedTasks((previous) =>
      previous.filter((task) => task.id !== taskId)
    );
  };

  // Move task.

  const moveTask = (taskId, newColumnIndex) => {
    setColumns((previous) => {
      const updated = previous.map((column) => ({
        ...column,
        tasks: [...column.tasks],
      }));

      let movedTask = null;

      updated.forEach((column) => {
        const index = column.tasks.findIndex(
          (task) => task.id === taskId
        );

        if (index !== -1) {
          movedTask = column.tasks.splice(index, 1)[0];
        }
      });

      if (movedTask && updated[newColumnIndex]) {
        updated[newColumnIndex].tasks.push(movedTask);
      }

      return updated;
    });
  };

  // Edit task.

  const startEditing = (task) => {
    setEditingTask({
      id: task.id,
      title: task.title,
      description: task.description || "",
      category: task.category,
      priority: task.priority,
      dueDate: task.dueDate || "",
    });
  };

  const saveEdit = () => {
    if (!editingTask.title.trim()) return;

    setColumns((previous) =>
      previous.map((column) => ({
        ...column,
        tasks: column.tasks.map((task) =>
          task.id === editingTask.id
            ? {
                ...task,
                title: editingTask.title.trim(),
                description: editingTask.description.trim(),
                category: editingTask.category,
                priority: editingTask.priority,
                dueDate: editingTask.dueDate,
              }
            : task
        ),
      }))
    );

    setEditingTask(null);
  };

  // Subtasks.

  const addSubtask = (taskId) => {
    const text = (subtaskInputs[taskId] || "").trim();
    if (!text) return;

    const newSubtask = {
      id: Date.now() + Math.random(),
      title: text,
      completed: false,
    };

    setColumns((previous) =>
      previous.map((column) => ({
        ...column,
        tasks: column.tasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                subtasks: [...(task.subtasks || []), newSubtask],
              }
            : task
        ),
      }))
    );

    setSubtaskInputs((previous) => ({
      ...previous,
      [taskId]: "",
    }));
  };

  const toggleSubtask = (taskId, subtaskId) => {
    setColumns((previous) =>
      previous.map((column) => ({
        ...column,
        tasks: column.tasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                subtasks: (task.subtasks || []).map((subtask) =>
                  subtask.id === subtaskId
                    ? { ...subtask, completed: !subtask.completed }
                    : subtask
                ),
              }
            : task
        ),
      }))
    );
  };

  const deleteSubtask = (taskId, subtaskId) => {
    setColumns((previous) =>
      previous.map((column) => ({
        ...column,
        tasks: column.tasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                subtasks: (task.subtasks || []).filter(
                  (subtask) => subtask.id !== subtaskId
                ),
              }
            : task
        ),
      }))
    );
  };

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Clear filters.

  const clearFilters = () => {
    setSearchTerm("");
    setCategoryFilter("All");
    setPriorityFilter("All");
    setStatusFilter("All");
    setSortBy("default");
  };

  // Filter tasks.

  const matchesFilters = (task, columnIndex) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      task.title.toLowerCase().includes(search) ||
      (task.description || "").toLowerCase().includes(search);

    const matchesCategory =
      categoryFilter === "All" || task.category === categoryFilter;

    const matchesPriority =
      priorityFilter === "All" || task.priority === priorityFilter;

    const matchesStatus =
      statusFilter === "All" ||
      statusFilter === "Overdue Only" ||
      columns[columnIndex].title === statusFilter;

    const matchesOverdue =
      statusFilter !== "Overdue Only" ||
      isTaskOverdue(task, columns[columnIndex].title);

    return (
      matchesSearch &&
      matchesCategory &&
      matchesPriority &&
      matchesStatus &&
      matchesOverdue
    );
  };

  // Sort tasks.

  const sortTasks = (tasks) => {
    const sorted = [...tasks];

    if (sortBy === "earliest") {
      sorted.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }

    if (sortBy === "latest") {
      sorted.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return b.dueDate.localeCompare(a.dueDate);
      });
    }

    if (sortBy === "priority") {
      const order = { High: 1, Medium: 2, Low: 3 };
      sorted.sort((a, b) => order[a.priority] - order[b.priority]);
    }

    if (sortBy === "alphabetical") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    }

    return sorted;
  };

  // Render task card.

  const renderTaskCard = (task, columnIndex, isArchived = false) => {
    const subtasks = task.subtasks || [];

    const completedCount = subtasks.filter(
      (subtask) => subtask.completed
    ).length;

    const overdue =
      !isArchived &&
      isTaskOverdue(task, columns[columnIndex].title);

    return (
      <div
        className={`task-card ${overdue ? "overdue-task-card" : ""}`}
        key={task.id}
      >
        {isArchived ? (
          <>
            <h4>{task.title}</h4>

            {task.description && (
              <p className="task-description">{task.description}</p>
            )}

            <div className="task-details">
              <span>{task.category}</span>
              <span className={`priority-${task.priority.toLowerCase()}`}>
                {task.priority}
              </span>
            </div>

            <p>Archived from: {task.archivedFrom || "To Do"}</p>

            <div className="task-actions">
              <button
                className="edit-task-button"
                onClick={() => restoreTask(task.id)}
              >
                Restore
              </button>

              <button
                className="delete-task-button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Permanently delete this archived task?"
                    )
                  ) {
                    permanentlyDeleteArchivedTask(task.id);
                  }
                }}
              >
                Delete Permanently
              </button>
            </div>
          </>
        ) : (
          <>
            {editingTask?.id === task.id ? (
              <div className="edit-task-form">
                <input
                  value={editingTask.title}
                  onChange={(event) =>
                    setEditingTask({
                      ...editingTask,
                      title: event.target.value,
                    })
                  }
                />

                <textarea
                  placeholder="Task description"
                  value={editingTask.description}
                  onChange={(event) =>
                    setEditingTask({
                      ...editingTask,
                      description: event.target.value,
                    })
                  }
                  rows="3"
                />

                <select
                  value={editingTask.category}
                  onChange={(event) =>
                    setEditingTask({
                      ...editingTask,
                      category: event.target.value,
                    })
                  }
                >
                  <option value="Learning">Learning</option>
                  <option value="Projects">Projects</option>
                  <option value="Research">Research</option>
                  <option value="Development">Development</option>
                  <option value="Personal">Personal</option>
                </select>

                <select
                  value={editingTask.priority}
                  onChange={(event) =>
                    setEditingTask({
                      ...editingTask,
                      priority: event.target.value,
                    })
                  }
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>

                <label>Due Date</label>

                <input
                  type="date"
                  value={editingTask.dueDate}
                  onChange={(event) =>
                    setEditingTask({
                      ...editingTask,
                      dueDate: event.target.value,
                    })
                  }
                />

                <button className="save-task-button" onClick={saveEdit}>
                  Save Changes
                </button>

                <button
                  className="cancel-task-button"
                  onClick={() => setEditingTask(null)}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <h4>{task.title}</h4>

                {task.description && (
                  <p className="task-description">{task.description}</p>
                )}

                <div className="task-details">
                  <span>{task.category}</span>
                  <span className={`priority-${task.priority.toLowerCase()}`}>
                    {task.priority}
                  </span>
                </div>

                <div className="task-deadline-row">
                  <p className="task-due-date">
                    {task.dueDate
                      ? `Due: ${formatDate(task.dueDate)}`
                      : "No deadline set"}
                  </p>

                  {overdue && (
                    <span className="overdue-label">OVERDUE</span>
                  )}
                </div>

                <div className="subtask-section">
                  <div className="subtask-heading">
                    <strong>Checklist</strong>
                    <span>
                      {completedCount}/{subtasks.length} completed
                    </span>
                  </div>

                  {subtasks.length > 0 && (
                    <div className="subtask-progress">
                      <div
                        className="subtask-progress-fill"
                        style={{
                          width: `${
                            (completedCount / subtasks.length) * 100
                          }%`,
                        }}
                      />
                    </div>
                  )}

                  {subtasks.map((subtask) => (
                    <div className="subtask-item" key={subtask.id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={subtask.completed}
                          onChange={() =>
                            toggleSubtask(task.id, subtask.id)
                          }
                        />

                        <span
                          className={
                            subtask.completed ? "subtask-completed" : ""
                          }
                        >
                          {subtask.title}
                        </span>
                      </label>

                      <button
                        className="delete-subtask-button"
                        onClick={() =>
                          deleteSubtask(task.id, subtask.id)
                        }
                        title="Delete subtask"
                      >
                        ×
                      </button>
                    </div>
                  ))}

                  <div className="add-subtask-row">
                    <input
                      type="text"
                      placeholder="Add a subtask..."
                      value={subtaskInputs[task.id] || ""}
                      onChange={(event) =>
                        setSubtaskInputs((previous) => ({
                          ...previous,
                          [task.id]: event.target.value,
                        }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          addSubtask(task.id);
                        }
                      }}
                    />

                    <button
                      className="add-subtask-button"
                      onClick={() => addSubtask(task.id)}
                    >
                      +
                    </button>
                  </div>
                </div>

                <select
                  className="task-status-select"
                  value={columnIndex}
                  onChange={(event) =>
                    moveTask(task.id, Number(event.target.value))
                  }
                >
                  <option value={0}>To Do</option>
                  <option value={1}>In Progress</option>
                  <option value={2}>Done</option>
                </select>

                <div className="task-actions">
                  <button
                    className="edit-task-button"
                    onClick={() => startEditing(task)}
                  >
                    Edit
                  </button>

                  <button
                    className="edit-task-button"
                    onClick={() => duplicateTask(task.id)}
                  >
                    Duplicate
                  </button>

                  <button
                    className="edit-task-button"
                    onClick={() => archiveTask(task.id)}
                  >
                    Archive
                  </button>

                  <button
                    className="delete-task-button"
                    onClick={() => deleteTask(task.id)}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <section className="kanban-section">
      <div className="kanban-header">
        <div>
          <h2>{showArchive ? "Archived Tasks" : "My Tasks"}</h2>
          <p>
            {showArchive
              ? "Your archived tasks are stored here."
              : "Organise your work, one task at a time."}
          </p>
        </div>

        <div className="task-actions">
          <button
            className="edit-task-button"
            onClick={() => {
              setShowArchive(!showArchive);
              setEditingTask(null);
            }}
          >
            {showArchive
              ? "Back to Tasks"
              : `View Archive (${archivedTasks.length})`}
          </button>

          {!showArchive && (
            <button
              className="add-task-button"
              onClick={() => setShowForm(!showForm)}
            >
              {showForm ? "Close Form" : "+ Add New Task"}
            </button>
          )}
        </div>
      </div>

      {showArchive ? (
        <div className="kanban-board">
          <div className="kanban-column">
            <div className="column-header">
              <h3>Archived Tasks</h3>
              <span>{archivedTasks.length}</span>
            </div>

            <div className="task-list">
              {archivedTasks.length === 0 && (
                <p className="empty-filter-message">
                  No archived tasks yet.
                </p>
              )}

              {archivedTasks.map((task) =>
                renderTaskCard(task, 0, true)
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          {showForm && (
            <div className="new-task-form">
              <h3>Create a New Task</h3>

              <input
                type="text"
                placeholder="Enter task name"
                value={taskTitle}
                onChange={(event) => setTaskTitle(event.target.value)}
              />

              <textarea
                placeholder="Add a description (optional)"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows="3"
              />

              <div className="task-form-options">
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="Learning">Learning</option>
                  <option value="Projects">Projects</option>
                  <option value="Research">Research</option>
                  <option value="Development">Development</option>
                  <option value="Personal">Personal</option>
                </select>

                <select
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
              </div>

              <label>Due Date</label>

              <input
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />

              <div className="task-form-buttons">
                <button className="save-task-button" onClick={addTask}>
                  Create Task
                </button>

                <button
                  className="cancel-task-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="task-analytics">
            <div className="analytics-card">
              <span>Total Tasks</span>
              <strong>{totalTasks}</strong>
            </div>

            <div className="analytics-card">
              <span>Completed Tasks</span>
              <strong>{completedTasks}</strong>
            </div>

            <div className="analytics-card overdue-analytics-card">
              <span>Overdue Tasks</span>
              <strong>{overdueTasks}</strong>
            </div>

            <div className="analytics-card">
              <span>Total Subtasks</span>
              <strong>{totalSubtasks}</strong>
            </div>

            <div className="analytics-card">
              <span>Completed Subtasks</span>
              <strong>{completedSubtasks}</strong>
            </div>

            <div className="analytics-card">
              <span>Remaining Subtasks</span>
              <strong>{remainingSubtasks}</strong>
            </div>

            <div className="analytics-card">
              <span>Checklist Completion</span>
              <strong>{checklistCompletion}%</strong>
            </div>
          </div>

          <div className="task-completion-section">
            <div className="task-completion-heading">
              <div>
                <h3>Overall Task Completion</h3>
                <p>
                  {completedTasks} out of {totalTasks} tasks completed
                </p>
              </div>

              <strong>{taskCompletion}%</strong>
            </div>

            <div className="task-completion-track">
              <div
                className="task-completion-fill"
                style={{ width: `${taskCompletion}%` }}
              />
            </div>
          </div>

          <div className="task-filters">
            <input
              type="text"
              placeholder="Search tasks..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Learning">Learning</option>
              <option value="Projects">Projects</option>
              <option value="Research">Research</option>
              <option value="Development">Development</option>
              <option value="Personal">Personal</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.target.value)}
            >
              <option value="All">All Priorities</option>
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Done">Done</option>
              <option value="Overdue Only">Overdue Only</option>
            </select>

            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
            >
              <option value="default">Default Order</option>
              <option value="earliest">Due Date: Earliest First</option>
              <option value="latest">Due Date: Latest First</option>
              <option value="priority">Priority: High to Low</option>
              <option value="alphabetical">Alphabetical Order</option>
            </select>

            <button
              className="clear-filters-button"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          </div>

          <div className="kanban-board">
            {columns.map((column, columnIndex) => {
              const visibleTasks = sortTasks(
                column.tasks.filter((task) =>
                  matchesFilters(task, columnIndex)
                )
              );

              return (
                <div className="kanban-column" key={column.title}>
                  <div className="column-header">
                    <h3>{column.title}</h3>
                    <span>{visibleTasks.length}</span>
                  </div>

                  <div className="task-list">
                    {visibleTasks.length === 0 && (
                      <p className="empty-filter-message">
                        No matching tasks.
                      </p>
                    )}

                    {visibleTasks.map((task) =>
                      renderTaskCard(task, columnIndex)
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export default KanbanBoard;
