const express = require('express');
const app = express();
const cors = require('cors');
const crypto = require('crypto'); // Built-in Node module for unique IDs
require('dotenv').config();

app.use(cors());
app.use(express.static('public'));

// Crucial body-parsing middlewares for form data processing
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// In-memory Database mock
const users = [];
const exercises = {}; // Keyed by User ID: _id -> Array of exercises

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html');
});

// 2. & 3. POST /api/users - Create a new user
app.post('/api/users', (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: 'Username is required' });

  const newUser = {
    username,
    _id: crypto.randomBytes(12).toString('hex') // Unique ID similar to MongoDB ObjectId
  };

  users.push(newUser);
  exercises[newUser._id] = []; // Initialize log collection for this user

  res.json(newUser);
});

// 4., 5. & 6. GET /api/users - Get array of all users
app.get('/api/users', (req, res) => {
  res.json(users);
});

// 7. & 8. POST /api/users/:_id/exercises - Add an exercise row
app.post('/api/users/:_id/exercises', (req, res) => {
  const { _id } = req.params;
  const { description, duration, date } = req.body;

  const user = users.find(u => u._id === _id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  // Fallback to today if date is omitted or empty
  let exerciseDate = date ? new Date(date) : new Date();
  
  // Guard against Invalid Date syntax
  if (isNaN(exerciseDate.getTime())) {
    exerciseDate = new Date();
  }

  const newExercise = {
    description: String(description),
    duration: Number(duration),
    date: exerciseDate.toDateString() // Required FCC specific format
  };

  exercises[_id].push(newExercise);

  // Expected structured response type
  res.json({
    _id: user._id,
    username: user.username,
    description: newExercise.description,
    duration: newExercise.duration,
    date: newExercise.date
  });
});

// 9., 10., 11., 12., 13., 14., 15. & 16. GET /api/users/:_id/logs - Retrieve full/filtered activity log
app.get('/api/users/:_id/logs', (req, res) => {
  const { _id } = req.params;
  const { from, to, limit } = req.query;

  const user = users.find(u => u._id === _id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  let log = [...(exercises[_id] || [])];

  // Apply 'from' filter (yyyy-mm-dd format parsing)
  if (from) {
    const fromDate = new Date(from);
    log = log.filter(ex => new Date(ex.date) >= fromDate);
  }

  // Apply 'to' filter (yyyy-mm-dd format parsing)
  if (to) {
    const toDate = new Date(to);
    log = log.filter(ex => new Date(ex.date) <= toDate);
  }

  // Apply 'limit' filter (Truncate array length manually)
  if (limit) {
    log = log.slice(0, parseInt(limit, 10));
  }

  res.json({
    _id: user._id,
    username: user.username,
    count: log.length,
    log: log
  });
});

const listener = app.listen(process.env.PORT || 3000, () => {
  console.log('Your app is listening on port ' + listener.address().port);
});