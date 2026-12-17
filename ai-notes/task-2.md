# Task 2: Login, Register, Profile and stats

Read `ai-notes/README.md` first.

**Stories:** US-001 (register), US-003 (login), US-021 (profile and ride stats)
**Your pages:** `src/pages/Login.jsx`, `src/pages/Register.jsx`, `src/pages/Profile.jsx`
**Branch:** `feature/m4-task2-auth-profile`

## Login (`/login`)
- The page already works (Task 1). Finish it: the final design and clear messages.
- Calls `login(email, password)` from `useAuth()`. It posts `POST /api/auth/login` `{ email, password }` and returns `{ token, user: { id, email, role } }`.
- Messages: 401 "Invalid email or password", 403 "Account locked until ..." (5 wrong tries lock a rider for 15 minutes), no connection. Show the API's text with `errorMessage(err)`.
- After login: admin goes to `/admin/stats`, rider goes to `/stations` (keep the existing redirect code, including `location.state.from`).
- Logged-out pages have no sidebar; the "Pedal Up" wordmark is already shown above your card.

## Register (`/register`)
- `POST /api/auth/register` `{ email, password }` gives `201 { rider_id, giu_email, email_verified, referral_code, role }`. It does not log in, so log in right after with the same e-mail and password, then go to `/stations`.
- Check in the form before sending: e-mail must end in `@giu-uni.de`, password at least 8 characters.
- Messages: 400 "A GIU e-mail (@giu-uni.de) is required", 409 "Email already registered".
- A link back to Login.

## Profile and stats (`/profile`, riders)
- `GET /api/users/me` gives `{ rider_id, giu_email, full_name, phone, email_verified, referral_code, role }`.
- `PATCH /api/users/me` with `{ name, phone }` (either or both). Note: the field is `name` in the request and `full_name` in the answer. 400 if a field is empty or too long.
- `GET /api/users/me/stats` gives `{ total_km, co2_kg, kcal }`. Show three big number cards (`.card` + `.number`): kilometres ridden, CO2 saved (kg), calories (kcal).
- Show the referral code. Saving shows a short confirmation next to the button.

## Done when
- A new `@giu-uni.de` rider can register, lands on `/stations` logged in, edits name and phone on `/profile`, and sees the three totals.
- Wrong e-mail domain, used e-mail, wrong password and no server each show a clear sentence.

## What was built
- **Login** (`/login`) and **Register** (`/register`) are box-office tickets. After a correct log in or sign up a rubber stamper comes down on the ticket and leaves a red "Admitted" mark, with one stamp sound exactly when the rubber touches (360 ms). Then the app rises from the bottom and pushes the ticket page up, passes the top once and settles (600 ms), with ink speed lines above the rising edge and a soft whoosh timed to its fastest moment. The whole moment is `STAMP_MS` (1300 ms) plus the slide. It also plays when the device asks for reduced motion (the team's choice: one short moment, only after the rider's own click).
- Register checks the e-mail and password as the rider leaves each box, then registers, logs in and goes to `/stations`. If the account is made but the log in after it fails, the page says so and links to Login.
- Login shows the lock time in plain words for a 403 ("You can log in again at 4:57 PM").
- **Profile** (`/profile`): three total cards, then the "Rider pass" ticket with name and phone (only changed fields are sent, "Saved" appears next to the button) and the referral code on the stub with a Copy code button. Admins see a short "Admin account" card instead.

Reusable pieces:
- `src/components/ticket/Ticket.jsx`: `<Ticket stub={...}>main part</Ticket>`. The stub is optional. Use it only where a ticket makes sense (a pass, a receipt), not for every card.
- `src/components/ticket/Stamp.jsx`: `<Stamp date={ticketDate()} />`, placed inside a ticket. Keep it for moments the rider caused, never on page load.
- `src/components/ticket/ticketDate.js`: `ticketDate()` gives "17 Dec 2026".
- `src/motion/slideIntoApp.js`: `slideIntoApp(go)` runs `go()` inside the slide (`slide.css`, speed lines in `slideFx.js`). Used only after Login and Register. Normal page changes do not slide.
- `src/sound/sound.js`: `play('click' | 'stamp' | 'whoosh', delaySeconds)`. Sounds are decoded early (Web Audio) so they land on time. Every button and link already pops through one listener, so pages add nothing. It stays silent for disabled or busy buttons, the sidebar link of the page you are on, and fast repeated clicks. Give a button `data-sound="none"` to keep it silent (Login and Register's submit buttons do, so the stamp is the only sound there). Do not add more sounds without asking the team; files and licences are in `public/sounds/CREDITS.md`.
- `src/sound/SoundToggle.jsx`: the Sound on/off button (sidebar and under the login ticket). The choice is kept in this browser.
- `src/components/PasswordField.jsx`: password box with a Show/Hide button.
- `src/pages/authHelpers.js`: `isGiuEmail`, `MIN_PASSWORD`, `loginMessage(err)`, `STAMP_MS`.

Shared files changed (small):
- `AuthContext.jsx` now also gives `checkLogin(email, password)`: it saves the token but only switches the app to logged in when you call the `finish()` it returns. `login()` works as before.
- `main.jsx`: one line loads the sounds and starts the button pop.
- `Sidebar.jsx`: the Sound on/off button above Log out.
- `base.css`: `.button:hover` no longer moves the button; it only deepens the shadow. Pressing still pushes it in.
- `layout.css`: the sidebar never scrolls. It is exactly the window's height and its sizes follow the height (vh), so every link fits from about 480 px tall up. The link of the page you are on cannot be pressed again.
