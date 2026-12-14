# My Planner

A daily planner I built to replace the custom to-do setup I kept rebuilding in Notion. Your day is split into categories, every task gets an urgency from 1 to 10, and the most urgent ones always float to the top.

Built with plain HTML, CSS and JavaScript. No frameworks, no build step, no backend.

**Live demo:** _add your link here_

![screenshot](screenshot.png)

## Why I made it

My Notion planner worked, but I was constantly copying yesterday's tasks, reordering lists by hand and digging through pages to find what was urgent. I wanted a page that opens straight to today and sorts itself. It was also a good excuse to learn web development properly instead of only following tutorials.

## What it does

- **Day view** with a date header and arrows to move between days
- **Custom categories**: start with Academic, Non acad and Self work, then add, rename, recolor or delete your own
- **Urgency from 1 to 10**: tasks sort highest first, and tasks with no number count as 5
- **Quick urgency shortcut**: type `Finish report !8` and the `!8` becomes the urgency
- **Nested subtasks** to any depth
- **Progress count** on every category (for example 3/7 done)
- **Saves automatically** in your browser, so your tasks are still there after a refresh

## Running it

1. Download or clone this repo
2. Keep `index.html`, `style.css` and `script.js` in the same folder
3. Open `index.html` in your browser

If you use VS Code, the Live Server extension refreshes the page every time you save.

## How it works

Tasks are stored in a JavaScript object, saved to `localStorage` as JSON and keyed by date (for example `"2026-12-14"`). A task looks like this:

```js
{ id, text, done, urgency, categoryId, children: [] }
```

Subtasks live in `children`, and a function that calls itself draws them at any depth. Sorting is a single `sort()` that puts unfinished tasks first and then compares urgency, with `null` treated as 5.

## Things to know

- Data lives in one browser on one device. Your phone and laptop won't share tasks yet.
- Clearing your browser data clears your planner.
- Deleting a category also deletes its tasks on every day.

## Files

| File | What it does |
|---|---|
| `index.html` | Page structure |
| `style.css` | Dark theme, layout and styling |
| `script.js` | Tasks, categories, sorting, saving |

## What's next

- [ ] Backup: export and import as JSON
- [ ] Edit a task's text
- [ ] Collapse and expand subtasks
- [ ] Month view and a home dashboard (today, yesterday, tomorrow, urgent)
- [ ] Search across all days
- [ ] Installable on phones, and sync across devices

## License

MIT
