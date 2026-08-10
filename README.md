# Focus Flow

A minimal Pomodoro-style focus timer, built with plain HTML, CSS, and JavaScript — no build step, no dependencies.

## Features

- 🍅 **Focus / Short Break / Long Break** timer modes (25 / 5 / 15 minutes)
- ✅ **Task list** — add tasks, select one to focus on, mark done, delete
- 🔥 **Day streak** tracking and a **sessions today** counter, persisted in `localStorage`
- 🎉 A little confetti celebration when a focus session completes
- 🌗 Automatic light/dark theme based on system preference

## Running locally

This is a static site, so any local web server works. A ready-made one is included:

```powershell
./serve.ps1
```

This starts a server at [http://localhost:5173](http://localhost:5173) (pass `-Port` to use a different port).

Alternatively, open `index.html` directly in a browser, or serve the folder with any static file server of your choice.

## Project structure

| File         | Purpose                                  |
| ------------ | ----------------------------------------- |
| `index.html` | App markup                                |
| `style.css`  | Styling and light/dark theme variables    |
| `app.js`     | Timer logic, task management, persistence |
| `serve.ps1`  | Tiny local dev server (PowerShell)        |

All state (tasks, streak, session counts) is stored in the browser's `localStorage` under the `focusFlow.v1` key — nothing is sent to a server.
