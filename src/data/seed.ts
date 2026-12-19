import { addDays, dayOf } from "../domain/dates";
import type { Issue, Member, Priority, Project, Status, WorkspaceData } from "../domain/types";

const members: Member[] = [
  { id: "m-ines", name: "Ines Carvalho", role: "Product lead", email: "ines@workstream.example", capacity: 5 },
  { id: "m-tomas", name: "Tomas Lindgren", role: "Frontend engineer", email: "tomas@workstream.example", capacity: 6 },
  { id: "m-aiko", name: "Aiko Mori", role: "Product designer", email: "aiko@workstream.example", capacity: 5 },
  { id: "m-dele", name: "Dele Okafor", role: "Backend engineer", email: "dele@workstream.example", capacity: 6 },
  { id: "m-priya", name: "Priya Raman", role: "Data engineer", email: "priya@workstream.example", capacity: 3 },
  { id: "m-luca", name: "Luca Ferri", role: "Quality engineer", email: "luca@workstream.example", capacity: 5 },
  { id: "m-noor", name: "Noor Haddad", role: "Mobile engineer", email: "noor@workstream.example", capacity: 5 },
];

type ProjectSeed = Omit<Project, "createdAt"> & { age: number };
const projects: ProjectSeed[] = [
  { id: "p-harbor", key: "HRB", name: "Harbor booking portal", description: "Berth reservations for visiting boats, with live availability and online payment.", memberIds: ["m-ines", "m-tomas", "m-aiko", "m-dele"], age: 96 },
  { id: "p-field", key: "FLD", name: "Field crew app", description: "A mobile app for maintenance crews who often work without a connection.", memberIds: ["m-noor", "m-aiko", "m-dele", "m-luca"], age: 71 },
  { id: "p-meter", key: "MTR", name: "Meter data pipeline", description: "Hourly water meter readings, from collection to the reports that utilities rely on.", memberIds: ["m-priya", "m-dele", "m-luca"], age: 58 },
  { id: "p-site", key: "WEB", name: "Public website refresh", description: "A faster, accessible website with content that departments can edit themselves.", memberIds: ["m-ines", "m-aiko", "m-tomas"], age: 34 },
];

type CommentRow = [author: string, body: string, hoursAgo: number];
type Row = [
  project: string,
  title: string,
  description: string,
  status: Status,
  priority: Priority,
  assignee: string | null,
  labels: string[],
  due: number | null,
  age: number,
  touched: number,
  comments?: CommentRow[],
];

/** `due` and `age` are in days from the first launch; `touched` is in hours before it. */
const rows: Row[] = [
  ["p-harbor", "Show berth availability on a month calendar", "Visitors should see which berths are free before they choose dates.\n\nInclude draught and length limits in the day details.", "done", "high", "m-tomas", ["calendar", "frontend"], -20, 88, 412],
  ["p-harbor", "Take card payments when a berth is reserved", "Charge a deposit at booking and the remainder on arrival.", "done", "urgent", "m-dele", ["payments", "api"], -12, 80, 260, [["m-ines", "Finance confirmed the deposit is 20 percent.", 300]]],
  ["p-harbor", "Send a confirmation email with arrival instructions", "The harbor office receives many calls about where to moor. The email should answer them.", "done", "medium", "m-dele", ["email"], -6, 64, 150],
  ["p-harbor", "Reservation totals are wrong across a season change", "A stay that starts in the low season and ends in the high season is charged entirely at the low rate.", "in-progress", "urgent", "m-dele", ["bug", "payments"], -1, 9, 2, [["m-ines", "Two customers were undercharged last weekend. Can we fix this before Friday?", 30], ["m-dele", "Found it: the rate is read once for the arrival date. I am splitting the stay by season.", 2]]],
  ["p-harbor", "Let the harbor office block berths for maintenance", "Blocked berths should disappear from search at once.", "in-progress", "high", "m-tomas", ["frontend", "office"], 4, 21, 7],
  ["p-harbor", "Keyboard support in the date range picker", "Arrow keys move by day, Page Up and Page Down by month.", "in-review", "high", "m-tomas", ["accessibility", "frontend"], 2, 18, 5, [["m-aiko", "Focus should stay on the same weekday when the month changes.", 11]]],
  ["p-harbor", "Design the cancellation flow", "Guests can cancel up to 48 hours ahead. Show the refund before they confirm.", "in-review", "medium", "m-aiko", ["design"], 6, 25, 26],
  ["p-harbor", "Add a waiting list for full weekends", "Offer a freed berth to the first person on the list for two hours.", "todo", "medium", "m-ines", ["calendar"], 18, 30, 96],
  ["p-harbor", "Show prices in the visitor's currency", "Display only. Charges stay in the local currency.", "backlog", "low", null, ["payments"], null, 45, 520],
  ["p-harbor", "Export monthly occupancy for the harbor board", "A spreadsheet with one row for each berth and day is enough.", "backlog", "low", "m-ines", ["reports", "office"], null, 40, 330],

  ["p-field", "Store work orders on the device", "Crews need today's orders, including photos, without a connection.", "done", "urgent", "m-noor", ["offline"], -15, 66, 290],
  ["p-field", "Scan equipment tags with the camera", "Tags are often dirty, so accept partial reads and let people correct them.", "done", "high", "m-noor", ["camera"], -9, 52, 190],
  ["p-field", "Resolve conflicts when two people edit one order", "Keep both notes. For the status, the later change wins and the earlier one is listed in the history.", "in-progress", "urgent", "m-noor", ["offline", "api"], 1, 28, 3, [["m-luca", "I can reproduce a lost note with two phones in flight mode. Steps are in the test plan.", 20]]],
  ["p-field", "Photos upload twice after a weak connection", "The retry starts before the first request has timed out.", "in-progress", "high", "m-dele", ["bug", "offline"], -3, 12, 16],
  ["p-field", "Large touch targets for use with gloves", "At least 56 pixels for everything on the order screen.", "in-review", "medium", "m-aiko", ["design", "accessibility"], 3, 19, 22],
  ["p-field", "Test plan for flight mode and slow networks", "Cover losing the connection at each step of an order.", "in-review", "medium", "m-luca", ["testing", "offline"], 5, 24, 44],
  ["p-field", "Show the route to the next work order", "Open the map app that is installed on the phone.", "todo", "medium", "m-noor", ["maps"], 12, 33, 120],
  ["p-field", "Battery drains while the app is in the background", "Location updates continue after the shift has ended.", "todo", "high", "m-noor", ["bug"], 7, 6, 31],
  ["p-field", "Voice notes on work orders", "Typing is slow outdoors in winter.", "backlog", "low", null, ["offline"], null, 50, 610],
  ["p-field", "Sign an order on the screen", "The customer signs when the work is complete.", "backlog", "medium", "m-aiko", ["design"], 30, 37, 400],

  ["p-meter", "Collect readings every hour from both gateways", "Run the two gateways side by side until the old one is retired.", "done", "urgent", "m-priya", ["ingestion"], -25, 55, 480],
  ["p-meter", "Reject readings that go backwards", "Keep them apart for review instead of discarding them.", "done", "high", "m-priya", ["ingestion", "quality"], -14, 44, 310],
  ["p-meter", "Alert when a gateway is silent for two hours", "Send one message for each gateway, not one for each meter.", "done", "high", "m-dele", ["alerts"], -4, 36, 105],
  ["p-meter", "Fill gaps from the daily summary file", "Mark filled values so that reports can show them differently.", "in-progress", "high", "m-priya", ["ingestion", "quality"], 2, 17, 9, [["m-priya", "The summary file arrives at 06:00, so gaps can stay open until the morning.", 9]]],
  ["p-meter", "Daily report is late when a partition is large", "The report has to be ready at 07:00. Last week it finished at 07:40 twice.", "in-progress", "urgent", "m-priya", ["bug", "reports"], -2, 8, 4, [["m-dele", "Most of the time goes into one join. I can pair with you on it tomorrow.", 14]]],
  ["p-meter", "Compare totals with the old system for one month", "Differences above half a percent need an explanation.", "in-review", "high", "m-luca", ["testing", "quality"], 1, 26, 18],
  ["p-meter", "Document the reading format for utilities", "Include an example for every optional field.", "todo", "medium", "m-priya", ["docs"], 10, 22, 73],
  ["p-meter", "Detect likely leaks from night-time use", "A constant flow between 02:00 and 04:00 is a useful first signal.", "todo", "medium", "m-priya", ["reports"], 24, 31, 210],
  ["p-meter", "Keep raw readings for seven years", "Ask the legal team which fields have to be removed first.", "backlog", "medium", "m-dele", ["compliance"], 45, 41, 370],

  ["p-site", "Agree on the new page structure", "Four main sections instead of eleven.", "done", "high", "m-ines", ["content"], -10, 32, 230],
  ["p-site", "Colors and type that meet contrast requirements", "Check every pair in both themes.", "done", "medium", "m-aiko", ["design", "accessibility"], -5, 29, 130],
  ["p-site", "Build the page templates", "Landing page, article, service page and contact page.", "in-progress", "high", "m-tomas", ["frontend"], 5, 20, 1, [["m-aiko", "The article template looks right. Could the summary be a little shorter?", 6]]],
  ["p-site", "Make forms usable with a screen reader", "Errors have to be announced and linked to their fields.", "todo", "high", "m-tomas", ["accessibility", "frontend"], 8, 15, 52],
  ["p-site", "Move 340 articles to the new editor", "Start with the 50 pages that receive most visits.", "todo", "medium", "m-ines", ["content"], 21, 23, 88],
  ["p-site", "Redirect addresses from the old website", "Old links appear in printed letters, so they need to work for years.", "todo", "high", null, ["api"], 14, 14, 160],
  ["p-site", "Search across articles and services", "People search for services by everyday words, not by department names.", "backlog", "medium", "m-tomas", ["frontend"], 35, 27, 270],
];

/** Realistic data for the first launch, dated relative to `now` so that it always looks current. */
export function createSeed(now: Date): WorkspaceData {
  const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();
  const issues = rows.map(([projectId, title, description, status, priority, assigneeId, labels, due, age, touched, comments = []], i): Issue => {
    const id = `WS-${101 + i}`;
    return {
      id,
      title,
      description,
      projectId,
      assigneeId,
      priority,
      status,
      labels,
      dueDate: due === null ? null : dayOf(addDays(now, due)),
      comments: comments.map(([authorId, body, hours], n) => ({ id: `${id}-c${n + 1}`, authorId, body, createdAt: hoursAgo(hours) })),
      createdAt: hoursAgo(age * 24),
      updatedAt: hoursAgo(touched),
    };
  });
  return { members, projects: projects.map(({ age, ...project }) => ({ ...project, createdAt: hoursAgo(age * 24) })), issues };
}
