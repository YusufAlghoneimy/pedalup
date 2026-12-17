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
(The person who finishes Task 2 writes this.)
