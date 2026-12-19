# Privacy & Data Handling

- **Offline-First Local Storage**: Favorites, recently viewed elements, custom collections, flashcard spaced-repetition schedules, completed lessons, quiz history, theme, language, and AI tutor conversation history are stored locally on your device using `localStorage`. You can clear quiz history, flashcards, and chat history inside the app at any time.
- **No Accounts or Tracking**: This application does not require user accounts and does not include analytics trackers or telemetry panels.
- **AI Chemistry Assistant (Optional)**: Only when you explicitly send a question (or attach an image) in the AI Tutor view is that request sent to `/api/assistant/ask` and forwarded server-side to the Gemini API with `store: false`. No API keys are stored in the browser or Android package.
- **Exports**: Element JSON/CSV exports are generated locally in memory and never uploaded.
