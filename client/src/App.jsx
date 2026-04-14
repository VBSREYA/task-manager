import { useEffect, useState } from 'react';
import api from './api';
import toast, { Toaster } from 'react-hot-toast';

function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [filter, setFilter] = useState("all");
  const [editingTask, setEditingTask] = useState(null);

  const fetchTasks = async () => {
    const res = await api.get('/tasks');
    setTasks(res.data);
  };

  const handleSubmit = async () => {
    if (!title.trim()) return toast.error("Enter a task!");

    if (editingTask) {
      await api.put(`/tasks/${editingTask.id}`, {
        ...editingTask,
        title,
        dueDate
      });
      toast.success("Task updated ✨");
      setEditingTask(null);
    } else {
      await api.post('/tasks', {
        title,
        status: "pending",
        dueDate,
        userId: 1
      });
      toast.success("Task added 🎉");
    }

    setTitle('');
    setDueDate('');
    fetchTasks();
  };

  const deleteTask = async (id) => {
    await api.delete(`/tasks/${id}`);
    toast("Task deleted ❌");
    fetchTasks();
  };

  const toggleStatus = async (task) => {
    const newStatus = task.status === "completed" ? "pending" : "completed";

    await api.put(`/tasks/${task.id}`, {
      ...task,
      status: newStatus
    });

    fetchTasks();
  };

  const startEdit = (task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDueDate(task.dueDate || '');
  };

  const filteredTasks = tasks.filter((t) => {
    if (filter === "completed") return t.status === "completed";
    if (filter === "pending") return t.status === "pending";
    return true;
  });

  const completedCount = tasks.filter(t => t.status === "completed").length;
  const progress = tasks.length ? (completedCount / tasks.length) * 100 : 0;

  const isOverdue = (task) => {
    return task.dueDate && new Date(task.dueDate) < new Date() && task.status !== "completed";
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  return (
    <div className="min-h-screen flex justify-center items-center bg-gradient-to-br from-purple-200 to-indigo-300 dark:from-gray-900 dark:to-gray-800">

      <Toaster position="top-right" />

      <div className="backdrop-blur-lg bg-white/70 dark:bg-gray-800/70 shadow-2xl rounded-3xl p-6 w-full max-w-xl">

        <h1 className="text-3xl font-bold text-center text-purple-700 mb-4">
          Task Manager ✨
        </h1>

        {/* ✏️ Editing Indicator */}
        {editingTask && (
          <p className="text-center text-sm text-blue-600 mb-2">
            ✏️ Editing task...
          </p>
        )}

        {/* Progress Bar */}
        <div className="mb-5">
          <div className="h-3 bg-gray-300 rounded-full overflow-hidden">
            <div
              className="h-full bg-purple-500"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <p className="text-sm text-center mt-1">
            {completedCount}/{tasks.length} completed
          </p>
        </div>

        {/* Input Section */}
        <div className="flex flex-col gap-3 mb-5">
          <input
            className="p-3 rounded-lg border focus:ring-2 focus:ring-purple-400"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter task..."
          />

          <input
            type="date"
            className="p-3 rounded-lg border"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />

          {/* ✅ Updated Buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleSubmit}
              className="bg-purple-500 text-white py-2 rounded-lg hover:bg-purple-600 transition w-full"
            >
              {editingTask ? "Update Task ✏️" : "Add Task ➕"}
            </button>

            {editingTask && (
              <button
                onClick={() => {
                  setEditingTask(null);
                  setTitle('');
                  setDueDate('');
                }}
                className="bg-gray-400 text-white px-3 rounded-lg hover:bg-gray-500"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex justify-center gap-3 mb-4">
          {["all", "pending", "completed"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-full ${
                filter === f
                  ? "bg-purple-500 text-white"
                  : "bg-gray-200 dark:bg-gray-700"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Tasks */}
        <ul className="space-y-3">
          {filteredTasks.map((t) => (
            <li
              key={t.id}
              className={`flex justify-between items-center p-3 rounded-lg ${
                isOverdue(t)
                  ? "bg-red-100 dark:bg-red-900"
                  : "bg-white dark:bg-gray-700"
              } shadow`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={t.status === "completed"}
                  onChange={() => toggleStatus(t)}
                />

                <div>
                  <p className={t.status === "completed" ? "line-through text-gray-400" : ""}>
                    {t.title}
                  </p>

                  {t.dueDate && (
                    <p className="text-sm text-gray-500">
                      📅 {t.dueDate}
                    </p>
                  )}

                  {isOverdue(t) && (
                    <p className="text-xs text-red-500">
                      ⚠ Overdue
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                {/* ✏️ Edit Button Improved */}
                <button
                  onClick={() => startEdit(t)}
                  className="px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
                >
                  Edit
                </button>

                <button
                  onClick={() => deleteTask(t.id)}
                  className="text-red-500 hover:text-red-700"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>

      </div>
    </div>
  );
}

export default App;