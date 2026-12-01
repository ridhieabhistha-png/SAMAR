
import React, { useState, useEffect } from "react";

function CalendarSettings() {
  const [settings, setSettings] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("samar-calendar-settings") ||
          "null"
      ) || {
        workingDays: [1, 2, 3, 4, 5],
        startTime: "09:00",
        endTime: "17:00",
        unavailableStart: "22:00",
        unavailableEnd: "07:00"
      };
    } catch {
      return {
        workingDays: [1, 2, 3, 4, 5],
        startTime: "09:00",
        endTime: "17:00",
        unavailableStart: "22:00",
        unavailableEnd: "07:00"
      };
    }
  });

  const [saved, setSaved] = useState(false);

  const days = [
    { id: 0, name: "Sunday" },
    { id: 1, name: "Monday" },
    { id: 2, name: "Tuesday" },
    { id: 3, name: "Wednesday" },
    { id: 4, name: "Thursday" },
    { id: 5, name: "Friday" },
    { id: 6, name: "Saturday" }
  ];

  useEffect(() => {
    localStorage.setItem(
      "samar-calendar-settings",
      JSON.stringify(settings)
    );
  }, [settings]);

  function updateSetting(field, value) {
    setSettings((previous) => ({
      ...previous,
      [field]: value
    }));
    setSaved(false);
  }

  function toggleDay(dayId) {
    setSettings((previous) => {
      const selected = previous.workingDays.includes(dayId);

      return {
        ...previous,
        workingDays: selected
          ? previous.workingDays.filter((day) => day !== dayId)
          : [...previous.workingDays, dayId].sort()
      };
    });

    setSaved(false);
  }

  function handleSave(event) {
    event.preventDefault();

    if (settings.startTime >= settings.endTime) {
      alert("Working hours must have an end time after the start time.");
      return;
    }

    if (settings.workingDays.length === 0) {
      alert("Select at least one working day.");
      return;
    }

    localStorage.setItem(
      "samar-calendar-settings",
      JSON.stringify(settings)
    );

    setSaved(true);
  }

  return (
    <section className="calendar-settings">
      <div className="calendar-settings-header">
        <div>
          <h2>Calendar Settings</h2>
          <p>Set your regular schedule and unavailable hours.</p>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <div className="calendar-settings-section">
          <h3>Working Days</h3>
          <p>Select the days you usually study or work.</p>

          <div className="calendar-working-days">
            {days.map((day) => (
              <label
                key={day.id}
                className={`calendar-working-day ${
                  settings.workingDays.includes(day.id)
                    ? "selected"
                    : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={settings.workingDays.includes(day.id)}
                  onChange={() => toggleDay(day.id)}
                />
                <span>{day.name}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="calendar-settings-section">
          <h3>Working Hours</h3>
          <p>Set your usual daily working or study schedule.</p>

          <div className="calendar-settings-fields">
            <label>
              Start Time
              <input
                type="time"
                value={settings.startTime}
                onChange={(event) =>
                  updateSetting("startTime", event.target.value)
                }
              />
            </label>

            <label>
              End Time
              <input
                type="time"
                value={settings.endTime}
                onChange={(event) =>
                  updateSetting("endTime", event.target.value)
                }
              />
            </label>
          </div>
        </div>

        <div className="calendar-settings-section">
          <h3>Unavailable Hours</h3>
          <p>Set the hours when you generally do not want to schedule events.</p>

          <div className="calendar-settings-fields">
            <label>
              Unavailable From
              <input
                type="time"
                value={settings.unavailableStart}
                onChange={(event) =>
                  updateSetting("unavailableStart", event.target.value)
                }
              />
            </label>

            <label>
              Unavailable Until
              <input
                type="time"
                value={settings.unavailableEnd}
                onChange={(event) =>
                  updateSetting("unavailableEnd", event.target.value)
                }
              />
            </label>
          </div>
        </div>

        <button type="submit" className="calendar-settings-save">
          Save Settings
        </button>

        {saved && (
          <p className="calendar-settings-success">
            Settings saved successfully.
          </p>
        )}
      </form>
    </section>
  );
}

export default CalendarSettings;