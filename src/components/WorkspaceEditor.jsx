import { useState } from "react";
import { useSelector } from "react-redux";
import Dialog from "./Dialog";

const fields = {
  contacts: [
    ["name", "Full name", "text", true],
    ["email", "Email address", "email", true],
    ["phone", "Phone number", "tel"],
    ["company", "Company", "text"],
    ["notes", "Notes", "textarea"],
  ],
  tasks: [
    ["title", "Task", "text", true],
    ["due", "Due date", "date"],
  ],
  notes: [
    ["title", "Title", "text"],
    ["body", "Note", "textarea"],
  ],
  events: [
    ["title", "Event title", "text", true],
    ["date", "Date", "date", true],
    ["time", "Starts at", "time", true],
    ["endTime", "Ends at", "time", true],
    ["location", "Location", "text"],
    ["description", "Description", "textarea"],
  ],
};
const singular = {
  contacts: "contact",
  tasks: "task",
  notes: "note",
  events: "event",
};
export default function WorkspaceEditor({
  collection,
  initial,
  items,
  onSave,
  onClose,
}) {
  const isAdmin = useSelector((state) => state.auth.session?.role === "admin");
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const value = Object.fromEntries(
      Object.entries(form).map(([key, item]) => [
        key,
        typeof item === "string" ? item.trim() : item,
      ]),
    );
    if (
      collection === "notes"
        ? !value.title?.trim() && !value.body?.trim()
        : !(value.title || value.name)?.trim()
    ) {
      setError(
        collection === "notes"
          ? "Enter a title or some note text."
          : "Please enter a name or title.",
      );
      return;
    }
    if (
      collection === "contacts" &&
      items.some(
        (item) =>
          item.id !== value.id &&
          item.email.toLowerCase() === value.email.toLowerCase(),
      )
    ) {
      setError("A contact with this email address already exists.");
      return;
    }
    if (
      collection === "events" &&
      (value.allDay
        ? (value.endDate || value.date) < value.date
        : new Date(`${value.endDate || value.date}T${value.endTime}`) <
          new Date(`${value.date}T${value.time}`))
    ) {
      setError("The end time must be after the start time.");
      return;
    }
    setBusy(true);
    try {
      await onSave(value);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={`${initial.id ? "Edit" : "New"} ${singular[collection]}`}
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-4 p-6">
        <fieldset disabled={busy} className="space-y-4">
          {fields[collection]
            .filter(
              ([key]) =>
                collection !== "events" ||
                !form.allDay ||
                !["time", "endTime"].includes(key),
            )
            .map(([key, label, type, required], index) => (
            <label key={key} className="block">
              <span className="field-label">
                {label}
                {required ? " *" : ""}
              </span>
              {type === "textarea" ? (
                <textarea
                  className="field min-h-32"
                  maxLength={10000}
                  value={form[key] || ""}
                  onChange={(event) =>
                    setForm({ ...form, [key]: event.target.value })
                  }
                />
              ) : (
                <input
                  autoFocus={index === 0}
                  className="field"
                  type={type}
                  maxLength={200}
                  required={required}
                  value={form[key] || ""}
                  onChange={(event) =>
                    setForm({ ...form, [key]: event.target.value })
                  }
                />
              )}
            </label>
            ))}
          {collection === "events" && (
            <>
              <label className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-sm">
                <input
                  type="checkbox"
                  aria-label="All-day event"
                  checked={Boolean(form.allDay)}
                  onChange={(event) =>
                    setForm({ ...form, allDay: event.target.checked })
                  }
                />
                <span>
                  <span className="block font-medium text-slate-700">
                    All-day event
                  </span>
                  <span className="block text-xs text-slate-400">
                    Hide start and end times for this event.
                  </span>
                </span>
              </label>
              <label className="block">
                <span className="field-label">
                  End date (optional, defaults to start date)
                </span>
                <input
                  type="date"
                  className="field"
                  min={form.date || undefined}
                  value={form.endDate || ""}
                  onChange={(e) =>
                    setForm({ ...form, endDate: e.target.value })
                  }
                />
              </label>
            </>
          )}
          {collection === "contacts" && isAdmin && !initial.id && (
            <label className="block">
              <span className="field-label">Visibility</span>
              <select
                className="field"
                aria-label="Visibility"
                value={form.scope || "personal"}
                onChange={(event) =>
                  setForm({ ...form, scope: event.target.value })
                }
              >
                <option value="personal">Personal contact</option>
                <option value="company">Company-wide contact</option>
              </select>
            </label>
          )}
          {collection === "tasks" && (
            <>
              <label className="block">
                <span className="field-label">Status</span>
                <select
                  className="field"
                  aria-label="Status"
                  value={form.status || "todo"}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value })
                  }
                >
                  <option value="todo">To do</option>
                  <option value="in_progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </label>
              <label className="block">
                <span className="field-label">Priority</span>
                <select
                  className="field"
                  aria-label="Priority"
                  value={form.priority || "normal"}
                  onChange={(event) =>
                    setForm({ ...form, priority: event.target.value })
                  }
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                </select>
              </label>
              <label className="block">
                <span className="field-label">Notes</span>
                <textarea
                  className="field min-h-24"
                  aria-label="Notes"
                  maxLength={10000}
                  value={form.notes || ""}
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value })
                  }
                />
              </label>
            </>
          )}
          {collection === "notes" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="field-label">Note color</span>
                <input
                  type="color"
                  className="field h-11 cursor-pointer p-1"
                  aria-label="Note color"
                  value={form.color || "#e2e8f0"}
                  onChange={(event) =>
                    setForm({ ...form, color: event.target.value })
                  }
                />
              </label>
              <label className="flex items-center gap-2 self-end rounded-lg border border-slate-200 px-3 py-2.5 text-sm">
                <input
                  type="checkbox"
                  aria-label="Pin note"
                  checked={Boolean(form.pinned)}
                  onChange={(event) =>
                    setForm({ ...form, pinned: event.target.checked })
                  }
                />
                Pin this note
              </label>
            </div>
          )}
          {error && (
            <p role="alert" className="text-xs text-red-600">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary">Save {singular[collection]}</button>
          </div>
        </fieldset>
      </form>
    </Dialog>
  );
}
