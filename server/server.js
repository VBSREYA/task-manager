const taskRoutes = require('./routes/tasks');
const authRoutes = require('./routes/auth');
const express = require('express');
const cors = require('cors');

const app = express();

require('./database'); // connects DB

app.use(cors());
app.use(express.json());
app.use('/auth', authRoutes);
app.use('/tasks', taskRoutes);


app.get("/", (req, res) => {
  res.send("API running");
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});