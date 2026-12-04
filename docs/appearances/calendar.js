"use strict";

const localDay = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit"
});
const monthLabel = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", year: "numeric", month: "long"
});
const dayLabel = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC", weekday: "long", month: "long", day: "numeric"
});

function chicagoDate() {
  const parts = Object.fromEntries(localDay.formatToParts(new Date()).map(part => [part.type, part.value]));
  return parts.year + "-" + parts.month + "-" + parts.day;
}

async function loadCalendar() {
  const response = await fetch("./stops.html");
  if (!response.ok) return;

  const schedule = new DOMParser().parseFromString(await response.text(), "text/html");
  const source = schedule.getElementById("confirmed-stops");
  if (!source) return;

  const stops = Array.from(source.children, entry => ({
    entry, start: entry.querySelector("time[datetime]").dateTime
  })).sort((a, b) => a.start.localeCompare(b.start));

  const monthHeading = document.getElementById("month-heading");
  const days = document.getElementById("days");
  const agenda = document.getElementById("monthly-stops");
  const empty = document.getElementById("empty-month");
  const nextStop = document.getElementById("next-stop");
  let today = chicagoDate();
  let month = new Date(today.slice(0, 7) + "-01T12:00:00Z");

  function showMonth() {
    const prefix = month.toISOString().slice(0, 7);
    const counts = new Map();
    monthHeading.textContent = monthLabel.format(month);
    agenda.replaceChildren();
    for (const stop of stops.filter(stop => stop.start.startsWith(prefix))) {
      const key = stop.start.slice(0, 10);
      const item = document.importNode(stop.entry, true);
      if (!counts.has(key)) {
        item.id = "stop-" + key;
        item.tabIndex = -1;
      }
      agenda.append(item);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    empty.hidden = counts.size > 0;
    empty.textContent = stops.length
      ? "No trailer stops announced for " + monthLabel.format(month) + "."
      : "We’re planning our first trailer stop. Dates, locations, and serving hours will appear here once confirmed.";

    days.replaceChildren();
    const firstWeekday = month.getUTCDay();
    const lastDay = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
    const weeks = Math.ceil((firstWeekday + lastDay) / 7);
    for (let week = 0; week < weeks; week++) {
      const row = days.insertRow();
      for (let weekday = 0; weekday < 7; weekday++) {
        const cell = row.insertCell();
        const day = 7 * week + weekday - firstWeekday + 1;
        if (day < 1 || day > lastDay) continue;
        const key = prefix + "-" + String(day).padStart(2, "0");
        const count = counts.get(key);
        const digit = document.createElement(count ? "a" : "span");
        digit.textContent = String(day);
        if (count) {
          digit.href = "#stop-" + key;
          const label = dayLabel.format(new Date(key + "T12:00:00Z"));
          digit.setAttribute("aria-label", label + ", " + count + (count === 1 ? " stop" : " stops"));
        }
        if (key === today) digit.setAttribute("aria-current", "date");
        cell.append(digit);
      }
    }
    const next = stops.find(stop => stop.start.slice(0, 10) >= today);
    nextStop.hidden = !next || next.start.startsWith(prefix);
    if (!nextStop.hidden) {
      nextStop.dataset.date = next.start.slice(0, 10);
      nextStop.textContent = nextStop.dataset.date === today ? "Today’s appearances" :
        "Next appearance · " + dayLabel.format(new Date(nextStop.dataset.date + "T12:00:00Z"));
    }
  }

  function moveMonth(offset) {
    month.setUTCMonth(month.getUTCMonth() + offset);
    showMonth();
  }
  document.getElementById("previous").addEventListener("click", () => moveMonth(-1));
  document.getElementById("next").addEventListener("click", () => moveMonth(1));
  document.getElementById("current").addEventListener("click", () => {
    today = chicagoDate();
    month = new Date(today.slice(0, 7) + "-01T12:00:00Z");
    showMonth();
  });
  nextStop.addEventListener("click", () => {
    const key = nextStop.dataset.date;
    month = new Date(key.slice(0, 7) + "-01T12:00:00Z");
    showMonth();
    document.getElementById("stop-" + key).focus();
  });

  showMonth();
  document.getElementById("calendar").hidden = false;
  document.getElementById("schedule-fallback").hidden = true;
}

// The link to the full schedule remains usable if the calendar cannot load.
loadCalendar().catch(() => {});
