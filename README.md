# ❄ Lumi

A daily planner I built to replace the Notion page I kept rebuilding every month. Tasks sit in categories, every task gets an urgency from 1 to 10, and the urgent stuff always floats to the top.

It's plain HTML, CSS and JavaScript on the front end, with Firebase for login and saving. No frameworks.

**Live site:** https://sodium-mya.github.io/Lumi-Task-Manager/

## Why I made it
 
My Notes planner worked, but I was always copying yesterday's tasks over and digging through pages to find what mattered. I wanted something that opens straight to today and sorts itself. It was also my first real web project, so I used it to learn how a website actually fits together.

## What it does

- **Home screen** with month cards, a big card for today, smaller ones for yesterday and tomorrow, and an Urgent box that pulls in anything marked 8 or higher from any day
- **Day view** where each category is a column. You start with Academic, Non acad and Self work, and you can add, rename or delete your own
- **Urgency from 1 to 10.** Tasks sort highest first, and a task with no number counts as 5. You can also type `!8` at the end of a task name to set it quickly
- **Subtasks** under any task, as deep as you like
- **The + button** for adding a task with a name, description, urgency, category and date in one go
- **Search** across every day, by task name or description
- **Month, year and all-years views** for moving around
- **Email login.** Your tasks save to your account and follow you between devices. If you don't log in, everything just saves in your browser

## How it works

Everything is stored as one JavaScript object: a list of categories, plus tasks grouped by date (like `"2026-12-14"`). A task looks like this:

```js
{ id, text, description, done, urgency, categoryId, children: [] }
```

Subtasks live in `children`, and a function that calls itself draws them at any depth. Sorting is one `sort()` call: unfinished tasks first, then higher urgency, with an empty urgency treated as 5. Each change is saved to `localStorage`, and also to Firestore if you're logged in.

## Rough edges

- The month view is a plain grid of days for now
- You can't edit a task's text after you create it, only delete it and add it again
- Deleting a category deletes its tasks on every day
- Without an account, your data only lives in that one browser

## Files

| File | What it does |
|---|---|
| `index.html` | Page structure, the side menu and the pop-up forms |
| `style.css` | Theme colors, layout and styling |
| `script.js` | Tasks, categories, views, search, login and saving |
| `firebase-config.js` | Your Firebase project settings |
