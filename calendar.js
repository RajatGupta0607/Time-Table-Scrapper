import fs from "fs";
import http from "http";
import { google } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/calendar"];
const TOKEN_PATH = "token.json";

async function openBrowser(url) {
  const { default: open } = await import("open");
  await open(url);
}

export async function authorize() {
  const credentials = JSON.parse(fs.readFileSync("credentials.json"));
  const { client_id, client_secret, redirect_uris } = credentials.installed;

  const auth = new google.auth.OAuth2(
    client_id,
    client_secret,
    redirect_uris[0]
  );

  if (fs.existsSync(TOKEN_PATH)) {
    auth.setCredentials(JSON.parse(fs.readFileSync(TOKEN_PATH)));
    return auth;
  }

  const url = auth.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
  });

  console.log("Authorize this app:", url);
  await openBrowser(url);

  return new Promise((resolve, reject) => {
    const server = http
      .createServer(async (req, res) => {
        if (req.url.indexOf("/oauth2callback") > -1) {
          const url = new URL(req.url, "http://localhost:3000");
          const code = url.searchParams.get("code");

          res.end("Authorization successful! You can close this tab.");
          server.close();

          try {
            const { tokens } = await auth.getToken(code);
            auth.setCredentials(tokens);

            fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens));
            console.log("✅ Token stored to ", TOKEN_PATH);

            resolve(auth);
          } catch (error) {
            reject(error);
          }
        }
      })
      .listen(3000, () => {
        console.log("Listening on http://localhost:3000");
      });
  });
}

export async function addEvent(auth, event) {
  const calendar = google.calendar({ version: "v3", auth });
  await calendar.events.insert({
    calendarId: "primary",
    resource: event,
  });
}

export async function eventExists(auth, cls, date) {
  const calendar = google.calendar({ version: "v3", auth });

  const startOfDay = date.startOf("day").toISOString();
  const endOfDay = date.endOf("day").toISOString();

  const res = await calendar.events.list({
    calendarId: "primary",
    timeMin: startOfDay,
    timeMax: endOfDay,
    singleEvents: true,
    privateExtendedProperty: [
      "source=sicsr-timetable",
      `classTitle=${cls.title}`,
      `date=${date.format("YYYY-MM-DD")}`,
      `startTime=${cls.startTime}`,
    ],
  });

  return res.data.items && res.data.items.length > 0;
}
