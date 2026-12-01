
import React, { useEffect, useState } from "react";

const DECKS_STORAGE_KEY = "samar-flashcard-decks";
const TASKS_STORAGE_KEY = "samar-tasks";
const BACKEND_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3001";

function addDays(dateValue, days) {
  const date = new Date(dateValue);
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function getDateKey(dateValue) {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().split("T")[0];
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isDue(card) {
  if (!card.nextReview) return true;
  return getDateKey(card.nextReview) <= getDateKey(new Date());
}

function FlashcardCentre() {
  const [activeTab, setActiveTab] = useState("My Decks");

  const [decks, setDecks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DECKS_STORAGE_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [numberOfCards, setNumberOfCards] = useState(10);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedDeckId, setSelectedDeckId] = useState(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);

  // Review queue can contain cards from multiple decks.
  const [reviewQueue, setReviewQueue] = useState([]);

  // Manage Cards state
  const [selectedManageDeckId, setSelectedManageDeckId] = useState(null);
  const [editingCardIndex, setEditingCardIndex] = useState(null);
  const [editedQuestion, setEditedQuestion] = useState("");
  const [editedAnswer, setEditedAnswer] = useState("");
  const [manageMessage, setManageMessage] = useState("");

  const tabs = ["My Decks", "Review", "Progress", "Manage Cards"];

  const selectedDeck = decks.find(
    (deck) => deck.id === selectedDeckId
  );

  const isGlobalReview = reviewMode && selectedDeckId === "all-due";

  const studyCards = isGlobalReview
    ? reviewQueue
    : selectedDeck
      ? reviewMode
        ? reviewQueue.filter((item) => item.deckId === selectedDeckId)
        : selectedDeck.cards
      : [];

  const currentCard = studyCards[currentCardIndex];

  const currentCardDeck = currentCard
    ? decks.find((deck) => deck.id === currentCard.deckId)
    : selectedDeck;

  const selectedManageDeck =
    decks.find((deck) => deck.id === selectedManageDeckId) ||
    decks[0] ||
    null;

  const dueCards = decks.flatMap((deck) =>
    (deck.cards || [])
      .filter(isDue)
      .map((card) => ({
        ...card,
        deckId: deck.id,
        deckName: deck.name
      }))
  );

  const totalCards = decks.reduce(
    (total, deck) => total + (deck.cards?.length || 0),
    0
  );

  const totalCorrect = decks.reduce(
    (total, deck) =>
      total +
      (deck.cards || []).reduce(
        (sum, card) => sum + (card.correctCount || 0),
        0
      ),
    0
  );

  const totalIncorrect = decks.reduce(
    (total, deck) =>
      total +
      (deck.cards || []).reduce(
        (sum, card) => sum + (card.incorrectCount || 0),
        0
      ),
    0
  );

  const totalAttempts = totalCorrect + totalIncorrect;

  const accuracy =
    totalAttempts > 0
      ? Math.round((totalCorrect / totalAttempts) * 100)
      : 0;

  const saveDecks = (updatedDecks) => {
    setDecks(updatedDecks);
    localStorage.setItem(
      DECKS_STORAGE_KEY,
      JSON.stringify(updatedDecks)
    );
  };

  // Keep one calendar task linked to each non-empty deck.
  useEffect(() => {
    try {
      const savedTasks = JSON.parse(
        localStorage.getItem(TASKS_STORAGE_KEY)
      );

      const columns = Array.isArray(savedTasks)
        ? savedTasks.map((column) => ({
            ...column,
            tasks: Array.isArray(column.tasks)
              ? [...column.tasks]
              : []
          }))
        : [
            { title: "To Do", tasks: [] },
            { title: "In Progress", tasks: [] },
            { title: "Done", tasks: [] }
          ];

      const activeDecks = decks.filter(
        (deck) => deck.cards && deck.cards.length > 0
      );

      const activeDeckIds = activeDecks.map((deck) => deck.id);
      let tasksChanged = false;

      columns.forEach((column) => {
        const originalLength = column.tasks.length;

        column.tasks = column.tasks.filter((task) => {
          if (!task.flashcardDeckId) return true;
          return activeDeckIds.includes(task.flashcardDeckId);
        });

        if (column.tasks.length !== originalLength) {
          tasksChanged = true;
        }
      });

      activeDecks.forEach((deck) => {
        const reviewDates = deck.cards
          .map((card) => card.nextReview)
          .filter(Boolean)
          .map((date) => new Date(date))
          .filter((date) => !Number.isNaN(date.getTime()));

        const earliestReview =
          reviewDates.length > 0
            ? new Date(
                Math.min(
                  ...reviewDates.map((date) => date.getTime())
                )
              )
            : new Date();

        const dueDate = getDateKey(earliestReview);

        let existingTask = null;
        let existingColumn = null;

        columns.forEach((column) => {
          const match = column.tasks.find(
            (task) => task.flashcardDeckId === deck.id
          );

          if (match && !existingTask) {
            existingTask = match;
            existingColumn = column;
          }
        });

        if (existingTask) {
          if (existingTask.dueDate !== dueDate) {
            existingTask.dueDate = dueDate;
            tasksChanged = true;
          }

          if (existingTask.title !== `Active Recall: ${deck.name}`) {
            existingTask.title = `Active Recall: ${deck.name}`;
            tasksChanged = true;
          }

          existingTask.description =
            `Revise ${deck.cards.length} flashcards from the "${deck.name}" deck in Flashcard Centre.`;

          columns.forEach((column) => {
            if (column === existingColumn) return;

            const oldLength = column.tasks.length;

            column.tasks = column.tasks.filter(
              (task) => task.flashcardDeckId !== deck.id
            );

            if (column.tasks.length !== oldLength) {
              tasksChanged = true;
            }
          });
        } else {
          const newTask = {
            id: `flashcard-review-${deck.id}`,
            title: `Active Recall: ${deck.name}`,
            description: `Revise ${deck.cards.length} flashcards from the "${deck.name}" deck in Flashcard Centre.`,
            category: "Learning",
            priority: "Medium",
            dueDate,
            subtasks: [],
            flashcardDeckId: deck.id,
            flashcardReviewTask: true
          };

          const todoColumn = columns.find(
            (column) => column.title === "To Do"
          );

          if (todoColumn) {
            todoColumn.tasks.push(newTask);
          } else {
            columns.push({
              title: "To Do",
              tasks: [newTask]
            });
          }

          tasksChanged = true;
        }
      });

      if (tasksChanged) {
        localStorage.setItem(
          TASKS_STORAGE_KEY,
          JSON.stringify(columns)
        );
      }
    } catch (err) {
      console.error("Could not schedule flashcard reviews:", err);
    }
  }, [decks]);

  // STUDY FUNCTIONS

  const openDeck = (deckId, isReview = false, specificCardId = null) => {
    const deck = decks.find((item) => item.id === deckId);
    if (!deck) return;

    let cardsForSession = isReview
      ? deck.cards.filter(isDue)
      : deck.cards;

    if (specificCardId) {
      cardsForSession = cardsForSession.filter(
        (card) => card.id === specificCardId
      );
    }

    if (cardsForSession.length === 0) {
      setSuccess("There are no cards due for review in this deck.");
      return;
    }

    const queue = cardsForSession.map((card) => ({
      ...card,
      deckId: deck.id,
      deckName: deck.name
    }));

    setReviewQueue(isReview ? queue : []);
    setSelectedDeckId(deckId);
    setCurrentCardIndex(0);
    setShowAnswer(false);
    setReviewMode(isReview);
    setSuccess("");
  };

  const closeDeck = () => {
    setSelectedDeckId(null);
    setCurrentCardIndex(0);
    setShowAnswer(false);
    setReviewMode(false);
    setReviewQueue([]);
  };

  const changeCard = (direction) => {
    if (!studyCards.length) return;

    const nextIndex = currentCardIndex + direction;

    if (nextIndex >= 0 && nextIndex < studyCards.length) {
      setCurrentCardIndex(nextIndex);
      setShowAnswer(false);
    }
  };

  const rateCard = (remembered) => {
    if (!currentCard) return;

    const now = new Date();

    const updatedDecks = decks.map((deck) => {
      if (deck.id !== currentCard.deckId) return deck;

      const updatedCards = deck.cards.map((card) => {
        if (card.id !== currentCard.id) return card;

        const previousCorrect = card.consecutiveCorrect || 0;
        const nextConsecutive = remembered
          ? previousCorrect + 1
          : 0;

        const interval = remembered
          ? nextConsecutive === 1
            ? 2
            : nextConsecutive === 2
              ? 5
              : 10
          : 1;

        return {
          ...card,
          correctCount:
            (card.correctCount || 0) + (remembered ? 1 : 0),
          incorrectCount:
            (card.incorrectCount || 0) + (remembered ? 0 : 1),
          consecutiveCorrect: nextConsecutive,
          lastReviewed: now.toISOString(),
          lastResult: remembered ? "correct" : "incorrect",
          nextReview: addDays(now, interval)
        };
      });

      return { ...deck, cards: updatedCards };
    });

    saveDecks(updatedDecks);
    setShowAnswer(false);

    if (currentCardIndex < studyCards.length - 1) {
      setCurrentCardIndex(currentCardIndex + 1);
    } else {
      closeDeck();
      setActiveTab(reviewMode ? "Review" : "My Decks");
      setSuccess(
        reviewMode
          ? "Daily review completed. All due cards have been reviewed."
          : "Study session completed."
      );
    }
  };

  const startReview = () => {
    if (dueCards.length === 0) return;

    setReviewQueue(dueCards);
    setSelectedDeckId("all-due");
    setCurrentCardIndex(0);
    setShowAnswer(false);
    setReviewMode(true);
    setSuccess("");
  };

  // GENERATE FLASHCARDS

  const handleGenerate = async () => {
    if (!selectedFile) {
      setError("Please select a document first.");
      return;
    }

    setError("");
    setSuccess("");
    setIsGenerating(true);

    try {
      const formData = new FormData();
      formData.append("document", selectedFile);

      const extractResponse = await fetch(
        `${BACKEND_URL}/api/documents/extract`,
        {
          method: "POST",
          body: formData
        }
      );

      const extractData = await extractResponse.json();

      if (!extractResponse.ok) {
        throw new Error(
          extractData.error || "Could not extract document text."
        );
      }

      if (!extractData.text || !extractData.text.trim()) {
        throw new Error(
          "No readable text was found in this document."
        );
      }

      const generateResponse = await fetch(
        `${BACKEND_URL}/api/flashcards/generate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: extractData.text,
            numberOfCards: Number(numberOfCards)
          })
        }
      );

      const generateData = await generateResponse.json();

      if (!generateResponse.ok) {
        throw new Error(
          generateData.error || "Flashcard generation failed."
        );
      }

      if (
        !Array.isArray(generateData.cards) ||
        generateData.cards.length === 0
      ) {
        throw new Error(
          "The AI did not generate any flashcards."
        );
      }

      const firstReviewDate = addDays(new Date(), 1);

      const newDeck = {
        id: `deck-${Date.now()}`,
        name: selectedFile.name.replace(/\.[^/.]+$/, ""),
        sourceFile: selectedFile.name,
        createdAt: new Date().toISOString(),
        cards: generateData.cards.map((card, index) => ({
          ...card,
          id: card.id || `card-${Date.now()}-${index}`,
          nextReview: firstReviewDate,
          correctCount: 0,
          incorrectCount: 0,
          consecutiveCorrect: 0,
          lastReviewed: null,
          lastResult: null
        }))
      };

      saveDecks([newDeck, ...decks]);
      setSelectedFile(null);

      setSuccess(
        `Successfully generated ${generateData.cards.length} flashcards! Your first revision is scheduled for tomorrow.`
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setIsGenerating(false);
    }
  };

  // MANAGE CARDS FUNCTIONS

  const startEditingCard = (card, index) => {
    setEditingCardIndex(index);
    setEditedQuestion(card.question || "");
    setEditedAnswer(card.answer || "");
    setManageMessage("");
  };

  const cancelEditingCard = () => {
    setEditingCardIndex(null);
    setEditedQuestion("");
    setEditedAnswer("");
  };

  const saveEditedCard = () => {
    if (!selectedManageDeck) return;

    if (!editedQuestion.trim() || !editedAnswer.trim()) {
      setManageMessage("Both the question and answer are required.");
      return;
    }

    const updatedDecks = decks.map((deck) => {
      if (deck.id !== selectedManageDeck.id) return deck;

      const updatedCards = deck.cards.map((card, index) => {
        if (index !== editingCardIndex) return card;

        return {
          ...card,
          question: editedQuestion.trim(),
          answer: editedAnswer.trim()
        };
      });

      return { ...deck, cards: updatedCards };
    });

    saveDecks(updatedDecks);
    cancelEditingCard();
    setManageMessage("Flashcard updated successfully.");
  };

  const deleteCard = (index) => {
    if (!selectedManageDeck) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this flashcard? Its review history will also be deleted."
    );

    if (!confirmed) return;

    const updatedDecks = decks.map((deck) => {
      if (deck.id !== selectedManageDeck.id) return deck;

      return {
        ...deck,
        cards: deck.cards.filter(
          (_, cardIndex) => cardIndex !== index
        )
      };
    });

    saveDecks(updatedDecks);

    if (editingCardIndex === index) {
      cancelEditingCard();
    } else if (
      editingCardIndex !== null &&
      editingCardIndex > index
    ) {
      setEditingCardIndex(editingCardIndex - 1);
    }

    setManageMessage("Flashcard deleted successfully.");
  };

  const deleteDeck = () => {
    if (!selectedManageDeck) return;

    const confirmed = window.confirm(
      `Delete the entire "${selectedManageDeck.name}" deck and all its flashcards? This cannot be undone.`
    );

    if (!confirmed) return;

    const updatedDecks = decks.filter(
      (deck) => deck.id !== selectedManageDeck.id
    );

    saveDecks(updatedDecks);
    setSelectedManageDeckId(null);
    cancelEditingCard();

    setManageMessage(
      "Deck deleted. Its linked revision task will also be removed."
    );
  };

  // PAGE

  return (
    <div className="flashcard-page">
      <div className="flashcard-header">
        <div>
          <p className="flashcard-eyebrow">LEARNING WORKSPACE</p>
          <h1>Flashcard Centre</h1>
          <p className="flashcard-subtitle">
            Turn your notes into knowledge that stays.
          </p>
        </div>

        <div className="flashcard-header-stat">
          <span>YOUR LEARNING SPACE</span>
          <strong>Active Recall</strong>
        </div>
      </div>

      {!selectedDeckId && (
        <div className="flashcard-tabs">
          {tabs.map((tab) => (
            <button
              key={tab}
              className={`flashcard-tab ${
                activeTab === tab ? "active" : ""
              }`}
              onClick={() => {
                setActiveTab(tab);
                setManageMessage("");
                setSuccess("");
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      )}

      <div className="flashcard-content">
        {/* STUDY VIEW */}

        {selectedDeckId && currentCard && (
          <section className="flashcard-study-section">
            <button
              className="flashcard-back-button"
              onClick={closeDeck}
            >
              ← Back to {reviewMode ? "Review" : "My Decks"}
            </button>

            <div className="flashcard-study-heading">
              <p className="flashcard-eyebrow">
                {reviewMode ? "DAILY ACTIVE RECALL" : "STUDY DECK"}
              </p>

              <h2>
                {isGlobalReview
                  ? currentCard.deckName
                  : selectedDeck?.name}
              </h2>

              <p>
                Card {currentCardIndex + 1} of {studyCards.length}
                {reviewMode ? " due cards" : ""}
              </p>
            </div>

            <div className="flashcard-progress-track">
              <div
                className="flashcard-progress-fill"
                style={{
                  width: `${
                    ((currentCardIndex + 1) / studyCards.length) * 100
                  }%`
                }}
              />
            </div>

            <div className="flashcard-study-card">
              <span className="flashcard-card-label">
                {showAnswer ? "ANSWER" : "QUESTION"}
              </span>

              <div className="flashcard-card-text">
                {showAnswer ? currentCard.answer : currentCard.question}
              </div>

              {!showAnswer && (
                <button
                  className="flashcard-reveal-button"
                  onClick={() => setShowAnswer(true)}
                >
                  Reveal Answer
                </button>
              )}
            </div>

            {showAnswer && (
              <div className="flashcard-rating-actions">
                <p>How well did you remember?</p>

                <div className="flashcard-study-navigation">
                  <button
                    className="flashcard-nav-button"
                    onClick={() => rateCard(false)}
                  >
                    I forgot
                  </button>

                  <button
                    className="flashcard-nav-button primary"
                    onClick={() => rateCard(true)}
                  >
                    I remembered
                  </button>
                </div>
              </div>
            )}

            {!showAnswer && !reviewMode && (
              <div className="flashcard-study-navigation">
                <button
                  className="flashcard-nav-button"
                  onClick={() => changeCard(-1)}
                  disabled={currentCardIndex === 0}
                >
                  ← Previous
                </button>

                <button
                  className="flashcard-nav-button"
                  onClick={() => changeCard(1)}
                  disabled={currentCardIndex === studyCards.length - 1}
                >
                  Next →
                </button>
              </div>
            )}
          </section>
        )}

        {/* SAFETY: empty study session */}

        {selectedDeckId && !currentCard && (
          <section className="flashcard-section">
            <div className="flashcard-empty-state">
              <h3>No cards available</h3>
              <p>
                There are no cards available in this review session.
              </p>
              <button
                className="flashcard-nav-button"
                onClick={closeDeck}
              >
                Back
              </button>
            </div>
          </section>
        )}

        {/* MY DECKS */}

        {!selectedDeckId && activeTab === "My Decks" && (
          <>
            <section className="flashcard-upload-section">
              <div className="flashcard-section-heading">
                <div>
                  <p className="flashcard-eyebrow">
                    AI-POWERED LEARNING
                  </p>
                  <h2>Create a Flashcard Deck</h2>
                  <p>
                    Upload your study material and let SAMAR turn it
                    into questions and answers.
                  </p>
                </div>
              </div>

              <div className="flashcard-upload-box">
                <div className="flashcard-upload-icon">↑</div>
                <h3>Upload your study material</h3>
                <p>
                  Supported formats: PDF, DOCX and TXT. Maximum size:
                  10 MB.
                </p>

                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={(event) => {
                    setSelectedFile(event.target.files[0] || null);
                    setError("");
                    setSuccess("");
                  }}
                />

                {selectedFile && (
                  <p className="flashcard-selected-file">
                    Selected: {selectedFile.name}
                  </p>
                )}
              </div>

              <div className="flashcard-generation-options">
                <label htmlFor="flashcard-count">
                  Number of flashcards
                </label>

                <select
                  id="flashcard-count"
                  value={numberOfCards}
                  onChange={(event) =>
                    setNumberOfCards(Number(event.target.value))
                  }
                >
                  <option value={5}>5 cards</option>
                  <option value={10}>10 cards</option>
                  <option value={15}>15 cards</option>
                  <option value={20}>20 cards</option>
                  <option value={25}>25 cards</option>
                  <option value={30}>30 cards</option>
                </select>

                <button
                  className="flashcard-generate-button"
                  onClick={handleGenerate}
                  disabled={!selectedFile || isGenerating}
                >
                  {isGenerating
                    ? "Generating flashcards..."
                    : "Generate Flashcards"}
                </button>
              </div>

              {isGenerating && (
                <p className="flashcard-status">
                  SAMAR is reading your document and creating questions.
                  This may take a little while.
                </p>
              )}

              {error && <p className="flashcard-error">{error}</p>}
              {success && <p className="flashcard-success">{success}</p>}
            </section>

            <section className="flashcard-decks-section">
              <div className="flashcard-section-heading">
                <div>
                  <h2>My Decks</h2>
                  <p>Your saved flashcard collections.</p>
                </div>
                <span>{decks.length} decks</span>
              </div>

              {decks.length === 0 ? (
                <div className="flashcard-empty-state">
                  <h3>No decks yet</h3>
                  <p>
                    Upload your first document to create your flashcard
                    collection.
                  </p>
                </div>
              ) : (
                <div className="flashcard-deck-grid">
                  {decks.map((deck) => (
                    <button
                      type="button"
                      className="flashcard-deck-card"
                      key={deck.id}
                      onClick={() => openDeck(deck.id)}
                    >
                      <span className="flashcard-deck-label">
                        STUDY DECK
                      </span>
                      <h3>{deck.name}</h3>
                      <p>{deck.cards.length} flashcards</p>
                      <small>Source: {deck.sourceFile}</small>
                      <span className="flashcard-open-label">
                        Open deck →
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* REVIEW */}

        {!selectedDeckId && activeTab === "Review" && (
          <section className="flashcard-section">
            <div className="flashcard-section-heading">
              <div>
                <h2>Daily Review</h2>
                <p>Cards scheduled for today and earlier.</p>
              </div>
              <span>{dueCards.length} cards due</span>
            </div>

            {success && (
              <p className="flashcard-success">{success}</p>
            )}

            {dueCards.length === 0 ? (
              <div className="flashcard-empty-state">
                <h3>You're all caught up</h3>
                <p>No flashcards are due for revision today.</p>
              </div>
            ) : (
              <>
                <div className="flashcard-empty-state">
                  <h3>{dueCards.length} cards ready</h3>
                  <p>
                    Only cards due today or overdue will be included.
                  </p>
                  <button
                    className="flashcard-generate-button"
                    onClick={startReview}
                  >
                    Start Daily Review
                  </button>
                </div>

                <div className="flashcard-due-list">
                  {dueCards.map((card) => (
                    <div
                      className="flashcard-due-item"
                      key={`${card.deckId}-${card.id}`}
                    >
                      <div>
                        <strong>{card.deckName}</strong>
                        <p>{card.question}</p>
                      </div>

                      <button
                        className="flashcard-nav-button"
                        onClick={() =>
                          openDeck(card.deckId, true, card.id)
                        }
                      >
                        Review
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        )}

        {/* PROGRESS */}

        {!selectedDeckId && activeTab === "Progress" && (
          <section className="flashcard-section">
            <h2>Your Progress</h2>

            <div className="flashcard-progress-stats">
              <div>
                <span>Total cards</span>
                <strong>{totalCards}</strong>
              </div>
              <div>
                <span>Remembered</span>
                <strong>{totalCorrect}</strong>
              </div>
              <div>
                <span>Forgotten</span>
                <strong>{totalIncorrect}</strong>
              </div>
              <div>
                <span>Accuracy</span>
                <strong>{accuracy}%</strong>
              </div>
            </div>
          </section>
        )}

        {/* MANAGE CARDS */}

        {!selectedDeckId && activeTab === "Manage Cards" && (
          <section className="flashcard-section">
            <div className="flashcard-section-heading">
              <div>
                <p className="flashcard-eyebrow">
                  COLLECTION MANAGEMENT
                </p>
                <h2>Manage Cards</h2>
                <p>Edit, organise and remove your flashcards.</p>
              </div>
              <span>{totalCards} total cards</span>
            </div>

            {decks.length === 0 ? (
              <div className="flashcard-empty-state">
                <h3>No decks to manage</h3>
                <p>Create a flashcard deck first.</p>
              </div>
            ) : (
              <>
                <div className="flashcard-manage-toolbar">
                  <label htmlFor="manage-deck-select">
                    Select a deck
                  </label>

                  <select
                    id="manage-deck-select"
                    value={selectedManageDeck?.id || ""}
                    onChange={(event) => {
                      setSelectedManageDeckId(event.target.value);
                      cancelEditingCard();
                      setManageMessage("");
                    }}
                  >
                    {decks.map((deck) => (
                      <option key={deck.id} value={deck.id}>
                        {deck.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedManageDeck && (
                  <>
                    <div className="flashcard-manage-deck-header">
                      <div>
                        <h3>{selectedManageDeck.name}</h3>
                        <p>
                          {selectedManageDeck.cards.length} cards
                          {" · "}
                          {selectedManageDeck.sourceFile || "Manual deck"}
                        </p>
                      </div>

                      <button
                        type="button"
                        className="flashcard-delete-deck-button"
                        onClick={deleteDeck}
                      >
                        Delete Deck
                      </button>
                    </div>

                    {manageMessage && (
                      <p className="flashcard-status">{manageMessage}</p>
                    )}

                    {selectedManageDeck.cards.length === 0 ? (
                      <div className="flashcard-empty-state">
                        <h3>This deck is empty</h3>
                        <p>
                          You can delete this deck or keep it for future
                          flashcards.
                        </p>
                      </div>
                    ) : (
                      <div className="flashcard-manage-list">
                        {selectedManageDeck.cards.map((card, index) => (
                          <div
                            className="flashcard-manage-card"
                            key={`${selectedManageDeck.id}-${card.id || index}`}
                          >
                            {editingCardIndex === index ? (
                              <div className="flashcard-edit-form">
                                <span className="flashcard-deck-label">
                                  EDIT FLASHCARD {index + 1}
                                </span>

                                <label>Question</label>
                                <textarea
                                  value={editedQuestion}
                                  onChange={(event) =>
                                    setEditedQuestion(event.target.value)
                                  }
                                  rows={3}
                                  placeholder="Enter the question"
                                />

                                <label>Answer</label>
                                <textarea
                                  value={editedAnswer}
                                  onChange={(event) =>
                                    setEditedAnswer(event.target.value)
                                  }
                                  rows={3}
                                  placeholder="Enter the answer"
                                />

                                <div className="flashcard-manage-actions">
                                  <button
                                    type="button"
                                    className="flashcard-manage-cancel"
                                    onClick={cancelEditingCard}
                                  >
                                    Cancel
                                  </button>

                                  <button
                                    type="button"
                                    className="flashcard-manage-save"
                                    onClick={saveEditedCard}
                                  >
                                    Save Changes
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flashcard-manage-card-content">
                                  <span className="flashcard-card-label">
                                    CARD {index + 1}
                                  </span>

                                  <h4>{card.question}</h4>

                                  <div className="flashcard-manage-answer">
                                    <span>ANSWER</span>
                                    <p>{card.answer}</p>
                                  </div>

                                  <div className="flashcard-manage-history">
                                    <span>
                                      Remembered: {card.correctCount || 0}
                                    </span>
                                    <span>
                                      Forgotten: {card.incorrectCount || 0}
                                    </span>
                                  </div>
                                </div>

                                <div className="flashcard-manage-actions">
                                  <button
                                    type="button"
                                    className="flashcard-manage-edit"
                                    onClick={() =>
                                      startEditingCard(card, index)
                                    }
                                  >
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    className="flashcard-manage-delete"
                                    onClick={() => deleteCard(index)}
                                  >
                                    Delete
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export default FlashcardCentre;
