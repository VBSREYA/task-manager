const express = require('express');
const router = express.Router();
const db = require('../database');

// CREATE TASK
router.post('/', (req, res) => {
  const { title, status, userId } = req.body;

  db.run(
    "INSERT INTO tasks (title, status, userId) VALUES (?, ?, ?)",
    [title, status, userId],
    function (err) {
      if (err) return res.send(err);
      res.send({ id: this.lastID, message: "Task created" });
    }
  );
});

// GET ALL TASKS
router.get('/', (req, res) => {
  db.all("SELECT * FROM tasks", [], (err, rows) => {
    res.send(rows);
  });
});

// UPDATE TASK
router.put('/:id', (req, res) => {
  const { title, status } = req.body;

  db.run(
    "UPDATE tasks SET title = ?, status = ? WHERE id = ?",
    [title, status, req.params.id],
    function (err) {
      if (err) return res.send(err);
      res.send("Task updated");
    }
  );
});

// DELETE TASK
router.delete('/:id', (req, res) => {
  db.run(
    "DELETE FROM tasks WHERE id = ?",
    [req.params.id],
    function (err) {
      if (err) return res.send(err);
      res.send("Task deleted");
    }
  );
});

module.exports = router;