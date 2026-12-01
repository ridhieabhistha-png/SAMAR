
import React, { useEffect, useState } from "react";

function ProjectTasks({ project, onBack }) {
  const projectId = project?.id;

  const [tasks, setTasks] = useState(() => {
    if (!projectId) return [];

    try {
      const savedTasks = JSON.parse(
        localStorage.getItem("samar-project-tasks") || "{}"
      );

      return (savedTasks[projectId] || []).map((task) => ({
        ...task,
        description: task.description || "",
        dueDate: task.dueDate || "",
        status: task.status || (task.completed ? "Done" : "To Do"),
        priority: task.priority || "Medium"
      }));
    } catch (error) {
      console.error("Could not load project tasks:", error);
      return [];
    }
  });

  const [newTask, setNewTask] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newDeadline, setNewDeadline] = useState("");
  const [newPriority, setNewPriority] = useState("Medium");

  const [editingTask, setEditingTask] = useState(null);

  const [editData, setEditData] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "Medium"
  });

  useEffect(() => {
    if (!projectId) return;

    try {
      const savedTasks = JSON.parse(
        localStorage.getItem("samar-project-tasks") || "{}"
      );

      savedTasks[projectId] = tasks;

      localStorage.setItem(
        "samar-project-tasks",
        JSON.stringify(savedTasks)
      );
    } catch (error) {
      console.error("Could not save project tasks:", error);
    }
  }, [tasks, projectId]);

  if (!project) {
    return (
      <div className="project-tasks-page">
        <h2>Project not found</h2>
        <button onClick={onBack}>Back to Projects</button>
      </div>
    );
  }

  const addTask = () => {
    if (!newTask.trim()) return;

    const task = {
      id: Date.now(),
      title: newTask.trim(),
      description: newDescription.trim(),
      dueDate: newDeadline,
      priority: newPriority,
      status: "To Do",
      completed: false,
      createdAt: new Date().toISOString()
    };

    setTasks((previous) => [...previous, task]);

    setNewTask("");
    setNewDescription("");
    setNewDeadline("");
    setNewPriority("Medium");
  };

  const startEditing = (task) => {
    setEditingTask(task.id);

    setEditData({
      title: task.title,
      description: task.description || "",
      dueDate: task.dueDate || "",
      priority: task.priority || "Medium"
    });
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;

    setEditData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const saveEdit = (event) => {
    event.preventDefault();

    if (!editData.title.trim()) return;

    setTasks((previous) =>
      previous.map((task) =>
        task.id === editingTask
          ? {
              ...task,
              ...editData,
              title: editData.title.trim()
            }
          : task
      )
    );

    setEditingTask(null);
  };

  const cancelEdit = () => {
    setEditingTask(null);

    setEditData({
      title: "",
      description: "",
      dueDate: "",
      priority: "Medium"
    });
  };

  const updateTaskStatus = (taskId, status) => {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status,
              completed: status === "Done"
            }
          : task
      )
    );
  };

  const toggleTask = (taskId) => {
    setTasks((previous) =>
      previous.map((task) =>
        task.id === taskId
          ? {
              ...task,
              completed: !task.completed,
              status: task.completed ? "To Do" : "Done"
            }
          : task
      )
    );
  };

  const deleteTask = (taskId) => {
    setTasks((previous) =>
      previous.filter((task) => task.id !== taskId)
    );

    if (editingTask === taskId) {
      cancelEdit();
    }
  };

  const completedTasks = tasks.filter(
    (task) => task.status === "Done"
  ).length;

  const progress =
    tasks.length === 0
      ? 0
      : Math.round((completedTasks / tasks.length) * 100);

  const getDeadlineStatus = (task) => {
    if (task.status === "Done") return "Completed";
    if (!task.dueDate) return "No Deadline";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(`${task.dueDate}T00:00:00`);

    const difference = Math.ceil(
      (deadline - today) / (1000 * 60 * 60 * 24)
    );

    if (difference < 0) return "Overdue";
    if (difference <= 7) return "Due Soon";

    return "On Track";
  };

  const formatDate = (date) => {
    if (!date) return "No deadline";

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-IN",
      {
        day: "numeric",
        month: "short",
        year: "numeric"
      }
    );
  };

  return (
    <div className="project-tasks-page">

      <button
        className="project-back-button"
        onClick={onBack}
      >
        ← Back to Projects
      </button>

      <div className="project-tasks-header">
        <div>
          <h2>{project.name}</h2>
          <p>Project task tracker</p>
        </div>
      </div>

      <div className="project-task-progress">
        <div>
          <span>Task Completion</span>
          <strong>{progress}%</strong>
        </div>

        <div className="project-task-progress-track">
          <div
            className="project-task-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p>
          {completedTasks} of {tasks.length} tasks completed
        </p>
      </div>

      <div className="project-task-form">
        <h3>Add a Project Task</h3>

        <input
          type="text"
          placeholder="Task title"
          value={newTask}
          onChange={(event) => setNewTask(event.target.value)}
        />

        <textarea
          placeholder="Task description (optional)"
          value={newDescription}
          onChange={(event) => setNewDescription(event.target.value)}
          rows="2"
        />

        <div className="project-task-form-options">
          <div>
            <label>Deadline</label>
            <input
              type="date"
              value={newDeadline}
              onChange={(event) => setNewDeadline(event.target.value)}
            />
          </div>

          <div>
            <label>Priority</label>
            <select
              value={newPriority}
              onChange={(event) => setNewPriority(event.target.value)}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={addTask}
          disabled={!newTask.trim()}
        >
          + Add Task
        </button>
      </div>

      <div className="project-task-list">
        <h3>Project Tasks ({tasks.length})</h3>

        {tasks.length === 0 ? (
          <p>No tasks yet. Add your first project task above.</p>
        ) : (
          tasks.map((task) => (
            <div
              className="project-task-item"
              key={task.id}
            >
              {editingTask === task.id ? (
                <form
                  className="project-task-edit-form"
                  onSubmit={saveEdit}
                >
                  <h3>Edit Task</h3>

                  <input
                    type="text"
                    name="title"
                    placeholder="Task title"
                    value={editData.title}
                    onChange={handleEditChange}
                    required
                  />

                  <textarea
                    name="description"
                    placeholder="Task description"
                    value={editData.description}
                    onChange={handleEditChange}
                    rows="2"
                  />

                  <div className="project-task-form-options">
                    <div>
                      <label>Deadline</label>
                      <input
                        type="date"
                        name="dueDate"
                        value={editData.dueDate}
                        onChange={handleEditChange}
                      />
                    </div>

                    <div>
                      <label>Priority</label>
                      <select
                        name="priority"
                        value={editData.priority}
                        onChange={handleEditChange}
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </select>
                    </div>
                  </div>

                  <div className="project-task-form-buttons">
                    <button type="submit">
                      Save Changes
                    </button>

                    <button
                      type="button"
                      onClick={cancelEdit}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="project-task-main">
                    <label>
                      <input
                        type="checkbox"
                        checked={task.status === "Done"}
                        onChange={() => toggleTask(task.id)}
                      />

                      <span
                        className={
                          task.status === "Done" ? "completed" : ""
                        }
                      >
                        {task.title}
                      </span>
                    </label>

                    {task.description && (
                      <p>{task.description}</p>
                    )}

                    <span className="project-task-deadline">
                      Deadline: {formatDate(task.dueDate)}
                    </span>

                    <span
                      className={`project-task-deadline-status ${getDeadlineStatus(
                        task
                      ).toLowerCase().replaceAll(" ", "-")}`}
                    >
                      {getDeadlineStatus(task)}
                    </span>
                  </div>

                  <div className="project-task-controls">
                    <span
                      className={`project-task-priority ${task.priority.toLowerCase()}`}
                    >
                      {task.priority}
                    </span>

                    <select
                      value={task.status}
                      onChange={(event) =>
                        updateTaskStatus(task.id, event.target.value)
                      }
                    >
                      <option value="To Do">To Do</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Done">Done</option>
                    </select>

                    <button onClick={() => startEditing(task)}>
                      Edit
                    </button>

                    <button onClick={() => deleteTask(task.id)}>
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ProjectTasks;
