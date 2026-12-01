
import React, { useState, useEffect, useRef } from "react";
import useLinkedDeadlines from "../hooks/useLinkedDeadlines";

function Calendar() {
  const linkedDeadlines = useLinkedDeadlines();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(
    formatLocalDate(new Date())
  );
  const [view, setView] = useState("Month");
  const [searchQuery, setSearchQuery] = useState("");
  const [dragOverDate, setDragOverDate] = useState("");

  const [events, setEvents] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("samar-calendar-events") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [overrides, setOverrides] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("samar-calendar-overrides") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [calendarSettings] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("samar-calendar-settings") || "null"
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

  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  const [notificationPermission, setNotificationPermission] =
    useState(() => {
      if (!("Notification" in window)) return "unsupported";
      return Notification.permission;
    });

  const formRef = useRef(null);
  const storageWarningShown = useRef(false);
  const firedReminders = useRef(new Set());
  const draggedEventRef = useRef(null);

  const eventColors = [
    { name: "Blue", value: "#0F4C81" },
    { name: "Golden", value: "#DAA520" },
    { name: "Green", value: "#548B68" },
    { name: "Red", value: "#B85450" },
    { name: "Purple", value: "#8064A2" },
    { name: "Pink", value: "#C47791" },
    { name: "Teal", value: "#438F91" },
    { name: "Grey", value: "#777777" }
  ];

  const reminderOptions = [
    { value: "none", label: "No reminder" },
    { value: "0", label: "At event time" },
    { value: "5", label: "5 minutes before" },
    { value: "10", label: "10 minutes before" },
    { value: "15", label: "15 minutes before" },
    { value: "30", label: "30 minutes before" },
    { value: "60", label: "1 hour before" },
    { value: "1440", label: "1 day before" }
  ];

  const [formData, setFormData] = useState({
    title: "",
    date: "",
    time: "",
    endTime: "",
    category: "Personal",
    color: "#0F4C81",
    description: "",
    location: "",
    allDay: false,
    recurrenceFrequency: "None",
    recurrenceInterval: 1,
    recurrenceEndType: "never",
    recurrenceEndDate: "",
    recurrenceCount: 10,
    attachments: [],
    reminderMinutes: "none"
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        "samar-calendar-events",
        JSON.stringify(events)
      );
    } catch (error) {
      console.error("Could not save calendar events:", error);

      if (!storageWarningShown.current) {
        storageWarningShown.current = true;
        alert(
          "Browser storage is full. Your latest changes may not be saved after refreshing. Remove some attachments or use smaller files."
        );
      }
    }
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "samar-calendar-overrides",
        JSON.stringify(overrides)
      );
    } catch (error) {
      console.error("Could not save calendar overrides:", error);

      if (!storageWarningShown.current) {
        storageWarningShown.current = true;
        alert(
          "Browser storage is full. Your latest changes may not be saved after refreshing. Remove some attachments or use smaller files."
        );
      }
    }
  }, [overrides]);

  // Load previously sent reminder IDs.
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("samar-calendar-fired-reminders") || "[]"
      );

      firedReminders.current = new Set(saved);
    } catch {
      firedReminders.current = new Set();
    }
  }, []);

  // Automatically scroll to the editing form.
  useEffect(() => {
    if (showForm && editingEvent) {
      requestAnimationFrame(() => {
        formRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      });
    }
  }, [showForm, editingEvent]);

  // Request notification permission.
  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      alert("This browser does not support notifications.");
      setNotificationPermission("unsupported");
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);

      if (permission === "granted") {
        alert("Browser notifications have been enabled.");
      } else if (permission === "denied") {
        alert(
          "Notifications were blocked. Change the permission in your browser's site settings to enable them."
        );
      }
    } catch (error) {
      console.error("Notification permission error:", error);
      alert("Could not request notification permission.");
    }
  };

  const monthNames = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December"
  ];

  const weekdays = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday"
  ];

  function formatLocalDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  const parseDate = (dateString) => {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
  };

  const getDefaultColor = (category) => {
    const colors = {
      Personal: "#8064A2",
      Academic: "#0F4C81",
      Work: "#438F91",
      Health: "#548B68",
      Other: "#777777"
    };

    return colors[category] || "#0F4C81";
  };

  const todayString = formatLocalDate(new Date());

  const formatDate = (dateString) => {
    return parseDate(dateString).toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  };

  const getDaysDifference = (first, second) => {
    const a = Date.UTC(
      first.getFullYear(),
      first.getMonth(),
      first.getDate()
    );

    const b = Date.UTC(
      second.getFullYear(),
      second.getMonth(),
      second.getDate()
    );

    return Math.round((b - a) / 86400000);
  };

  const getDaysInMonth = (year, month) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getOccurrenceIndex = (event, targetDate) => {
    const start = parseDate(event.date);
    const target = parseDate(targetDate);
    const recurrence = event.recurrence;

    if (!recurrence) return -1;

    const interval = Math.max(1, Number(recurrence.interval) || 1);

    if (target < start) return -1;

    const dayDifference = getDaysDifference(start, target);

    if (recurrence.frequency === "Daily") {
      if (dayDifference % interval !== 0) return -1;
      return dayDifference / interval;
    }

    if (recurrence.frequency === "Weekly") {
      if (start.getDay() !== target.getDay()) return -1;

      const weekDifference = Math.floor(dayDifference / 7);

      if (weekDifference % interval !== 0) return -1;

      return weekDifference / interval;
    }

    if (recurrence.frequency === "Monthly") {
      const monthDifference =
        (target.getFullYear() - start.getFullYear()) * 12 +
        target.getMonth() -
        start.getMonth();

      if (monthDifference % interval !== 0) return -1;

      const expectedDay = Math.min(
        start.getDate(),
        getDaysInMonth(target.getFullYear(), target.getMonth())
      );

      if (target.getDate() !== expectedDay) return -1;

      return monthDifference / interval;
    }

    if (recurrence.frequency === "Yearly") {
      const yearDifference = target.getFullYear() - start.getFullYear();

      if (yearDifference % interval !== 0) return -1;

      if (target.getMonth() !== start.getMonth()) return -1;

      const expectedDay = Math.min(
        start.getDate(),
        getDaysInMonth(target.getFullYear(), target.getMonth())
      );

      if (target.getDate() !== expectedDay) return -1;

      return yearDifference / interval;
    }

    return -1;
  };

  const eventOccursOnDate = (event, dateString) => {
    if (!event.recurrence) {
      return event.date === dateString;
    }

    const index = getOccurrenceIndex(event, dateString);

    if (index < 0) return false;

    const recurrence = event.recurrence;

    if (
      recurrence.endType === "date" &&
      recurrence.endDate &&
      dateString > recurrence.endDate
    ) {
      return false;
    }

    if (
      recurrence.endType === "count" &&
      index >= Number(recurrence.count)
    ) {
      return false;
    }

    return true;
  };

  const timeToMinutes = (time) => {
    if (!time || !/^\d{2}:\d{2}$/.test(time)) return null;

    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const isWorkingDay = (dateString) => {
    const day = parseDate(dateString).getDay();
    return calendarSettings.workingDays.includes(day);
  };

  const isOutsideWorkingHours = (event) => {
    const eventDate = event.date || event.occurrenceDate;
    if (!eventDate) return false;
    if (!isWorkingDay(eventDate)) return true;
    if (event.allDay) return false;

    const start = timeToMinutes(event.time);
    const end = timeToMinutes(event.endTime) ?? start;

    if (start === null) return false;

    const workStart = timeToMinutes(calendarSettings.startTime) ?? 540;
    const workEnd = timeToMinutes(calendarSettings.endTime) ?? 1020;

    return start < workStart || end > workEnd;
  };

  const isDuringUnavailableHours = (event) => {
    if (event.allDay || !event.time) return false;

    const start = timeToMinutes(event.time);
    const end = timeToMinutes(event.endTime) ?? start;

    const unavailableStart =
      timeToMinutes(calendarSettings.unavailableStart) ?? 1320;
    const unavailableEnd =
      timeToMinutes(calendarSettings.unavailableEnd) ?? 420;

    if (start === null) return false;

    if (unavailableStart > unavailableEnd) {
      return end > unavailableStart || start < unavailableEnd;
    }

    return start < unavailableEnd && end > unavailableStart;
  };

  const getScheduleDescription = (dateString) => {
    if (!isWorkingDay(dateString)) {
      return "Non-working day";
    }

    return `Working hours: ${calendarSettings.startTime}–${calendarSettings.endTime}`;
  };

  const getEventsForDate = (dateString) => {
    const dayEvents = [];

    events.forEach((event) => {
      if (!eventOccursOnDate(event, dateString)) return;

      if (
        event.excludedDates &&
        event.excludedDates.includes(dateString)
      ) {
        return;
      }

      dayEvents.push({
        ...event,
        color: event.color || getDefaultColor(event.category),
        attachments: event.attachments || [],
        reminderMinutes: event.reminderMinutes ?? "none",
        id: event.recurrence
          ? `${event.id}_${dateString}`
          : event.id,
        masterId: event.recurrence ? event.id : null,
        occurrenceDate: event.recurrence ? dateString : null,
        isRecurringOccurrence: Boolean(event.recurrence)
      });
    });

    overrides
      .filter((item) => item.date === dateString)
      .forEach((item) => {
        dayEvents.push({
          ...item,
          color: item.color || getDefaultColor(item.category),
          attachments: item.attachments || [],
          reminderMinutes: item.reminderMinutes ?? "none",
          id: item.id,
          masterId: item.masterId,
          occurrenceDate: item.occurrenceDate,
          isRecurringOccurrence: true,
          isOverride: true
        });
      });

    // Add deadlines linked from Tasks and Projects.
    linkedDeadlines
      .filter((item) => item.date === dateString)
      .forEach((item) => {
        dayEvents.push(item);
      });

    return dayEvents.sort((a, b) =>
      (a.time || "").localeCompare(b.time || "")
    );
  };

  const hasSchedulingConflict = (newEvent) => {
    const newStart = timeToMinutes(newEvent.time);
    const newEnd =
      timeToMinutes(newEvent.endTime) ??
      (newStart === null ? null : newStart + 60);

    return getEventsForDate(newEvent.date).some((existingEvent) => {
      // Linked deadlines are informational and do not block scheduling.
      if (existingEvent.isLinkedDeadline) return false;

      if (
        editingEvent &&
        (
          existingEvent.id === editingEvent.id ||
          existingEvent.masterId === editingEvent.id ||
          (editingEvent.masterId &&
            existingEvent.masterId === editingEvent.masterId)
        )
      ) {
        return false;
      }

      if (newEvent.allDay || existingEvent.allDay) return true;

      const existingStart = timeToMinutes(existingEvent.time);
      const existingEnd =
        timeToMinutes(existingEvent.endTime) ??
        (existingStart === null ? null : existingStart + 60);

      if (
        newStart === null ||
        newEnd === null ||
        existingStart === null ||
        existingEnd === null
      ) {
        return false;
      }

      return newStart < existingEnd && newEnd > existingStart;
    });
  };

  const getCalendarSearchResults = () => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return [];

    const searchableEvents = [
      ...events.map((event) => ({
        ...event,
        searchDate: event.date,
        searchType: event.recurrence ? "Recurring event" : "Event"
      })),
      ...overrides.map((event) => ({
        ...event,
        searchDate: event.date || event.occurrenceDate,
        searchType: "Edited occurrence"
      })),
      ...linkedDeadlines.map((event) => ({
        ...event,
        searchDate: event.date,
        searchType: event.linkedType
      }))
    ];

    return searchableEvents
      .filter((event) => {
        const searchableText = [
          event.title,
          event.description,
          event.location,
          event.category
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return searchableText.includes(query);
      })
      .sort((a, b) => {
        const dateComparison = (a.searchDate || "").localeCompare(
          b.searchDate || ""
        );

        if (dateComparison !== 0) return dateComparison;
        return (a.time || "").localeCompare(b.time || "");
      });
  };

  const openSearchResult = (event) => {
    const targetDate = event.searchDate || event.date || event.occurrenceDate;
    if (!targetDate) return;

    setSelectedDate(targetDate);
    setCurrentDate(parseDate(targetDate));
    setView("Day");
  };

  // Convert an event's date and time into a local JavaScript date.
  const getEventDateTime = (event) => {
    const date = parseDate(event.date || event.occurrenceDate);

    if (event.allDay) {
      date.setHours(9, 0, 0, 0);
      return date;
    }

    if (!event.time) return null;

    const [hours, minutes] = event.time.split(":").map(Number);

    date.setHours(hours, minutes, 0, 0);

    return date;
  };

  // Check today's events for reminders.
  useEffect(() => {
    if (notificationPermission !== "granted") return;

    const checkReminders = () => {
      const now = new Date();
      const dateString = formatLocalDate(now);
      const todaysEvents = getEventsForDate(dateString);

      todaysEvents.forEach((event) => {
        if (
          event.reminderMinutes === undefined ||
          event.reminderMinutes === null ||
          event.reminderMinutes === "none"
        ) {
          return;
        }

        const eventDateTime = getEventDateTime(event);

        if (!eventDateTime) return;

        const reminderMinutes = Number(event.reminderMinutes);

        if (!Number.isFinite(reminderMinutes)) return;

        const reminderTime = new Date(
          eventDateTime.getTime() - reminderMinutes * 60000
        );

        const reminderKey =
          `${event.masterId || event.id}_${dateString}_${reminderMinutes}`;

        const alreadySent = firedReminders.current.has(reminderKey);

        const reminderIsDue =
          now >= reminderTime &&
          now <= new Date(eventDateTime.getTime() + 60000);

        if (alreadySent || !reminderIsDue) return;

        const reminderLabel =
          reminderMinutes === 0
            ? "It's time for your event."
            : reminderMinutes === 1440
              ? "Your event starts in 1 day."
              : reminderMinutes >= 60
                ? `Your event starts in ${reminderMinutes / 60} hour(s).`
                : `Your event starts in ${reminderMinutes} minute(s).`;

        try {
          const notification = new Notification(event.title, {
            body: `${reminderLabel}\n${event.allDay ? "All day" : event.time || ""}${event.location ? ` · ${event.location}` : ""}`,
            tag: reminderKey
          });

          notification.onclick = () => {
            window.focus();
            setSelectedDate(dateString);
            setCurrentDate(parseDate(dateString));
            notification.close();
          };

          firedReminders.current.add(reminderKey);

          localStorage.setItem(
            "samar-calendar-fired-reminders",
            JSON.stringify([...firedReminders.current])
          );
        } catch (error) {
          console.error("Could not send reminder:", error);
        }
      });
    };

    checkReminders();

    const intervalId = setInterval(checkReminders, 15000);

    return () => clearInterval(intervalId);
  }, [events, overrides, linkedDeadlines, notificationPermission]);

  // Export calendar events as a standard iCalendar (.ics) file.
  const exportCalendar = () => {
    const escapeICS = (value = "") =>
      String(value)
        .replace(/\\/g, "\\\\")
        .replace(/\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;");

    const toICSDate = (dateString) =>
      String(dateString || "").replace(/-/g, "");

    const toICSTime = (dateString, timeString) =>
      `${toICSDate(dateString)}T${String(timeString || "0000").replace(":", "")}00`;

    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SAMAR//Calendar//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH"
    ];

    const addEvent = (event, recurrenceMaster = false) => {
      if (!event.date) return;

      lines.push("BEGIN:VEVENT");
      lines.push(`UID:${escapeICS(event.id)}@samar`);
      lines.push(`DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`);
      lines.push(`SUMMARY:${escapeICS(event.title || "Untitled event")}`);

      if (event.allDay) {
        const nextDay = parseDate(event.date);
        nextDay.setDate(nextDay.getDate() + 1);
        lines.push(`DTSTART;VALUE=DATE:${toICSDate(event.date)}`);
        lines.push(`DTEND;VALUE=DATE:${toICSDate(formatLocalDate(nextDay))}`);
      } else {
        lines.push(`DTSTART:${toICSTime(event.date, event.time)}`);
        if (event.endTime) {
          lines.push(`DTEND:${toICSTime(event.date, event.endTime)}`);
        }
      }

      if (event.description) lines.push(`DESCRIPTION:${escapeICS(event.description)}`);
      if (event.location) lines.push(`LOCATION:${escapeICS(event.location)}`);
      if (event.category) lines.push(`CATEGORIES:${escapeICS(event.category)}`);

      if (recurrenceMaster && event.recurrence) {
        const frequencyMap = {
          Daily: "DAILY",
          Weekly: "WEEKLY",
          Monthly: "MONTHLY",
          Yearly: "YEARLY"
        };
        const frequency = frequencyMap[event.recurrence.frequency];

        if (frequency) {
          let rule = `FREQ=${frequency};INTERVAL=${Math.max(1, Number(event.recurrence.interval) || 1)}`;

          if (event.recurrence.endType === "count") {
            rule += `;COUNT=${Math.max(1, Number(event.recurrence.count) || 1)}`;
          } else if (
            event.recurrence.endType === "date" &&
            event.recurrence.endDate
          ) {
            rule += `;UNTIL=${toICSDate(event.recurrence.endDate)}T235959`;
          }

          lines.push(`RRULE:${rule}`);
        }

        if (event.excludedDates?.length) {
          lines.push(`EXDATE;VALUE=DATE:${event.excludedDates.map(toICSDate).join(",")}`);
        }
      }

      if (
        event.reminderMinutes !== undefined &&
        event.reminderMinutes !== "none"
      ) {
        const minutes = Number(event.reminderMinutes);

        if (Number.isFinite(minutes) && minutes >= 0) {
          lines.push("BEGIN:VALARM");
          lines.push("ACTION:DISPLAY");
          lines.push(`DESCRIPTION:${escapeICS(event.title || "SAMAR event")}`);
          lines.push(`TRIGGER:${minutes === 0 ? "PT0M" : `-PT${minutes}M`}`);
          lines.push("END:VALARM");
        }
      }

      lines.push("END:VEVENT");
    };

    events.forEach((event) => addEvent(event, true));

    overrides.forEach((event) =>
      addEvent({
        ...event,
        date: event.date || event.occurrenceDate
      }, false)
    );

    // Include deadlines linked from Tasks and Projects in the export.
    linkedDeadlines.forEach((event) => addEvent(event, false));

    lines.push("END:VCALENDAR");

    const calendarFile = new Blob([lines.join("\r\n") + "\r\n"], {
      type: "text/calendar;charset=utf-8"
    });

    const downloadUrl = URL.createObjectURL(calendarFile);
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = `samar-calendar-${formatLocalDate(new Date())}.ics`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(downloadUrl);
  };

  const openAddForm = (date = selectedDate) => {
    setEditingEvent(null);

    setFormData({
      title: "",
      date,
      time: "",
      endTime: "",
      category: "Personal",
      color: "#8064A2",
      description: "",
      location: "",
      allDay: false,
      recurrenceFrequency: "None",
      recurrenceInterval: 1,
      recurrenceEndType: "never",
      recurrenceEndDate: "",
      recurrenceCount: 10,
      attachments: [],
      reminderMinutes: "none"
    });

    setShowForm(true);
  };

  const openEditForm = (event) => {
    // Linked deadlines must be edited in their original section.
    if (event.isLinkedDeadline) return;

    let scope = "series";

    if (event.isRecurringOccurrence) {
      scope = window.confirm(
        "Choose OK to edit only this occurrence.\n\nChoose Cancel to edit the entire series."
      )
        ? "occurrence"
        : "series";
    }

    const master = event.isRecurringOccurrence
      ? events.find((item) => item.id === event.masterId)
      : event;

    setEditingEvent({
      id: event.id,
      masterId: event.masterId || null,
      occurrenceDate: event.occurrenceDate || null,
      scope,
      isOverride: event.isOverride || false
    });

    const recurrence = master?.recurrence;

    setFormData({
      title: event.title || "",
      date: scope === "occurrence"
        ? event.date || event.occurrenceDate
        : event.date || "",
      time: event.time || "",
      endTime: event.endTime || "",
      category: event.category || "Personal",
      color: event.color || getDefaultColor(event.category),
      description: event.description || "",
      location: event.location || "",
      allDay: event.allDay || false,
      recurrenceFrequency: recurrence?.frequency || "None",
      recurrenceInterval: recurrence?.interval || 1,
      recurrenceEndType: recurrence?.endType || "never",
      recurrenceEndDate: recurrence?.endDate || "",
      recurrenceCount: recurrence?.count || 10,
      attachments: event.attachments || [],
      reminderMinutes: event.reminderMinutes ?? "none"
    });

    setShowForm(true);
  };

  const readFileAsDataURL = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read file."));

      reader.readAsDataURL(file);
    });
  };

  const handleAttachmentUpload = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);

    if (selectedFiles.length === 0) return;

    const currentAttachments = formData.attachments || [];
    const availableSlots = 5 - currentAttachments.length;

    if (availableSlots <= 0) {
      alert("You can attach a maximum of 5 files to one event.");
      e.target.value = "";
      return;
    }

    const filesToUpload = selectedFiles.slice(0, availableSlots);

    if (selectedFiles.length > availableSlots) {
      alert(
        "Only the first " + availableSlots +
        " file(s) will be added. Maximum 5 attachments per event."
      );
    }

    const maxSize = 500 * 1024;

    const validFiles = filesToUpload.filter((file) => {
      if (file.size > maxSize) {
        alert(
          `"${file.name}" is larger than 500 KB and was not added.`
        );
        return false;
      }

      return true;
    });

    try {
      const newAttachments = await Promise.all(
        validFiles.map(async (file) => {
          const dataUrl = await readFileAsDataURL(file);

          return {
            id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
            name: file.name,
            type: file.type || "application/octet-stream",
            size: file.size,
            dataUrl
          };
        })
      );

      setFormData((previous) => ({
        ...previous,
        attachments: [
          ...(previous.attachments || []),
          ...newAttachments
        ]
      }));
    } catch (error) {
      console.error("Attachment upload failed:", error);
      alert("One or more files could not be uploaded.");
    }

    e.target.value = "";
  };

  const removeAttachment = (attachmentId) => {
    setFormData((previous) => ({
      ...previous,
      attachments: (previous.attachments || []).filter(
        (attachment) => attachment.id !== attachmentId
      )
    }));
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  const duplicateEvent = (event) => {
    if (event.isLinkedDeadline) return;

    const newDate = window.prompt(
      "Enter the date for the duplicate (YYYY-MM-DD):",
      event.date || event.occurrenceDate || selectedDate
    );

    if (!newDate) return;

    const dateParts = newDate.split("-").map(Number);

    const validDate =
      dateParts.length === 3 &&
      dateParts[0] > 0 &&
      dateParts[1] >= 1 &&
      dateParts[1] <= 12 &&
      dateParts[2] >= 1 &&
      dateParts[2] <=
        new Date(dateParts[0], dateParts[1], 0).getDate();

    if (!validDate) {
      alert("Please enter a valid date in YYYY-MM-DD format.");
      return;
    }

    const duplicatedEvent = {
      id: Date.now(),
      title: event.title,
      date: newDate,
      time: event.time || "",
      endTime: event.endTime || "",
      category: event.category || "Personal",
      color: event.color || getDefaultColor(event.category),
      description: event.description || "",
      location: event.location || "",
      allDay: event.allDay || false,
      attachments: (event.attachments || []).map((attachment) => ({
        ...attachment,
        id: `${Date.now()}_${Math.random().toString(36).slice(2)}`
      })),
      reminderMinutes: event.reminderMinutes ?? "none",
      recurrence: null,
      excludedDates: []
    };

    setEvents((previous) => [
      ...previous,
      duplicatedEvent
    ]);

    setSelectedDate(newDate);
    setCurrentDate(parseDate(newDate));

    alert("Event duplicated successfully.");
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.date) return;

    if (
      !formData.allDay &&
      formData.time &&
      formData.endTime &&
      formData.endTime <= formData.time
    ) {
      alert("The end time must be later than the start time.");
      return;
    }

    if (
      formData.reminderMinutes !== "none" &&
      !formData.allDay &&
      !formData.time
    ) {
      alert("Please set an event start time before adding a reminder.");
      return;
    }

    const recurrence =
      formData.recurrenceFrequency === "None"
        ? null
        : {
            frequency: formData.recurrenceFrequency,
            interval: Math.max(
              1,
              Number(formData.recurrenceInterval) || 1
            ),
            endType: formData.recurrenceEndType,
            endDate: formData.recurrenceEndDate,
            count: Math.max(
              1,
              Number(formData.recurrenceCount) || 1
            )
          };

    if (
      recurrence?.endType === "date" &&
      recurrence.endDate &&
      recurrence.endDate < formData.date
    ) {
      alert("The recurrence end date cannot be before the event date.");
      return;
    }

    if (
      recurrence?.endType === "date" &&
      !recurrence.endDate
    ) {
      alert("Please select a recurrence end date.");
      return;
    }

    const eventDetails = {
      title: formData.title.trim(),
      date: formData.date,
      time: formData.time,
      endTime: formData.endTime,
      category: formData.category,
      color: formData.color,
      description: formData.description,
      location: formData.location,
      allDay: formData.allDay,
      attachments: formData.attachments || [],
      reminderMinutes: formData.reminderMinutes
    };

    const scheduleWarnings = [];

    if (!isWorkingDay(formData.date)) {
      scheduleWarnings.push("This date is marked as a non-working day.");
    } else if (isOutsideWorkingHours(eventDetails)) {
      scheduleWarnings.push(
        `This event is outside your working hours (${calendarSettings.startTime}–${calendarSettings.endTime}).`
      );
    }

    if (isDuringUnavailableHours(eventDetails)) {
      scheduleWarnings.push(
        `This event falls during your unavailable hours (${calendarSettings.unavailableStart}–${calendarSettings.unavailableEnd}).`
      );
    }

    if (hasSchedulingConflict(eventDetails)) {
      scheduleWarnings.push("This event overlaps another event on your calendar.");
    }

    if (
      scheduleWarnings.length > 0 &&
      !window.confirm(
        `${scheduleWarnings.join("\n\n")}\n\nDo you want to save this event anyway?`
      )
    ) {
      return;
    }

    if (editingEvent) {
      if (editingEvent.scope === "occurrence") {
        const masterId = editingEvent.masterId;
        const originalDate = editingEvent.occurrenceDate;

        if (editingEvent.isOverride) {
          setOverrides((previous) =>
            previous.map((item) =>
              item.id === editingEvent.id
                ? {
                    ...item,
                    ...eventDetails,
                    date: formData.date
                  }
                : item
            )
          );
        } else {
          setEvents((previous) =>
            previous.map((event) =>
              event.id === masterId
                ? {
                    ...event,
                    excludedDates: [
                      ...(event.excludedDates || []),
                      originalDate
                    ]
                  }
                : event
            )
          );

          setOverrides((previous) => [
            ...previous,
            {
              id: `override_${masterId}_${originalDate}`,
              masterId,
              occurrenceDate: originalDate,
              ...eventDetails
            }
          ]);
        }
      } else {
        const masterId = editingEvent.masterId || editingEvent.id;

        setEvents((previous) =>
          previous.map((event) =>
            event.id === masterId
              ? {
                  ...event,
                  ...eventDetails,
                  recurrence,
                  excludedDates: []
                }
              : event
          )
        );

        setOverrides((previous) =>
          previous.filter((item) => item.masterId !== masterId)
        );
      }
    } else {
      setEvents((previous) => [
        ...previous,
        {
          id: Date.now(),
          ...eventDetails,
          recurrence,
          excludedDates: []
        }
      ]);
    }

    setSelectedDate(formData.date);
    setCurrentDate(parseDate(formData.date));
    setShowForm(false);
    setEditingEvent(null);
  };

  const deleteEvent = (event) => {
    if (event.isLinkedDeadline) return;

    if (event.isRecurringOccurrence) {
      const deleteOnlyThis = window.confirm(
        "Choose OK to delete only this occurrence.\n\nChoose Cancel to delete the entire series."
      );

      if (deleteOnlyThis) {
        if (event.isOverride) {
          setOverrides((previous) =>
            previous.filter((item) => item.id !== event.id)
          );
        } else {
          setEvents((previous) =>
            previous.map((item) =>
              item.id === event.masterId
                ? {
                    ...item,
                    excludedDates: [
                      ...(item.excludedDates || []),
                      event.occurrenceDate
                    ]
                  }
                : item
            )
          );
        }

        return;
      }

      if (!window.confirm("Delete the entire recurring series?")) {
        return;
      }

      setEvents((previous) =>
        previous.filter((item) => item.id !== event.masterId)
      );

      setOverrides((previous) =>
        previous.filter((item) => item.masterId !== event.masterId)
      );

      return;
    }

    if (window.confirm("Delete this event?")) {
      setEvents((previous) =>
        previous.filter((item) => item.id !== event.id)
      );
    }
  };

  // Drag-and-drop event rescheduling.
  const handleEventDragStart = (e, event) => {
    if (event.isLinkedDeadline) return;

    draggedEventRef.current = event;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(event.id));
  };

  const handleDateDragOver = (e, dateString) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverDate(dateString);
  };

  const handleDateDragLeave = (e, dateString) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragOverDate((previous) =>
        previous === dateString ? "" : previous
      );
    }
  };

  const handleDateDrop = (e, targetDate) => {
    e.preventDefault();
    setDragOverDate("");

    const draggedEvent = draggedEventRef.current;
    draggedEventRef.current = null;

    if (!draggedEvent || !targetDate) return;

    moveEventToDate(draggedEvent, targetDate);
  };

  const moveEventToDate = (event, targetDate) => {
    if (event.isLinkedDeadline) return;

    const sourceDate = event.isOverride
      ? event.date
      : event.occurrenceDate || event.date;

    if (!sourceDate || sourceDate === targetDate) return;

    if (event.isRecurringOccurrence) {
      const shouldMoveOccurrence = window.confirm(
        "This is part of a recurring series. Move only this occurrence to the new date? The rest of the series will stay unchanged."
      );

      if (!shouldMoveOccurrence) return;

      if (event.isOverride) {
        setOverrides((previous) =>
          previous.map((item) =>
            item.id === event.id
              ? { ...item, date: targetDate }
              : item
          )
        );
      } else {
        setEvents((previous) =>
          previous.map((item) =>
            item.id === event.masterId
              ? {
                  ...item,
                  excludedDates: [
                    ...new Set([
                      ...(item.excludedDates || []),
                      sourceDate
                    ])
                  ]
                }
              : item
          )
        );

        setOverrides((previous) => [
          ...previous.filter(
            (item) =>
              !(
                item.masterId === event.masterId &&
                item.occurrenceDate === sourceDate
              )
          ),
          {
            ...event,
            id: `override_${event.masterId}_${sourceDate}`,
            masterId: event.masterId,
            occurrenceDate: sourceDate,
            date: targetDate,
            isRecurringOccurrence: undefined,
            isOverride: undefined
          }
        ]);
      }
    } else {
      setEvents((previous) =>
        previous.map((item) =>
          item.id === event.id
            ? { ...item, date: targetDate }
            : item
        )
      );
    }

    setSelectedDate(targetDate);
    setCurrentDate(parseDate(targetDate));
  };

  const changeView = (newView) => {
    setView(newView);
  };

  const goToToday = () => {
    const today = new Date();

    setCurrentDate(today);
    setSelectedDate(formatLocalDate(today));
  };

  const navigate = (direction) => {
    const date = new Date(currentDate);

    if (view === "Month" || view === "Agenda") {
      date.setMonth(date.getMonth() + direction);
    } else if (view === "Week") {
      date.setDate(date.getDate() + direction * 7);
    } else {
      date.setDate(date.getDate() + direction);
    }

    setCurrentDate(date);
    setSelectedDate(formatLocalDate(date));
  };

  const getWeekDates = () => {
    const start = new Date(currentDate);
    start.setDate(start.getDate() - start.getDay());

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  };

  const getMonthDates = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const start = new Date(year, month, 1 - firstDay.getDay());

    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  };

  const getHeaderTitle = () => {
    if (view === "Month") {
      return `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    }

    if (view === "Week") {
      const dates = getWeekDates();
      const first = dates[0];
      const last = dates[6];

      if (first.getMonth() === last.getMonth()) {
        return `${monthNames[first.getMonth()]} ${first.getDate()}–${last.getDate()}, ${last.getFullYear()}`;
      }

      return `${monthNames[first.getMonth()]} ${first.getDate()} – ${monthNames[last.getMonth()]} ${last.getDate()}, ${last.getFullYear()}`;
    }

    if (view === "Day") {
      return formatDate(selectedDate);
    }

    return "Upcoming events";
  };

  const renderEvent = (event) => (
    <div
      draggable={!event.isLinkedDeadline}
      onDragStart={
        event.isLinkedDeadline
          ? undefined
          : (e) => handleEventDragStart(e, event)
      }
      onDragEnd={() => {
        draggedEventRef.current = null;
        setDragOverDate("");
      }}
      className={`calendar-event-card ${
        isOutsideWorkingHours(event) ? "outside-working-hours" : ""
      } ${isDuringUnavailableHours(event) ? "during-unavailable-hours" : ""}`}
      key={event.id}
      style={{
        borderLeft: `5px solid ${event.color || getDefaultColor(event.category)}`,
        backgroundColor: `${event.color || getDefaultColor(event.category)}12`
      }}
    >
      <div className="calendar-event-information">
        <h3>{event.title}</h3>

        {event.isLinkedDeadline && (
          <small className="calendar-linked-deadline-label">
            {event.linkedType} · Read-only · Edit in{" "}
            {event.linkedType === "General Task"
              ? "Tasks"
              : event.linkedType === "Project"
                ? "Projects"
                : "Project Tasks"}
          </small>
        )}

        <p>
          {event.allDay
            ? "All day"
            : event.time
              ? `${event.time}${event.endTime ? ` – ${event.endTime}` : ""}`
              : "Time not set"}
        </p>

        {event.location && <p>Location: {event.location}</p>}

        {isOutsideWorkingHours(event) && (
          <small className="calendar-schedule-warning">
            Outside working hours
          </small>
        )}

        {isDuringUnavailableHours(event) && (
          <small className="calendar-schedule-warning">
            During unavailable hours
          </small>
        )}

        {event.description && <p>{event.description}</p>}

        <span
          style={{
            backgroundColor: event.color || getDefaultColor(event.category),
            color: "#FFFFFF"
          }}
        >
          {event.category}
        </span>

        {event.reminderMinutes !== "none" &&
          event.reminderMinutes !== undefined && (
            <small className="calendar-reminder-label">
              <span aria-hidden="true">🔔</span>{" "}
              {reminderOptions.find(
                (option) => option.value === String(event.reminderMinutes)
              )?.label || "Reminder enabled"}
            </small>
          )}

        {event.isRecurringOccurrence && (
          <small className="calendar-recurring-label">
            ↻ Recurring event
          </small>
        )}

        {(event.attachments || []).length > 0 && (
          <div className="calendar-event-attachments">
            <strong>Attachments ({event.attachments.length})</strong>

            {event.attachments.map((attachment) => (
              <div
                className="calendar-event-attachment"
                key={attachment.id}
              >
                <span>{attachment.name}</span>

                <a
                  href={attachment.dataUrl}
                  target="_blank"
                  rel="noreferrer"
                  download={attachment.name}
                >
                  Open
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {!event.isLinkedDeadline && (
        <div className="calendar-event-actions">
          <button onClick={() => openEditForm(event)}>
            Edit
          </button>

          <button onClick={() => duplicateEvent(event)}>
            Duplicate
          </button>

          <button onClick={() => deleteEvent(event)}>
            Delete
          </button>
        </div>
      )}
    </div>
  );

  const renderMonthView = () => (
    <>
      <div className="calendar-weekdays">
        {weekdays.map((day) => (
          <div key={day}>{day.slice(0, 3)}</div>
        ))}
      </div>

      <div className="calendar-grid">
        {getMonthDates().map((date) => {
          const dateString = formatLocalDate(date);
          const dayEvents = getEventsForDate(dateString);

          return (
            <button
              key={dateString}
              className={`calendar-day ${
                date.getMonth() !== currentDate.getMonth()
                  ? "other-month"
                  : ""
              } ${dateString === todayString ? "today" : ""} ${
                dateString === selectedDate ? "selected" : ""
              } ${dragOverDate === dateString ? "drag-over" : ""}`}
              onClick={() => setSelectedDate(dateString)}
              onDragOver={(e) => handleDateDragOver(e, dateString)}
              onDragLeave={(e) => handleDateDragLeave(e, dateString)}
              onDrop={(e) => handleDateDrop(e, dateString)}
            >
              <span className="calendar-day-number">
                {date.getDate()}
              </span>

              <div className="calendar-day-events">
                {dayEvents.slice(0, 3).map((event) => (
                  <span
                    key={event.id}
                    className="calendar-event-dot"
                    draggable={!event.isLinkedDeadline}
                    onDragStart={
                      event.isLinkedDeadline
                        ? undefined
                        : (e) => handleEventDragStart(e, event)
                    }
                    onDragEnd={() => {
                      draggedEventRef.current = null;
                      setDragOverDate("");
                    }}
                    style={{
                      backgroundColor: event.color || getDefaultColor(event.category),
                      color: "#FFFFFF"
                    }}
                  >
                    {event.title}
                  </span>
                ))}

                {dayEvents.length > 3 && (
                  <span className="calendar-more-events">
                    +{dayEvents.length - 3} more
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </>
  );

  const renderWeekView = () => (
    <div className="calendar-week-view">
      {getWeekDates().map((date) => {
        const dateString = formatLocalDate(date);
        const dayEvents = getEventsForDate(dateString);

        return (
          <div
            className={`calendar-week-column ${
              dragOverDate === dateString ? "drag-over" : ""
            }`}
            key={dateString}
            onDragOver={(e) => handleDateDragOver(e, dateString)}
            onDragLeave={(e) => handleDateDragLeave(e, dateString)}
            onDrop={(e) => handleDateDrop(e, dateString)}
          >
            <button
              className={`calendar-week-date ${
                dateString === todayString ? "today" : ""
              }`}
              onClick={() => {
                setSelectedDate(dateString);
                setCurrentDate(date);
                setView("Day");
              }}
            >
              <span>{weekdays[date.getDay()].slice(0, 3)}</span>
              <strong>{date.getDate()}</strong>
            </button>

            <div
              className={`calendar-schedule-indicator ${
                isWorkingDay(dateString) ? "working-day" : "non-working-day"
              }`}
            >
              {getScheduleDescription(dateString)}
            </div>

            <div className="calendar-week-events">
              {dayEvents.length === 0 ? (
                <p className="calendar-no-events">No events</p>
              ) : (
                dayEvents.map(renderEvent)
              )}
            </div>

            <button
              className="calendar-week-add"
              onClick={() => openAddForm(dateString)}
            >
              + Add
            </button>
          </div>
        );
      })}
    </div>
  );

  const renderDayView = () => {
    const dayEvents = getEventsForDate(selectedDate);

    return (
      <div
        className={`calendar-day-view ${
          dragOverDate === selectedDate ? "drag-over" : ""
        }`}
        onDragOver={(e) => handleDateDragOver(e, selectedDate)}
        onDragLeave={(e) => handleDateDragLeave(e, selectedDate)}
        onDrop={(e) => handleDateDrop(e, selectedDate)}
      >
        <div className="calendar-day-view-heading">
          <div>
            <h2>{formatDate(selectedDate)}</h2>
            <p>{dayEvents.length} scheduled event(s)</p>
          </div>

          <button onClick={() => openAddForm(selectedDate)}>
            + Add Event
          </button>
        </div>

        <div
          className={`calendar-schedule-indicator calendar-day-schedule ${
            isWorkingDay(selectedDate) ? "working-day" : "non-working-day"
          }`}
        >
          {getScheduleDescription(selectedDate)}
          {isWorkingDay(selectedDate) && (
            <span>
              Unavailable: {calendarSettings.unavailableStart}–{calendarSettings.unavailableEnd}
            </span>
          )}
        </div>

        {dayEvents.length === 0 ? (
          <p className="calendar-empty-message">
            No events scheduled for this day.
          </p>
        ) : (
          dayEvents.map(renderEvent)
        )}
      </div>
    );
  };

  const renderAgendaView = () => {
    const upcomingEvents = [];

    const start = parseDate(todayString);

    for (let index = 0; index < 366; index++) {
      const date = new Date(start);
      date.setDate(start.getDate() + index);

      const dateString = formatLocalDate(date);

      getEventsForDate(dateString).forEach((event) => {
        upcomingEvents.push({
          ...event,
          agendaDate: dateString
        });
      });
    }

    if (upcomingEvents.length === 0) {
      return (
        <p className="calendar-empty-message">
          No upcoming events. Create an event to get started.
        </p>
      );
    }

    let lastDate = "";

    return (
      <div className="calendar-agenda">
        {upcomingEvents.map((event) => {
          const showDate = event.agendaDate !== lastDate;
          lastDate = event.agendaDate;

          return (
            <div
              key={`${event.id}_${event.agendaDate}`}
              className={`calendar-agenda-day ${
                dragOverDate === event.agendaDate ? "drag-over" : ""
              }`}
              onDragOver={(e) => handleDateDragOver(e, event.agendaDate)}
              onDragLeave={(e) =>
                handleDateDragLeave(e, event.agendaDate)
              }
              onDrop={(e) => handleDateDrop(e, event.agendaDate)}
            >
              {showDate && (
                <h3 className="calendar-agenda-date">
                  {formatDate(event.agendaDate)}
                </h3>
              )}

              {renderEvent(event)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="calendar-page">
      <div className="calendar-header">
        <div>
          <h1>Calendar</h1>
          <p>Manage your schedule, events and important dates.</p>
        </div>

        <div className="calendar-header-actions">
          <button
            type="button"
            className="calendar-export-button"
            onClick={exportCalendar}
          >
            Export .ics
          </button>

          <button
            type="button"
            className="calendar-add-button"
            onClick={() => openAddForm()}
          >
            + Create Event
          </button>
        </div>
      </div>

      <div className="calendar-notification-settings">
        <div>
          <strong>Browser notifications</strong>
          <p>
            {notificationPermission === "granted"
              ? "Notifications are enabled."
              : notificationPermission === "denied"
                ? "Notifications are blocked in your browser settings."
                : notificationPermission === "unsupported"
                  ? "This browser does not support notifications."
                  : "Enable notifications to receive event reminders."}
          </p>
        </div>

        {notificationPermission !== "granted" &&
          notificationPermission !== "unsupported" && (
            <button
              type="button"
              onClick={enableNotifications}
            >
              Enable Notifications
            </button>
          )}

        {notificationPermission === "granted" && (
          <span className="calendar-notification-enabled">
            Enabled
          </span>
        )}
      </div>

      <section className="calendar-search-section">
        <label
          className="calendar-search-label"
          htmlFor="calendar-event-search"
        >
          Search calendar events
        </label>

        <input
          id="calendar-event-search"
          className="calendar-search-input"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by title, description, location or category..."
        />

        {searchQuery.trim() && (
          <div className="calendar-search-results" aria-live="polite">
            {getCalendarSearchResults().length === 0 ? (
              <p className="calendar-search-empty">
                No matching events found.
              </p>
            ) : (
              <>
                <p className="calendar-search-count">
                  {getCalendarSearchResults().length} matching event(s)
                </p>

                {getCalendarSearchResults().map((event) => (
                  <button
                    type="button"
                    className="calendar-search-result"
                    key={`${event.searchType}_${event.id}`}
                    onClick={() => openSearchResult(event)}
                  >
                    <span className="calendar-search-result-main">
                      <strong>{event.title || "Untitled event"}</strong>

                      <small>
                        {event.searchDate
                          ? formatDate(event.searchDate)
                          : "Date not set"}
                        {event.time ? ` · ${event.time}` : ""}
                      </small>
                    </span>

                    <span className="calendar-search-result-type">
                      {event.searchType}
                    </span>
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </section>

      {showForm && (
        <form
          ref={formRef}
          className="calendar-form"
          onSubmit={handleSubmit}
        >
          <h2>{editingEvent ? "Edit Event" : "Create Event"}</h2>

          <div className="calendar-form-grid">
            <label>
              Event Title
              <input
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Enter event title"
                required
              />
            </label>

            <label>
              Date
              <input
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                required
              />
            </label>

            <label>
              Start Time
              <input
                type="time"
                value={formData.time}
                disabled={formData.allDay}
                onChange={(e) =>
                  setFormData({ ...formData, time: e.target.value })
                }
              />
            </label>

            <label>
              End Time
              <input
                type="time"
                value={formData.endTime}
                disabled={formData.allDay}
                onChange={(e) =>
                  setFormData({ ...formData, endTime: e.target.value })
                }
              />
            </label>

            <label>
              Category
              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
              >
                <option>Personal</option>
                <option>Academic</option>
                <option>Work</option>
                <option>Health</option>
                <option>Other</option>
              </select>
            </label>

            <label>
              Event Colour
              <select
                value={formData.color}
                onChange={(e) =>
                  setFormData({ ...formData, color: e.target.value })
                }
              >
                {eventColors.map((color) => (
                  <option key={color.value} value={color.value}>
                    {color.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="calendar-color-preview">
              <span style={{ backgroundColor: formData.color }} />
              <small>Event colour preview</small>
            </div>

            <label>
              Location
              <input
                type="text"
                value={formData.location}
                onChange={(e) =>
                  setFormData({ ...formData, location: e.target.value })
                }
                placeholder="Add a location"
              />
            </label>
          </div>

          <label className="calendar-all-day">
            <input
              type="checkbox"
              checked={formData.allDay}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  allDay: e.target.checked,
                  time: e.target.checked ? "" : formData.time,
                  endTime: e.target.checked ? "" : formData.endTime
                })
              }
            />
            All-day event
          </label>

          <div className="calendar-reminder-section">
            <h3>Event Reminder</h3>

            <label>
              Remind me
              <select
                value={formData.reminderMinutes}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    reminderMinutes: e.target.value
                  })
                }
              >
                {reminderOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            {notificationPermission !== "granted" &&
              formData.reminderMinutes !== "none" && (
                <p className="calendar-reminder-warning">
                  Enable browser notifications above to receive this reminder.
                </p>
              )}

            {formData.allDay && (
              <p className="calendar-reminder-hint">
                All-day event reminders are scheduled for 9:00 AM on the event date.
              </p>
            )}
          </div>

          <div className="calendar-recurrence-section">
            <h3>Repeat</h3>

            <label>
              Repeat frequency
              <select
                value={formData.recurrenceFrequency}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    recurrenceFrequency: e.target.value
                  })
                }
              >
                <option value="None">Does not repeat</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </label>

            {formData.recurrenceFrequency !== "None" && (
              <>
                <label>
                  Repeat every
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={formData.recurrenceInterval}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        recurrenceInterval: e.target.value
                      })
                    }
                  />

                  <span className="calendar-field-hint">
                    {formData.recurrenceFrequency === "Daily"
                      ? "days"
                      : formData.recurrenceFrequency === "Weekly"
                        ? "weeks"
                        : formData.recurrenceFrequency === "Monthly"
                          ? "months"
                          : "years"}
                  </span>
                </label>

                <label>
                  Ends
                  <select
                    value={formData.recurrenceEndType}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        recurrenceEndType: e.target.value
                      })
                    }
                  >
                    <option value="never">Never</option>
                    <option value="date">On a date</option>
                    <option value="count">After a number of occurrences</option>
                  </select>
                </label>

                {formData.recurrenceEndType === "date" && (
                  <label>
                    End date
                    <input
                      type="date"
                      min={formData.date}
                      value={formData.recurrenceEndDate}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          recurrenceEndDate: e.target.value
                        })
                      }
                      required
                    />
                  </label>
                )}

                {formData.recurrenceEndType === "count" && (
                  <label>
                    Number of occurrences
                    <input
                      type="number"
                      min="1"
                      max="1000"
                      value={formData.recurrenceCount}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          recurrenceCount: e.target.value
                        })
                      }
                      required
                    />
                  </label>
                )}
              </>
            )}
          </div>

          <label className="calendar-description-label">
            Description
            <textarea
              rows="3"
              value={formData.description}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  description: e.target.value
                })
              }
              placeholder="Add event details..."
            />
          </label>

          <div className="calendar-attachments-section">
            <h3>Attachments</h3>

            <p className="calendar-attachment-hint">
              Add PDFs, Word documents, text files or images. Maximum 5 files per event, 500 KB per file.
            </p>

            <label className="calendar-attachment-upload">
              Choose files
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp"
                onChange={handleAttachmentUpload}
              />
            </label>

            {(formData.attachments || []).length > 0 && (
              <div className="calendar-attachment-list">
                {formData.attachments.map((attachment) => (
                  <div
                    className="calendar-attachment-item"
                    key={attachment.id}
                  >
                    <div className="calendar-attachment-details">
                      <strong>{attachment.name}</strong>
                      <small>{formatFileSize(attachment.size)}</small>
                    </div>

                    <div className="calendar-attachment-actions">
                      <a
                        href={attachment.dataUrl}
                        target="_blank"
                        rel="noreferrer"
                        download={attachment.name}
                      >
                        Open
                      </a>

                      <button
                        type="button"
                        onClick={() => removeAttachment(attachment.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="calendar-form-actions">
            <button type="submit">
              {editingEvent ? "Save Changes" : "Create Event"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingEvent(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="calendar-main">
        <div className="calendar-toolbar">
          <div className="calendar-navigation">
            <button onClick={() => navigate(-1)}>←</button>
            <button onClick={goToToday}>Today</button>
            <button onClick={() => navigate(1)}>→</button>
            <h2>{getHeaderTitle()}</h2>
          </div>

          <div className="calendar-view-switcher">
            {["Month", "Week", "Day", "Agenda"].map((option) => (
              <button
                key={option}
                className={view === option ? "active" : ""}
                onClick={() => changeView(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {view === "Month" && renderMonthView()}
        {view === "Week" && renderWeekView()}
        {view === "Day" && renderDayView()}
        {view === "Agenda" && renderAgendaView()}
      </section>

      {view === "Month" && (
        <aside
          className={`calendar-selected-day ${
            dragOverDate === selectedDate ? "drag-over" : ""
          }`}
          onDragOver={(e) => handleDateDragOver(e, selectedDate)}
          onDragLeave={(e) => handleDateDragLeave(e, selectedDate)}
          onDrop={(e) => handleDateDrop(e, selectedDate)}
        >
          <div className="calendar-selected-heading">
            <div>
              <h2>{formatDate(selectedDate)}</h2>
              <p>Selected day's events</p>
            </div>

            <button onClick={() => openAddForm(selectedDate)}>
              + Add Event
            </button>
          </div>

          {getEventsForDate(selectedDate).length === 0 ? (
            <p className="calendar-empty-message">
              No events scheduled for this day.
            </p>
          ) : (
            getEventsForDate(selectedDate).map(renderEvent)
          )}
        </aside>
      )}
    </div>
  );
}

export default Calendar;
