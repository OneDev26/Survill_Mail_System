import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mail,
  MapPin,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  Users,
  StickyNote,
  CheckCheck,
} from "lucide-react";
import {
  fetchWorkspace,
  saveWorkspaceItem,
  deleteWorkspaceItem,
} from "../redux/thunks/workspaceThunks";
import { reportError } from "../utils/errors";
import { composeOpened, notify } from "../redux/slice/uiSlice";
import { Avatar, IconButton } from "../components/Ui";
import { initials } from "../utils/mail";
import WorkspaceEditor from "../components/WorkspaceEditor";
import ConfirmDialog from "../components/ConfirmDialog";

const config = {
  contacts: {
    title: "Contacts",
    single: "contact",
    description: "Good work starts with good connections.",
    icon: Users,
  },
  tasks: {
    title: "Tasks",
    single: "task",
    description: "A clear view of what comes next.",
    icon: CheckCheck,
  },
  notes: {
    title: "Notes",
    single: "note",
    description: "A little space for your next big idea.",
    icon: StickyNote,
  },
  calendar: {
    title: "Calendar",
    single: "event",
    description: "Make time for the things that matter.",
    icon: CalendarDays,
  },
};
const localDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const eventOccursOn = (event, date) =>
  event.date <= date && (event.endDate || event.date) >= date;
const eventTimeLabel = (event) =>
  event.allDay ? "All day" : `${event.time}\u2013${event.endTime}`;
const taskStatuses = [
  ["all", "All"],
  ["todo", "To do"],
  ["in_progress", "In progress"],
  ["completed", "Completed"],
];
export default function WorkspacePage({ kind }) {
  const collection = kind === "calendar" ? "events" : kind;
  const items = useSelector((state) => state.workspace[collection]);
  const { title, single, description, icon: Icon } = config[kind];
  const dispatch = useDispatch();
  const isAdmin = useSelector((s) => s.auth.session?.role === "admin");
  const [loadState, setLoadState] = useState("Loading…");
  useEffect(() => {
    let active = true;
    dispatch(fetchWorkspace(collection))
      .unwrap()
      .then(() => {
        if (active) setLoadState("");
      })
      .catch((error) => {
        if (active) setLoadState(error.message);
      });
    return () => {
      active = false;
    };
  }, [dispatch, collection]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editor, setEditor] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [selectedDate, setSelectedDate] = useState(localDate(new Date()));
  const [month, setMonth] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const filtered = items
    .filter(
      (item) =>
        Object.values(item)
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (kind !== "tasks" ||
          filter === "all" ||
          item.status === filter) &&
        (kind !== "contacts" ||
          filter === "all" ||
          item.scope === filter) &&
        (kind !== "calendar" ||
          Boolean(query) ||
          eventOccursOn(item, selectedDate)),
    )
    .sort((a, b) =>
      kind === "contacts"
        ? a.name.localeCompare(b.name)
        : kind === "calendar"
          ? `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)
          : kind === "notes"
            ? Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
              String(b.updatedAt || "").localeCompare(a.updatedAt || "")
          : 0,
    );
  async function save(item) {
    try {
      await dispatch(saveWorkspaceItem({ collection, item })).unwrap();
    } catch (error) {
      reportError(dispatch, error);
      return;
    }
    setEditor(null);
    dispatch(
      notify({
        text: `${title === "Calendar" ? "Event" : single[0].toUpperCase() + single.slice(1)} saved.`,
      }),
    );
  }
  function shiftMonth(offset) {
    const next = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    setMonth(next);
    setSelectedDate(localDate(next));
  }
  const days = Array.from(
    {
      length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(),
    },
    (_, index) => index + 1,
  );
  return (
    <div className="thin-scrollbar flex-1 overflow-y-auto p-5 sm:p-8">
      {loadState && (
        <p role="status" className="mb-4">
          {loadState}{" "}
          {loadState !== "Loading…" && (
            <button
              className="btn-secondary"
              onClick={() => {
                setLoadState("Loading…");
                dispatch(fetchWorkspace(collection))
                  .unwrap()
                  .then(() => setLoadState(""))
                  .catch((e) => setLoadState(e.message));
              }}
            >
              Retry
            </button>
          )}
        </p>
      )}
      {collection !== "contacts" && (
        <p className="mb-3 text-xs text-slate-500">
          The server returns up to 1,000 records.
        </p>
      )}
      <div className="w-full">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-2xl font-semibold">
              {title}
              <span className="rounded-lg bg-brand-50 px-2 py-1 text-xs text-brand-600">
                {items.length}
              </span>
            </h1>
            <p className="mt-2 text-sm text-slate-500">{description}</p>
          </div>
          <button
            className="btn-primary"
            onClick={() =>
              setEditor(
                kind === "calendar"
                  ? {
                      date: selectedDate,
                      time: "09:00",
                      endTime: "09:30",
                      allDay: false,
                    }
                  : kind === "tasks"
                    ? {
                        status: "todo",
                        priority: "normal",
                        due: localDate(new Date()),
                      }
                    : kind === "contacts"
                      ? { scope: "personal" }
                    : kind === "notes"
                      ? { color: "#e2e8f0", pinned: false }
                    : {},
              )
            }
          >
            <Plus size={17} />
            New {single}
          </button>
        </div>
        <div className="my-6 flex flex-wrap items-center gap-4">
          <div className="flex min-w-64 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3">
            <Search size={16} className="text-slate-400" />
            <input
              aria-label={`Search ${title.toLowerCase()}`}
              className="w-full bg-transparent py-2.5 text-sm outline-none"
              placeholder={`Search ${title.toLowerCase()}…`}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          {kind === "tasks" && (
            <div className="flex gap-1 rounded-lg border border-slate-200 bg-white p-1">
              {taskStatuses.map(([value, label]) => (
                <button
                  key={value}
                  className={`rounded-md px-3 py-1.5 text-xs ${filter === value ? "bg-brand-50 text-brand-600" : "text-slate-500"}`}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {kind === "contacts" && (
            <div className="flex gap-1 rounded-lg border border-slate-200 bg-white p-1">
              {[
                ["all", "All"],
                ["personal", "Personal"],
                ["company", "Company"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  className={`rounded-md px-3 py-1.5 text-xs ${filter === value ? "bg-brand-50 text-brand-600" : "text-slate-500"}`}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        {kind === "calendar" && (
          <section className="card mb-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-semibold">
                {month.toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  className="text-xs text-brand-600"
                  onClick={() => {
                    setMonth(
                      new Date(
                        new Date().getFullYear(),
                        new Date().getMonth(),
                        1,
                      ),
                    );
                    setSelectedDate(localDate(new Date()));
                    setQuery("");
                  }}
                >
                  Today
                </button>
                <IconButton
                  icon={ChevronLeft}
                  label="Previous month"
                  onClick={() => shiftMonth(-1)}
                />
                <IconButton
                  icon={ChevronRight}
                  label="Next month"
                  onClick={() => shiftMonth(1)}
                />
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <span
                  key={day}
                  className="pb-2 text-center text-[11px] text-slate-400"
                >
                  {day}
                </span>
              ))}
              {Array.from({ length: month.getDay() }, (_, index) => (
                <span key={`empty-${index}`} />
              ))}
              {days.map((day) => {
                const date = localDate(
                  new Date(month.getFullYear(), month.getMonth(), day),
                );
                const events = items
                  .filter((item) => eventOccursOn(item, date))
                  .sort((a, b) =>
                    `${a.allDay ? "0" : "1"}${a.time}`.localeCompare(
                      `${b.allDay ? "0" : "1"}${b.time}`,
                    ),
                  );
                return (
                  <button
                    key={date}
                    aria-label={`${date}, ${events.length} ${events.length === 1 ? "event" : "events"}`}
                    aria-pressed={selectedDate === date}
                    onClick={() => {
                      setSelectedDate(date);
                      setQuery("");
                    }}
                    className={`flex min-h-16 min-w-0 flex-col items-stretch gap-1 rounded-lg border p-1.5 text-left text-sm sm:min-h-28 sm:p-2 ${selectedDate === date ? "border-brand-500 bg-brand-50 text-brand-600" : "border-slate-100 hover:bg-slate-50"}`}
                  >
                    <span
                      className={`flex size-6 shrink-0 items-center justify-center self-center rounded-full text-xs sm:self-start ${date === localDate(new Date()) ? "bg-brand-600 font-semibold text-white" : ""}`}
                    >
                      {day}
                    </span>
                    <span className="flex justify-center gap-1 sm:hidden">
                      {events.slice(0, 3).map((event) => (
                        <span
                          key={event.id}
                          className="size-1.5 rounded-full bg-brand-500"
                        />
                      ))}
                    </span>
                    <span className="hidden min-w-0 space-y-1 sm:block">
                      {events.slice(0, 2).map((event) => (
                        <span
                          key={event.id}
                          className="block truncate rounded bg-brand-100 px-1.5 py-1 text-[10px] font-medium leading-none text-brand-700"
                          title={`${event.title} \u00b7 ${eventTimeLabel(event)}`}
                        >
                          {event.allDay ? "" : `${event.time} `}
                          {event.title}
                        </span>
                      ))}
                      {events.length > 2 && (
                        <span className="block px-1 text-[10px] text-slate-500">
                          +{events.length - 2} more
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <p>
                {query
                  ? "Search results from all dates"
                  : `Schedule for ${new Date(selectedDate + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}`}
              </p>
              {!query && (
                <span>
                  {filtered.length} {filtered.length === 1 ? "event" : "events"}
                </span>
              )}
            </div>
          </section>
        )}
        {filtered.length === 0 ? (
          <div className="card flex min-h-60 flex-col items-center justify-center text-center">
            <span className="mb-4 rounded-2xl bg-brand-50 p-4 text-brand-500">
              <Icon size={28} />
            </span>
            <h2 className="font-semibold">
              {query
                ? "No matches found"
                : `No ${title.toLowerCase() === "calendar" ? "events on this day" : title.toLowerCase()} here yet`}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {query
                ? "Try another search."
                : `Add a ${single} to get started.`}
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-4 ${kind === "contacts" || kind === "notes" ? "sm:grid-cols-2 xl:grid-cols-3" : ""}`}
          >
            {filtered.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm"
                style={
                  kind === "notes"
                    ? {
                        borderTopColor: item.color || "#e2e8f0",
                        borderTopWidth: "4px",
                      }
                    : undefined
                }
              >
                <div className="flex items-start gap-3">
                  {kind === "contacts" && (
                    <Avatar initials={initials(item.name)} />
                  )}
                  <div className="min-w-0 flex-1">
                    <h2
                      className={`break-words text-sm font-semibold ${item.done ? "text-slate-400 line-through" : ""}`}
                    >
                      {item.name || item.title || "Untitled note"}
                    </h2>
                    {kind === "contacts" && (
                      <>
                        <p className="mt-1 break-all text-xs text-slate-500">
                          {item.email}
                        </p>
                        <p className="mt-2 text-xs text-slate-400">
                          {[item.company, item.phone]
                            .filter(Boolean)
                            .join(" · ") || "No additional details"}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] capitalize text-slate-600">
                            {item.scope || "personal"}
                          </span>
                          {item.source === "zoho_books" && (
                            <span className="rounded-full bg-blue-50 px-2 py-1 text-[11px] text-blue-700">
                              Zoho Books · Read only
                            </span>
                          )}
                        </div>
                        {item.notes && (
                          <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-xs text-slate-500">
                            {item.notes}
                          </p>
                        )}
                      </>
                    )}
                    {kind === "tasks" && (
                      <>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <label
                            className="sr-only"
                            htmlFor={`task-status-${item.id}`}
                          >
                            Status for {item.title}
                          </label>
                          <select
                            id={`task-status-${item.id}`}
                            aria-label={`Status for ${item.title}`}
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${item.status === "completed" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : item.status === "in_progress" ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 bg-slate-50 text-slate-600"}`}
                            value={item.status || "todo"}
                            onChange={(event) =>
                              dispatch(
                                saveWorkspaceItem({
                                  collection,
                                  item: {
                                    ...item,
                                    status: event.target.value,
                                  },
                                }),
                              )
                                .unwrap()
                                .catch((error) =>
                                  reportError(dispatch, error),
                                )
                            }
                          >
                            {taskStatuses.slice(1).map(([value, label]) => (
                              <option value={value} key={value}>
                                {label}
                              </option>
                            ))}
                          </select>
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs capitalize text-slate-500">
                            {item.priority || "normal"} priority
                          </span>
                        </div>
                        <p
                          className={`mt-2 text-xs ${item.status !== "completed" && item.due && item.due < localDate(new Date()) ? "text-red-500" : "text-slate-400"}`}
                        >
                          {item.due
                            ? `Due ${item.due}${item.status !== "completed" && item.due < localDate(new Date()) ? " · Overdue" : ""}`
                            : "No due date"}
                        </p>
                        {item.notes && (
                          <p className="mt-2 line-clamp-2 whitespace-pre-wrap text-xs text-slate-500">
                            {item.notes}
                          </p>
                        )}
                      </>
                    )}
                    {kind === "notes" && (
                      <>
                        {item.pinned && (
                          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-1 text-[11px] font-medium text-brand-600">
                            <Pin size={11} /> Pinned
                          </span>
                        )}
                        <p className="mt-3 line-clamp-6 whitespace-pre-wrap break-words text-sm leading-6 text-slate-500">
                          {item.body || "No additional note text."}
                        </p>
                      </>
                    )}
                    {kind === "calendar" && (
                      <>
                        <p className="mt-2 flex items-center gap-2 text-xs text-brand-600">
                          <Clock size={13} />
                          {item.date}
                          {item.endDate && item.endDate !== item.date
                            ? ` to ${item.endDate}`
                            : ""}
                          {" · "}
                          {eventTimeLabel(item)}
                        </p>
                        {item.location && (
                          <p className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                            <MapPin size={13} />
                            {item.location}
                          </p>
                        )}
                        {item.description && (
                          <p className="mt-3 whitespace-pre-wrap text-sm text-slate-500">
                            {item.description}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col">
                    {kind === "notes" && (
                      <IconButton
                        icon={Pin}
                        label={`${item.pinned ? "Unpin" : "Pin"} ${item.title || "note"}`}
                        onClick={() =>
                          dispatch(
                            saveWorkspaceItem({
                              collection,
                              item: { ...item, pinned: !item.pinned },
                            }),
                          )
                            .unwrap()
                            .catch((error) => reportError(dispatch, error))
                        }
                      />
                    )}
                    <IconButton
                      icon={Pencil}
                      label={`Edit ${item.name || item.title || "note"}`}
                      disabled={
                        item.readOnly || (item.scope === "company" && !isAdmin)
                      }
                      onClick={() => setEditor(item)}
                    />
                    <IconButton
                      icon={Trash2}
                      label={`Delete ${item.name || item.title || "note"}`}
                      disabled={
                        item.readOnly || (item.scope === "company" && !isAdmin)
                      }
                      onClick={() => setConfirm(item)}
                    />
                  </div>
                </div>
                {kind === "contacts" && (
                  <button
                    className="mt-4 flex items-center gap-2 text-xs font-medium text-brand-600 hover:underline"
                    onClick={() => dispatch(composeOpened({ to: item.email }))}
                  >
                    <Mail size={14} />
                    Send message
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
      {editor && (
        <WorkspaceEditor
          collection={collection}
          initial={editor}
          items={items}
          onSave={save}
          onClose={() => setEditor(null)}
        />
      )}
      {confirm && (
        <ConfirmDialog
          title={`Delete ${single}?`}
          description={`“${confirm.name || confirm.title}” will be permanently removed from this server.`}
          confirmLabel="Delete"
          onClose={() => setConfirm(null)}
          onConfirm={async () => {
            try {
              await dispatch(
                deleteWorkspaceItem({ collection, id: confirm.id }),
              ).unwrap();
            } catch (error) {
              reportError(dispatch, error);
              return;
            }
            setConfirm(null);
            dispatch(
              notify({
                text: `${single[0].toUpperCase() + single.slice(1)} deleted.`,
              }),
            );
          }}
        />
      )}
    </div>
  );
}
