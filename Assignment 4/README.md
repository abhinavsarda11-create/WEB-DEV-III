# Lab 4 – Secure Connect and Communication Platform

**Course:** Web Dev III  
**Unit:** 4  
**Stack:** Node.js, Express.js, JWT, bcrypt, dotenv, Socket.IO

## 1. Features implemented

- Signup and login with password hashing using `bcrypt`.
- JWT creation and verification.
- Protected profile and Notes API routes.
- Role-based access control: normal users and an admin-only users endpoint.
- Notes CRUD: create, read all, read one, update, and delete.
- JWT-authenticated Socket.IO chat with rooms.
- Node.js `EventEmitter` events for signup, login, note creation, and chat messages.
- Environment variables managed with `dotenv`.
- Small browser interface to demonstrate signup, login, notes, and chat.

## 2. Important database note

To keep this lab runnable with the listed dependencies and without adding an unlisted database driver, this implementation uses a small JSON file datastore at `data/db.json`. It persists users, notes, and recent chat messages between restarts. This is suitable for a classroom demonstration, not production or concurrent multi-user deployment. If your instructor specifically requires MongoDB, the storage layer must be replaced with the MongoDB driver and connection configuration.

## 3. Requirements

- Node.js 18 or later
- npm

## 4. Setup

1. Extract the ZIP and open the project folder in VS Code.
2. Open the terminal in this folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to a new file named `.env`.
5. Set a private JWT secret in `.env`. Example:

   ```env
   PORT=5000
   JWT_SECRET=my_long_private_secret_for_lab_4
   JWT_EXPIRES_IN=1d
   ADMIN_EMAIL=admin@example.com
   ```

6. Start the server:

   ```bash
   npm start
   ```

7. Open `http://localhost:5000` in your browser.

The first signup using the exact `ADMIN_EMAIL` address becomes an admin. All other signups receive the `user` role. Do not allow users to choose their own role in a public signup form.

## 5. REST API endpoints

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/health` | No | Check server |
| POST | `/auth/signup` | No | Register a user |
| POST | `/auth/login` | No | Login and receive JWT |
| GET | `/auth/me` | Bearer token | View current user |
| POST | `/notes` | Bearer token | Create a note |
| GET | `/notes` | Bearer token | List own notes |
| GET | `/notes/:id` | Bearer token | Read one own note |
| PUT | `/notes/:id` | Bearer token | Update own note |
| DELETE | `/notes/:id` | Bearer token | Delete own note |
| GET | `/admin/users` | Admin Bearer token | List registered users |

### Signup request

`POST /api/auth/signup`

```json
{
  "username": "Victor",
  "email": "victor@example.com",
  "password": "123456"
}
```

Expected success response (the generated ID will differ):

```json
{
  "message": "User registered successfully",
  "user": {
    "id": "generated-user-id",
    "username": "Victor",
    "email": "victor@example.com",
    "role": "user"
  }
}
```

### Login request

`POST /api/auth/login`

```json
{
  "email": "victor@example.com",
  "password": "123456"
}
```

The response contains a JWT. Copy its `token` value for protected requests.

### Protected Notes request

`POST /api/notes`

Header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
Content-Type: application/json
```

Body:

```json
{
  "title": "My First Note",
  "content": "This is my first note for Web Dev III."
}
```

To list notes, send `GET /api/notes` with the same Bearer token. A request without a token returns:

```json
{
  "message": "No token provided"
}
```

### Update and delete

- `PUT /api/notes/NOTE_ID` with JSON fields `title` and/or `content`.
- `DELETE /api/notes/NOTE_ID`.

A user can only read, update, or delete notes that belong to that user.

## 6. Real-time chat

The browser interface connects to Socket.IO using the JWT returned by login.

Events:
- Client emits `join-room` with a room name.
- Server emits `joined-room` after joining.
- Client emits `chat-message` with `{ "room": "general", "text": "Hello" }`.
- Server broadcasts `chat-message` to that room.
- Server emits `chat-error` for invalid messages.

The server verifies the JWT during the Socket.IO handshake. Chat messages are also saved in the JSON datastore.

## 7. Event-driven features

`src/events.js` creates a Node.js `EventEmitter`. The application emits:
- `user:registered`
- `user:logged-in`
- `note:created`
- `chat:message`

These events are logged in the server terminal.

## 8. Suggested practical demonstration

1. Start the server and show the server-running message.
2. Register a normal user.
3. Log in and show the returned JWT.
4. Call `GET /api/notes` without a token and show the `401` response.
5. Call `POST /api/notes` with a valid token.
6. Call `GET /api/notes` with the token and show the saved note.
7. Update and delete a note.
8. Open the app in two browser tabs, log in as two users, join the `general` room, and exchange messages.
9. Register the configured admin email and call `/api/admin/users`. A normal user should receive `403 Access denied`.

## 9. Screenshots to capture for submission

The assignment PDF's expected outputs show signup/login responses (page 2), a protected Notes API rejecting a missing token and accepting a valid JWT (page 3), and Socket.IO chat activity (page 4). Capture your own screenshots of:

1. Signup response in Postman.
2. Login response showing the token.
3. Notes request without a token returning `401`.
4. Notes creation and list with a valid token.
5. Update/delete note responses.
6. Two browser tabs exchanging Socket.IO messages.
7. Server terminal showing EventEmitter logs.
8. Admin route success and normal-user access denied.

## 10. Security and limitations

- Passwords are stored as bcrypt hashes, never as plain text.
- JWTs are signed with a secret stored in `.env`.
- The server does not accept a role field from signup requests.
- Notes are scoped to their owner.
- Socket.IO connections require a valid JWT.
- Use HTTPS, stronger validation, rate limiting, a production database, and secure secret management before deploying a real application.
