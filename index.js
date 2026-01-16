import dayjs from "dayjs";
import scrapeMyClasses from "./scraper.js";
import { authorize, addEvent, eventExists } from "./calendar.js";

/* ---------------- MAIN LOGIC ---------------- */

(async () => {
  const auth = await authorize();

  for (let index = 1; index <= 6; index++) {
    const date = dayjs().add(index, "day");

    console.log(`\nFetching classes for ${date.format("YYYY-MM-DD")}...`);

    const classes = await scrapeMyClasses(
      date.year(),
      date.month() + 1,
      date.date()
    );

    console.log(
      `Found ${classes.length} classes for ${date.format("YYYY-MM-DD")}.`
    );

    if (classes.length === 0) continue;

    for (const cls of classes) {
      const exists = await eventExists(auth, cls, date);

      if (exists) {
        console.log(
          `Skipping duplicate: ${cls.title} at ${cls.startTime} in Room ${cls.room}`
        );
        continue;
      }

      const event = {
        summary: cls.title,
        location: `Room ${cls.room}`,
        description: "Auto-synced from SICSR timetable",
        start: {
          dateTime: `${date.format("YYYY-MM-DD")}T${cls.startTime}:00`,
          timeZone: "Asia/Kolkata",
        },
        end: {
          dateTime: dayjs(`${date.format("YYYY-MM-DD")}T${cls.startTime}:00`)
            .add(cls.durationMinutes, "minute")
            .format("YYYY-MM-DDTHH:mm:ss"),
          timeZone: "Asia/Kolkata",
        },

        extendedProperties: {
          private: {
            source: "sicsr-timetable",
            classTitle: cls.title,
            date: `${date.format("YYYY-MM-DD")}`,
            startTime: cls.startTime,
          },
        },
      };

      await addEvent(auth, event);
      console.log(`Added ${cls.title} at ${cls.startTime} in Room ${cls.room}`);
    }
  }
  console.log("Sync complete");
})();
