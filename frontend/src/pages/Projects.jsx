
import React, { useEffect, useMemo, useState } from "react";
import ProjectTasks from "./ProjectTasks";

function ProjectForm({
  formData,
  handleChange,
  saveProject,
  cancelForm,
  isEditing = false
}) {
  return (
    <form
      className="project-form"
      onSubmit={saveProject}
    >
      <h3>{isEditing ? "Edit Project" : "Create New Project"}</h3>

      <input
        type="text"
        name="name"
        placeholder="Project name"
        value={formData.name}
        onChange={handleChange}
        required
      />

      <textarea
        name="description"
        placeholder="Project description"
        value={formData.description}
        onChange={handleChange}
        rows="3"
      />

      <div className="project-form-grid">
        <label>
          Start Date
          <input
            type="date"
            name="startDate"
            value={formData.startDate}
            onChange={handleChange}
          />
        </label>

        <label>
          Deadline
          <input
            type="date"
            name="deadline"
            value={formData.deadline}
            onChange={handleChange}
          />
        </label>

        <label>
          Status
          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
          >
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
            <option value="On Hold">On Hold</option>
          </select>
        </label>

        <label>
          Progress ({formData.progress}%)
          <input
            type="range"
            name="progress"
            min="0"
            max="100"
            value={formData.progress}
            onChange={handleChange}
          />
        </label>
      </div>

      <div className="project-form-buttons">
        <button type="submit">
          {isEditing ? "Save Changes" : "Create Project"}
        </button>

        <button
          type="button"
          onClick={cancelForm}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function Projects() {
  const [projects, setProjects] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("samar-projects") || "[]"
      );

      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      console.error("Could not load projects:", error);
      return [];
    }
  });

  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [deadlineFilter, setDeadlineFilter] = useState("All");
  const [sortBy, setSortBy] = useState("default");

  const emptyForm = {
    name: "",
    description: "",
    startDate: "",
    deadline: "",
    status: "Not Started",
    progress: 0
  };

  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(
      "samar-projects",
      JSON.stringify(projects)
    );
  }, [projects]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: name === "progress" ? Number(value) : value
    }));
  };

  const openCreateForm = () => {
    setFormData(emptyForm);
    setEditingProject(null);
    setShowForm(true);
  };

  const cancelForm = () => {
    setFormData(emptyForm);
    setEditingProject(null);
    setShowForm(false);
  };

  const saveProject = (event) => {
    event.preventDefault();

    if (!formData.name.trim()) return;

    if (editingProject) {
      setProjects((previous) =>
        previous.map((project) =>
          project.id === editingProject.id
            ? {
                ...project,
                ...formData,
                name: formData.name.trim()
              }
            : project
        )
      );
    } else {
      const newProject = {
        id: Date.now(),
        ...formData,
        name: formData.name.trim(),
        createdAt: new Date().toISOString()
      };

      setProjects((previous) => [...previous, newProject]);
    }

    cancelForm();
  };

  const startEditing = (project) => {
    setEditingProject(project);

    setFormData({
      name: project.name || "",
      description: project.description || "",
      startDate: project.startDate || "",
      deadline: project.deadline || "",
      status: project.status || "Not Started",
      progress: Number(project.progress) || 0
    });

    setShowForm(false);
  };

  const deleteProject = (projectId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmed) return;

    setProjects((previous) =>
      previous.filter((project) => project.id !== projectId)
    );

    if (selectedProject?.id === projectId) {
      setSelectedProject(null);
    }

    if (editingProject?.id === projectId) {
      cancelForm();
    }
  };

  const getDeadlineStatus = (project) => {
    if (project.status === "Completed" || Number(project.progress) === 100) {
      return "Completed";
    }

    if (!project.deadline) return "No Deadline";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const deadline = new Date(`${project.deadline}T00:00:00`);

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

  const filteredProjects = useMemo(() => {
    let result = projects.filter((project) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        (project.name || "").toLowerCase().includes(search) ||
        (project.description || "").toLowerCase().includes(search);

      const matchesStatus =
        statusFilter === "All" ||
        project.status === statusFilter;

      const deadlineStatus = getDeadlineStatus(project);

      const matchesDeadline =
        deadlineFilter === "All" ||
        deadlineStatus === deadlineFilter;

      return matchesSearch && matchesStatus && matchesDeadline;
    });

    if (sortBy === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "progress-high") {
      result.sort(
        (a, b) => Number(b.progress) - Number(a.progress)
      );
    } else if (sortBy === "progress-low") {
      result.sort(
        (a, b) => Number(a.progress) - Number(b.progress)
      );
    } else if (sortBy === "earliest") {
      result.sort((a, b) => {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return a.deadline.localeCompare(b.deadline);
      });
    } else if (sortBy === "latest") {
      result.sort((a, b) => {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return b.deadline.localeCompare(a.deadline);
      });
    }

    return result;
  }, [projects, searchTerm, statusFilter, deadlineFilter, sortBy]);

  const totalProjects = projects.length;

  const averageProgress =
    totalProjects === 0
      ? 0
      : Math.round(
          projects.reduce(
            (total, project) => total + (Number(project.progress) || 0),
            0
          ) / totalProjects
        );

  const notStartedCount = projects.filter(
    (project) => project.status === "Not Started"
  ).length;

  const completedCount = projects.filter(
    (project) =>
      project.status === "Completed" ||
      Number(project.progress) === 100
  ).length;

  const overdueCount = projects.filter(
    (project) => getDeadlineStatus(project) === "Overdue"
  ).length;

  const dueSoonCount = projects.filter(
    (project) => getDeadlineStatus(project) === "Due Soon"
  ).length;

  const onTrackCount = projects.filter(
    (project) => getDeadlineStatus(project) === "On Track"
  ).length;

  if (selectedProject) {
    return (
      <ProjectTasks
        key={selectedProject.id}
        project={selectedProject}
        onBack={() => setSelectedProject(null)}
      />
    );
  }

  return (
    <div className="projects-page">
      <div className="projects-header">
        <div>
          <h2>Projects</h2>
          <p>Organise and track your projects.</p>
        </div>

        <button
          className="add-project-button"
          onClick={openCreateForm}
        >
          + Create Project
        </button>
      </div>

      {showForm && (
        <ProjectForm
          formData={formData}
          handleChange={handleChange}
          saveProject={saveProject}
          cancelForm={cancelForm}
        />
      )}

      <div className="project-analytics">
        <div className="project-analytics-card">
          <span>Total Projects</span>
          <strong>{totalProjects}</strong>
        </div>

        <div className="project-analytics-card">
          <span>Average Progress</span>
          <strong>{averageProgress}%</strong>
        </div>

        <div className="project-analytics-card">
          <span>Not Started</span>
          <strong>{notStartedCount}</strong>
        </div>

        <div className="project-analytics-card">
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </div>

        <div className="project-analytics-card">
          <span>Overdue</span>
          <strong>{overdueCount}</strong>
        </div>

        <div className="project-analytics-card">
          <span>Due Soon</span>
          <strong>{dueSoonCount}</strong>
        </div>

        <div className="project-analytics-card">
          <span>On Track</span>
          <strong>{onTrackCount}</strong>
        </div>
      </div>

      <div className="project-overall-progress">
        <div>
          <strong>Overall Project Progress</strong>
          <span>{averageProgress}%</span>
        </div>

        <div className="project-progress-track">
          <div
            className="project-progress-fill"
            style={{ width: `${averageProgress}%` }}
          />
        </div>
      </div>

      <div className="project-filters">
        <input
          type="text"
          placeholder="Search projects..."
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Not Started">Not Started</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="On Hold">On Hold</option>
        </select>

        <select
          value={deadlineFilter}
          onChange={(event) => setDeadlineFilter(event.target.value)}
        >
          <option value="All">All Deadlines</option>
          <option value="Overdue">Overdue</option>
          <option value="Due Soon">Due Soon</option>
          <option value="On Track">On Track</option>
          <option value="No Deadline">No Deadline</option>
          <option value="Completed">Completed</option>
        </select>

        <select
          value={sortBy}
          onChange={(event) => setSortBy(event.target.value)}
        >
          <option value="default">Default Order</option>
          <option value="name">Name: A–Z</option>
          <option value="progress-high">Progress: High to Low</option>
          <option value="progress-low">Progress: Low to High</option>
          <option value="earliest">Earliest Deadline</option>
          <option value="latest">Latest Deadline</option>
        </select>
      </div>

      <div className="projects-list">
        {filteredProjects.length === 0 ? (
          <div className="no-projects">
            <h3>No projects found</h3>
            <p>Create a project or adjust your search and filters.</p>
          </div>
        ) : (
          filteredProjects.map((project) => (
            <div
              className="project-card"
              key={project.id}
            >
              {editingProject?.id === project.id ? (
                <ProjectForm
                  isEditing={true}
                  formData={formData}
                  handleChange={handleChange}
                  saveProject={saveProject}
                  cancelForm={cancelForm}
                />
              ) : (
                <>
                  <div className="project-card-header">
                    <div>
                      <h3>{project.name}</h3>
                      <p>
                        {project.description || "No description provided."}
                      </p>
                    </div>

                    <span
                      className={`project-status ${(
                        project.status || "Not Started"
                      ).toLowerCase().replaceAll(" ", "-")}`}
                    >
                      {project.status || "Not Started"}
                    </span>
                  </div>

                  <div className="project-card-details">
                    <span>
                      Start: {formatDate(project.startDate)}
                    </span>

                    <span>
                      Deadline: {formatDate(project.deadline)}
                    </span>

                    <span
                      className={`project-deadline-badge ${getDeadlineStatus(
                        project
                      ).toLowerCase().replaceAll(" ", "-")}`}
                    >
                      {getDeadlineStatus(project)}
                    </span>
                  </div>

                  <div className="project-card-progress">
                    <div>
                      <span>Progress</span>
                      <strong>{Number(project.progress) || 0}%</strong>
                    </div>

                    <div className="project-progress-track">
                      <div
                        className="project-progress-fill"
                        style={{
                          width: `${Number(project.progress) || 0}%`
                        }}
                      />
                    </div>
                  </div>

                  <div className="project-card-actions">
                    <button
                      onClick={() => setSelectedProject(project)}
                    >
                      Manage Tasks
                    </button>

                    <button
                      onClick={() => startEditing(project)}
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => deleteProject(project.id)}
                    >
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

export default Projects;
