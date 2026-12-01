
import React, { useEffect, useState } from "react";

const STORAGE_KEY = "samar-notes";
const BACKEND_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3001";

function Notes() {
  const [notes, setNotes] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [selectedNoteId, setSelectedNoteId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFolder, setActiveFolder] = useState("All Notes");

  // AI ASSISTANT STATE
  const [aiInput, setAiInput] = useState("");
  const [aiMessages, setAiMessages] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const selectedNote = notes.find(
    (note) => note.id === selectedNoteId
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  }, [notes]);

  const folders = [
    "All Notes",
    "General",
    "Learning",
    "Research",
    "Projects",
    "Personal",
  ];

  const filteredNotes = notes.filter((note) => {
    const matchesFolder =
      activeFolder === "All Notes" ||
      note.folder === activeFolder;

    const matchesSearch =
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesFolder && matchesSearch;
  });

  function createNote() {
    const newNote = {
      id: Date.now().toString(),
      title: "Untitled Note",
      content: "",
      folder: "General",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setNotes((previous) => [newNote, ...previous]);
    setSelectedNoteId(newNote.id);
    setActiveFolder("All Notes");
    setSearchQuery("");
  }

  function updateNote(field, value) {
    setNotes((previous) =>
      previous.map((note) =>
        note.id === selectedNoteId
          ? {
              ...note,
              [field]: value,
              updatedAt: new Date().toISOString(),
            }
          : note
      )
    );
  }

  function deleteNote(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this note?"
    );

    if (!confirmed) return;

    setNotes((previous) =>
      previous.filter((note) => note.id !== id)
    );

    if (selectedNoteId === id) {
      setSelectedNoteId(null);
      setAiMessages([]);
      setAiError("");
    }
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  // RESET AI CHAT WHEN A DIFFERENT NOTE IS SELECTED
  function selectNote(id) {
    setSelectedNoteId(id);
    setAiMessages([]);
    setAiError("");
  }

  // SEND MESSAGE TO SAMAR AI BACKEND
  async function sendAIMessage(customMessage) {
    const message = (customMessage || aiInput).trim();

    if (!message || aiLoading) return;

    const userMessage = {
      role: "user",
      content: message,
    };

    const updatedMessages = [...aiMessages, userMessage];

    setAiMessages(updatedMessages);
    setAiInput("");
    setAiError("");
    setAiLoading(true);

    const noteContext = selectedNote
      ? `The user is currently studying the following note.

NOTE TITLE: ${selectedNote.title}

NOTE CONTENT:
${selectedNote.content || "This note is currently empty."}

Use this note as the primary source when answering questions about it. If the information is not present in the note, clearly say so. You may provide additional general explanations when requested, but distinguish them from the note's content.`
      : "No specific note has been selected. Answer the user's general study question.";

    const conversation = updatedMessages
      .map((item) => {
        return `${item.role === "user" ? "User" : "Assistant"}: ${item.content}`;
      })
      .join("\n\n");

    const fullPrompt = `${noteContext}

You are SAMAR AI, a helpful academic study assistant.
Explain concepts clearly and structure answers for easy revision.
Use examples where useful.
Be accurate and do not invent information from the user's notes.

CONVERSATION:
${conversation}

Assistant:`;

    try {
      const response = await fetch(
        `${BACKEND_URL}/api/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: fullPrompt,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "AI request failed.");
      }

      if (!data.reply) {
        throw new Error("The AI returned an empty response.");
      }

      setAiMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.reply,
        },
      ]);
    } catch (error) {
      setAiError(
        error.message ||
          "Unable to connect to SAMAR AI. Check whether the backend is running."
      );
    } finally {
      setAiLoading(false);
    }
  }

  function handleAIFormSubmit(event) {
    event.preventDefault();
    sendAIMessage();
  }

  function clearAIChat() {
    setAiMessages([]);
    setAiError("");
    setAiInput("");
  }

  return (
    <div className="notes-page">
      <div className="notes-header">
        <div>
          <p className="notes-eyebrow">YOUR DIGITAL WORKSPACE</p>
          <h1>Notes</h1>
          <p className="notes-subtitle">
            A space for your thoughts, ideas and knowledge.
          </p>
        </div>

        <button
          className="notes-create-button"
          onClick={createNote}
        >
          + New Note
        </button>
      </div>

      <div className="notes-layout">
        {/* SIDEBAR */}

        <aside className="notes-sidebar">
          <div className="notes-search">
            <input
              type="text"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(event) =>
                setSearchQuery(event.target.value)
              }
            />
          </div>

          <div className="notes-folder-heading">
            FOLDERS
          </div>

          <div className="notes-folder-list">
            {folders.map((folder) => (
              <button
                key={folder}
                className={`notes-folder-button ${
                  activeFolder === folder ? "active" : ""
                }`}
                onClick={() => {
                  setActiveFolder(folder);
                  setSelectedNoteId(null);
                  setAiMessages([]);
                  setAiError("");
                }}
              >
                <span>{folder}</span>

                <span className="notes-folder-count">
                  {folder === "All Notes"
                    ? notes.length
                    : notes.filter(
                        (note) => note.folder === folder
                      ).length}
                </span>
              </button>
            ))}
          </div>

          <div className="notes-sidebar-footer">
            {notes.length} {notes.length === 1 ? "note" : "notes"} saved
          </div>
        </aside>

        {/* NOTE LIST */}

        <section className="notes-list-section">
          <div className="notes-list-heading">
            <h2>{activeFolder}</h2>
            <span>{filteredNotes.length} notes</span>
          </div>

          <div className="notes-list">
            {filteredNotes.length === 0 ? (
              <div className="notes-empty-list">
                <h3>No notes yet</h3>
                <p>Create a note to get started.</p>
              </div>
            ) : (
              filteredNotes.map((note) => (
                <button
                  key={note.id}
                  className={`notes-list-item ${
                    selectedNoteId === note.id ? "selected" : ""
                  }`}
                  onClick={() => selectNote(note.id)}
                >
                  <div className="notes-list-item-top">
                    <h3>{note.title || "Untitled Note"}</h3>
                    <span>{formatDate(note.updatedAt)}</span>
                  </div>

                  <p>
                    {note.content.trim()
                      ? note.content.slice(0, 90)
                      : "No additional text"}
                  </p>

                  <span className="notes-item-folder">
                    {note.folder}
                  </span>
                </button>
              ))
            )}
          </div>
        </section>

        {/* NOTE EDITOR */}

        <section className="notes-editor">
          {selectedNote ? (
            <>
              <div className="notes-editor-toolbar">
                <span>NOTE EDITOR</span>

                <button
                  className="notes-delete-button"
                  onClick={() => deleteNote(selectedNote.id)}
                >
                  Delete Note
                </button>
              </div>

              <input
                className="notes-title-input"
                type="text"
                placeholder="Note title"
                value={selectedNote.title}
                onChange={(event) =>
                  updateNote("title", event.target.value)
                }
              />

              <div className="notes-editor-meta">
                <select
                  value={selectedNote.folder}
                  onChange={(event) =>
                    updateNote("folder", event.target.value)
                  }
                >
                  {folders
                    .filter((folder) => folder !== "All Notes")
                    .map((folder) => (
                      <option key={folder} value={folder}>
                        {folder}
                      </option>
                    ))}
                </select>

                <span>
                  Last edited {formatDate(selectedNote.updatedAt)}
                </span>
              </div>

              <textarea
                className="notes-content-input"
                placeholder="Start writing your thoughts..."
                value={selectedNote.content}
                onChange={(event) =>
                  updateNote("content", event.target.value)
                }
              />

              <div className="notes-editor-footer">
                <span>Changes are saved automatically</span>
                <span>{selectedNote.content.length} characters</span>
              </div>
            </>
          ) : (
            <div className="notes-editor-empty">
              <h2>Select a note</h2>
              <p>
                Choose a note from the list or create a new one.
              </p>

              <button
                className="notes-create-button"
                onClick={createNote}
              >
                + Create a Note
              </button>
            </div>
          )}
        </section>
      </div>

      {/* SAMAR AI ASSISTANT */}

      <section className="notes-ai-section">
        <div className="notes-ai-header">
          <div>
            <p className="notes-eyebrow">YOUR PERSONAL STUDY ASSISTANT</p>
            <h2>SAMAR AI</h2>
            <p>
              Ask questions, understand concepts and study smarter.
            </p>
          </div>

          <div className="notes-ai-status">
            <span className="notes-ai-status-dot"></span>
            AI Connected
          </div>
        </div>

        <div className="notes-ai-context">
          <span>Current context:</span>
          <strong>
            {selectedNote
              ? selectedNote.title || "Untitled Note"
              : "General study assistant"}
          </strong>
        </div>

        <div className="notes-ai-quick-actions">
          <button
            type="button"
            disabled={aiLoading || !selectedNote?.content.trim()}
            onClick={() =>
              sendAIMessage(
                "Create a clear, structured and detailed summary of my selected note. Include the important concepts, definitions and key takeaways."
              )
            }
          >
            Summarise note
          </button>

          <button
            type="button"
            disabled={aiLoading || !selectedNote?.content.trim()}
            onClick={() =>
              sendAIMessage(
                "Explain the difficult concepts in my selected note in simple terms, with examples."
              )
            }
          >
            Explain concepts
          </button>

          <button
            type="button"
            disabled={aiLoading || !selectedNote?.content.trim()}
            onClick={() =>
              sendAIMessage(
                "Generate 10 useful practice questions based on my selected note. Include a mixture of MCQs and short-answer questions. Put the answer key at the end."
              )
            }
          >
            Generate questions
          </button>
        </div>

        <div className="notes-ai-chat">
          {aiMessages.length === 0 && !aiLoading ? (
            <div className="notes-ai-welcome">
              <h3>What would you like to learn today?</h3>
              <p>
                {selectedNote
                  ? "Ask SAMAR AI anything about your selected note."
                  : "Ask a general academic question or select a note to study its contents."}
              </p>
            </div>
          ) : (
            <div className="notes-ai-messages">
              {aiMessages.map((message, index) => (
                <div
                  key={index}
                  className={`notes-ai-message ${
                    message.role === "user"
                      ? "user-message"
                      : "assistant-message"
                  }`}
                >
                  <span>
                    {message.role === "user" ? "YOU" : "SAMAR AI"}
                  </span>

                  <div>{message.content}</div>
                </div>
              ))}

              {aiLoading && (
                <div className="notes-ai-loading">
                  SAMAR AI is thinking...
                </div>
              )}

              <div
                ref={(element) => {
                  if (element) {
                    element.scrollIntoView({ behavior: "smooth" });
                  }
                }}
              />
            </div>
          )}
        </div>

        {aiError && (
          <div className="notes-ai-error">
            {aiError}
          </div>
        )}

        <form
          className="notes-ai-input-area"
          onSubmit={handleAIFormSubmit}
        >
          <textarea
            value={aiInput}
            onChange={(event) => setAiInput(event.target.value)}
            placeholder="Ask SAMAR AI anything..."
            rows={2}
            disabled={aiLoading}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey
              ) {
                event.preventDefault();
                handleAIFormSubmit(event);
              }
            }}
          />

          <button
            type="submit"
            disabled={aiLoading || !aiInput.trim()}
          >
            {aiLoading ? "Thinking..." : "Ask AI"}
          </button>
        </form>

        <div className="notes-ai-footer">
          Powered by SAMAR AI backend
          <button type="button" onClick={clearAIChat}>
            Clear conversation
          </button>
        </div>
      </section>
    </div>
  );
}

export default Notes;
