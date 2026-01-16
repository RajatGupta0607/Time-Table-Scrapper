import axios from "axios";
import { load } from "cheerio";

/* ---------------- CONFIG ---------------- */

const MY_CLASSES = ["bca sem vi div b", "bca sem vi (sa)", "bca sem vi (dsc)"];

const SLOT_DURATION_MIN = 60;

/* ---------------- HELPERS ---------------- */

function normalize(text) {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

function isMyClass(text) {
  const cleaned = normalize(text);
  return MY_CLASSES.some((cls) => cleaned.includes(cls));
}

/* ---------------- SCRAPER ---------------- */

async function scrapeMyClasses(year, month, day) {
  const url = `http://time-table.sicsr.ac.in/day.php?year=${year}&month=${month}&day=${day}`;
  const { data } = await axios.get(url);
  const $ = load(data);

  const results = [];

  /* ----------- GET ROOMS FROM THEAD ----------- */
  const rooms = [];

  $("#day_main thead th").each((_, th) => {
    const text = normalize($(th).text());
    if (text && !text.startsWith("time")) {
      // "401 (46)" → "401"
      rooms.push(text.split(" ")[0].trim());
    }
  });

  /* ----------- PROCESS BODY ROWS ----------- */
  $("#day_main tbody tr").each((i, row) => {
    const time = $(row).find("td.row_labels a").text().trim();
    if (!time) return;

    $(row)
      .find("td a")
      .each((i, cell) => {
        const anchor = $(cell);
        if (!anchor.length) return;

        const text = anchor.text().trim();
        if (!isMyClass(text)) return;

        const room = rooms[i - 1] || "Unknown";

        results.push({
          title: text.split("-").slice(1).join(" - ").trim(),
          room,
          startTime: time,
          durationMinutes: SLOT_DURATION_MIN,
        });
      });
  });

  return results;
}

export default scrapeMyClasses;

/* ----------- TESTING ----------- */
// (async () => {
//   console.log(await scrapeMyClasses(2026, 1, 1));
// })();
