import React, { useState, useEffect, useMemo } from 'react';
import { Toaster, toast } from 'react-hot-toast';

// --- Firebase Imports ---
import { initializeApp } from "firebase/app";
import { 
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "firebase/auth";
import { 
  getFirestore,
  doc, 
  setDoc, 
  collection, 
  onSnapshot, 
  query, 
  deleteDoc, 
  updateDoc 
} from 'firebase/firestore';

import {
  Plus, Edit2, Trash2, CheckCircle, Circle,
  Search, Calendar, Moon, Sun,
  BarChart3, ListFilter, SlidersHorizontal, CheckSquare,
  Trash, Filter, Zap, RefreshCcw, LogOut, ArrowRight, Lock
} from 'lucide-react';

// --- Firebase Initialization ---
// Inline initialization replacing external import to ensure it works as a standalone file
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {
  apiKey: "AIzaSyBCMfC-2P05sx1jiCwuueAYjVM1TPvQS6c", projectId: "authentication-15e41" // Fallback for local testing
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const appId = "task-flow-v2";

// --- Helper Functions ---
const isOverdue = (dateString, completed) => {
  if (completed || !dateString) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDate = new Date(dateString);
  dueDate.setMinutes(dueDate.getMinutes() + dueDate.getTimezoneOffset());
  dueDate.setHours(0, 0, 0, 0);
  return dueDate < today;
};

// Numerical weights for sorting logic
const priorityWeights = { High: 3, Medium: 2, Low: 1 };

const priorityColors = {
  High: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400 border-red-200 dark:border-red-500/30',
  Medium: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400 border-amber-200 dark:border-amber-500/30',
  Low: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30',
};

const priorityBorderColors = {
  High: 'border-l-red-500 dark:border-l-red-400',
  Medium: 'border-l-amber-500 dark:border-l-amber-400',
  Low: 'border-l-emerald-500 dark:border-l-emerald-400',
};

const CATEGORIES = ['Work', 'Personal', 'Health', 'Finance', 'Shopping', 'Other'];

export default function App() {
  // --- State (Unchanged) ---
  const [tasks, setTasks] = useState([]);
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('Work');
  const [effort, setEffort] = useState(1);
  const [isEditing, setIsEditing] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('None'); // None, Date, Priority

  // --- Auth & Data Fetching (Unchanged) ---
  const handleAuth = async (e) => {
    e?.preventDefault(); // Added event prevent default for the form submission
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsub();
  }, []);
  
  useEffect(() => {
    if (!user) return;
    const tasksRef = collection(db, 'artifacts', appId, 'users', user.uid, 'tasks');
    const q = query(tasksRef);
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTasks(taskData);
    }, (error) => {
      console.error("Firestore sync error:", error);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // --- Handlers (Unchanged) ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (!title.trim()) {
      toast.error('Task title is required!');
      return;
    }

    const taskPayload = {
      title,
      date,
      priority,
      category,
      effort: Number(effort),
      completed: isEditing ? tasks.find(t => t.id === isEditing).completed : false,
      updatedAt: Date.now()
    };

    try {
      if (isEditing) {
        const taskDoc = doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', isEditing);
        await updateDoc(taskDoc, taskPayload);
        toast.success('Task updated!');
        setIsEditing(null);
      } else {
        const newTaskRef = doc(collection(db, 'artifacts', appId, 'users', user.uid, 'tasks'));
        await setDoc(newTaskRef, { ...taskPayload, createdAt: Date.now() });
        toast.success('Task added!');
      }
      resetForm();
    } catch (err) {
      toast.error('Failed to save task.');
    }
  };

  const resetForm = () => {
    setTitle('');
    setDate('');
    setPriority('Medium');
    setCategory('Work');
    setEffort(1);
    setIsEditing(null);
  };

  const handleEdit = (task) => {
    setTitle(task.title);
    setDate(task.date);
    setPriority(task.priority);
    setCategory(task.category || 'Work');
    setEffort(task.effort || 1);
    setIsEditing(task.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', id));
      toast.success('Task deleted');
    } catch (err) {
      toast.error('Delete failed');
    }
  };

  const toggleStatus = async (task) => {
    if (!user) return;
    try {
      const taskDoc = doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', task.id);
      await updateDoc(taskDoc, { completed: !task.completed });
    } catch (err) {
      toast.error('Status update failed');
    }
  };

  const clearCompleted = async () => {
    if (!user) return;
    const completedTasks = tasks.filter(t => t.completed);
    if (completedTasks.length === 0) return;
    
    try {
      const promises = completedTasks.map(t => deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'tasks', t.id)));
      await Promise.all(promises);
      toast.success(`Cleared ${completedTasks.length} tasks`);
    } catch (err) {
      toast.error('Failed to clear tasks');
    }
  };

  // --- Sorting Logic (Unchanged) ---
  const processedTasks = useMemo(() => {
    let result = [...tasks];

    if (searchQuery) {
      result = result.filter(t => t.title.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    if (filter === 'Completed') result = result.filter(t => t.completed);
    if (filter === 'Pending') result = result.filter(t => !t.completed);
    if (categoryFilter !== 'All') result = result.filter(t => t.category === categoryFilter);

    if (sortBy === 'Priority') {
      result.sort((a, b) => {
        const weightA = priorityWeights[a.priority] || 0;
        const weightB = priorityWeights[b.priority] || 0;
        return weightB - weightA;
      });
    } else if (sortBy === 'Date') {
      result.sort((a, b) => {
        if (!a.date && !b.date) return 0;
        if (!a.date) return 1;
        if (!b.date) return -1;
        return new Date(a.date) - new Date(b.date);
      });
    }

    return result;
  }, [tasks, searchQuery, filter, categoryFilter, sortBy]);

  const progressPercentage = tasks.length === 0 ? 0 : Math.round((tasks.filter(t => t.completed).length / tasks.length) * 100);

  // --- Enhanced Reusable UI Classes ---
  const glassCard = "bg-white/70 dark:bg-slate-800/70 backdrop-blur-2xl border border-white/50 dark:border-slate-700/50 shadow-2xl shadow-teal-500/5 dark:shadow-black/20 rounded-[2rem] p-6 md:p-8 transition-all duration-300";
  const inputClass = "w-full px-4 py-3.5 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-700/80 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-teal-500/50 focus:border-teal-500/50 outline-none transition-all duration-300 [color-scheme:light] dark:[color-scheme:dark] placeholder:text-slate-400";
  const labelClass = "block text-[11px] font-bold uppercase tracking-widest mb-2 text-slate-500 dark:text-slate-400 pl-1";

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans bg-gradient-to-br from-teal-50 via-cyan-50 to-sky-100 dark:from-slate-900 dark:via-teal-950/30 dark:to-slate-900 p-4 transition-colors duration-500">
        <Toaster position="top-right" toastOptions={{ className: 'dark:bg-slate-800 dark:text-white' }} />
        <div className={`${glassCard} w-full max-w-md relative overflow-hidden`}>
          
          {/* Decorative background blurs */}
          <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-teal-500/10 to-transparent pointer-events-none" />
          
          <div className="text-center space-y-3 mb-8 relative z-10">
            <div className="mx-auto w-16 h-16 bg-gradient-to-tr from-teal-500 to-cyan-500 rounded-2xl shadow-xl shadow-teal-500/30 flex items-center justify-center text-white mb-6 transform rotate-3 hover:rotate-6 transition-transform">
              <CheckSquare size={32} strokeWidth={2.5} />
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-teal-600 to-cyan-600 dark:from-teal-400 dark:to-cyan-400">
              TaskFlow Pro
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">
              {isLogin ? "Welcome back! Sign in to continue." : "Start organizing your life today."}
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4 relative z-10">
            <div>
              <input
                className={inputClass}
                placeholder="Email address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <input
                className={inputClass}
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-4 rounded-2xl font-bold text-white bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-400 hover:to-cyan-400 shadow-lg shadow-teal-500/30 transition-all hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2"
            >
              {isLogin ? "Sign In" : "Create Account"}
              <ArrowRight size={18} />
            </button>
          </form>

          <div className="mt-8 text-center relative z-10 border-t border-slate-200 dark:border-slate-700 pt-6">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
              <button
                type="button"
                className="font-bold text-teal-600 dark:text-teal-400 hover:underline hover:text-teal-500 transition-colors"
                onClick={() => setIsLogin(!isLogin)}
              >
                {isLogin ? "Sign up" : "Log in"}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen font-sans text-slate-800 dark:text-slate-100 bg-gradient-to-br from-teal-50 via-cyan-50 to-sky-100 dark:from-slate-900 dark:via-teal-950/30 dark:to-slate-900 transition-colors duration-500 pb-12">
      <Toaster position="top-right" toastOptions={{ className: 'dark:bg-slate-800 dark:text-white rounded-2xl shadow-xl border border-slate-700' }} />
      
      {/* HEADER */}
      <header className="pt-8 pb-6 px-6 max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-gradient-to-tr from-teal-500 to-cyan-500 rounded-2xl shadow-lg shadow-cyan-500/30 text-white transform rotate-3">
            <CheckSquare size={28} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-teal-600 to-cyan-600 dark:from-teal-400 dark:to-cyan-400 tracking-tight">
              TaskFlow Pro
            </h1>
            <div className="flex items-center gap-2 mt-1">
               <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-400 border border-teal-500/20 font-mono font-medium flex items-center gap-1">
                 <Lock size={10} /> ID: {user?.uid?.slice(0, 8)}
               </span>
               <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">Auto-saving to cloud</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setDarkMode(!darkMode)}
            className="p-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-700 backdrop-blur-md shadow-sm transition-all duration-300 border border-white/50 dark:border-slate-700 group"
            aria-label="Toggle Dark Mode"
          >
            {darkMode ? <Sun size={20} className="text-amber-400 group-hover:rotate-45 transition-transform" /> : <Moon size={20} className="text-teal-600 group-hover:-rotate-12 transition-transform" />}
          </button>
          
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-3.5 rounded-2xl bg-white/60 dark:bg-slate-800/60 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 backdrop-blur-md shadow-sm transition-all duration-300 border border-white/50 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-300 group"
          >
            <LogOut size={18} className="group-hover:-translate-x-1 transition-transform" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* PROGRESS BAR */}
      <div className="max-w-7xl mx-auto px-6 mb-10">
        <div className={`${glassCard} !p-5 flex flex-col md:flex-row items-center gap-6`}>
          <div className="flex-1 w-full">
            <div className="flex justify-between items-end mb-3">
              <span className="text-sm font-bold flex items-center gap-2 text-slate-600 dark:text-slate-300">
                <BarChart3 size={18} className="text-teal-500"/> Global Productivity
              </span>
              <span className="text-xl font-black text-teal-600 dark:text-teal-400 tracking-tight">
                {progressPercentage}%
              </span>
            </div>
            <div className="w-full bg-slate-200 dark:bg-slate-700/50 rounded-full h-4 overflow-hidden shadow-inner p-0.5">
              <div 
                className="bg-gradient-to-r from-teal-400 via-cyan-500 to-sky-500 h-full rounded-full transition-all duration-1000 ease-out shadow-sm relative"
                style={{ width: `${progressPercentage}%` }}
              >
                {/* Shine effect inside progress bar */}
                <div className="absolute top-0 left-0 w-full h-full bg-white/20 rounded-full"></div>
              </div>
            </div>
          </div>
          <button 
            onClick={clearCompleted}
            className="w-full md:w-auto flex items-center justify-center gap-2 text-xs font-bold py-3 px-5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20 transition-colors whitespace-nowrap"
          >
            <Trash size={16}/> Clear Completed
          </button>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* PANEL: ADD/EDIT */}
        <section className={`lg:col-span-4 xl:col-span-3 ${glassCard}`}>
          <h2 className="text-lg font-black mb-6 flex items-center gap-2 border-b border-slate-200 dark:border-slate-700/50 pb-4 text-slate-700 dark:text-slate-200">
            {isEditing ? (
              <><span className="p-1.5 bg-amber-100 dark:bg-amber-500/20 rounded-lg text-amber-600 dark:text-amber-400"><Edit2 size={18}/></span> Edit Task</>
            ) : (
              <><span className="p-1.5 bg-teal-100 dark:bg-teal-500/20 rounded-lg text-teal-600 dark:text-teal-400"><Plus size={18}/></span> Add New</>
            )}
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={labelClass}>Title</label>
              <input 
                type="text" 
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="E.g., Buy groceries..."
                className={inputClass}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Priority</label>
                <div className="relative">
                  <select 
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className={`${inputClass} appearance-none cursor-pointer`}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center">
                    <div className={`w-2.5 h-2.5 rounded-full ${priority === 'High' ? 'bg-red-500' : priority === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                  </div>
                </div>
              </div>
              <div>
                <label className={labelClass}>Category</label>
                <select 
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={`${inputClass} appearance-none cursor-pointer`}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Due Date</label>
                <input 
                  type="date" 
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Effort (1-5)</label>
                <div className="relative">
                  <input 
                    type="number" min="1" max="5"
                    value={effort}
                    onChange={(e) => setEffort(e.target.value)}
                    className={`${inputClass} pr-10`}
                  />
                  <Zap size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-amber-400 pointer-events-none"/>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button type="submit" className={`w-full py-4 rounded-2xl font-bold text-white shadow-lg transition-all hover:-translate-y-1 active:translate-y-0 flex items-center justify-center gap-2
                  ${isEditing ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-amber-500/30' : 'bg-gradient-to-r from-teal-500 to-cyan-500 shadow-teal-500/30'}`}>
                {isEditing ? <Edit2 size={18}/> : <Plus size={18}/>}
                {isEditing ? 'Save Changes' : 'Create Task'}
              </button>
              
              {isEditing && (
                <button type="button" onClick={resetForm} className="w-full mt-3 py-3 rounded-xl text-sm text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                  Cancel Editing
                </button>
              )}
            </div>
          </form>
        </section>

        {/* COLUMN: TASK LIST */}
        <section className="lg:col-span-5 xl:col-span-6 space-y-4">
          {!user ? (
             <div className="flex justify-center items-center h-48">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-500"></div>
             </div>
          ) : processedTasks.length === 0 ? (
            <div className={`${glassCard} text-center py-24 border-dashed border-2 border-slate-300/50 dark:border-slate-700/50 flex flex-col items-center justify-center`}>
              <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                <CheckSquare size={40} className="text-slate-300 dark:text-slate-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-700 dark:text-slate-300 mb-2">You're all caught up!</h3>
              <p className="text-slate-500 dark:text-slate-400">Enjoy your free time or add a new goal to conquer.</p>
            </div>
          ) : (
            processedTasks.map(task => {
              const overdue = isOverdue(task.date, task.completed);
              return (
                <div key={task.id} className={`group relative bg-white/80 dark:bg-slate-800/80 rounded-2xl p-5 border border-white/60 dark:border-slate-700 shadow-sm hover:shadow-xl dark:shadow-none hover:bg-white dark:hover:bg-slate-800 border-l-4 ${priorityBorderColors[task.priority]} transition-all duration-300 hover:-translate-y-1 ${task.completed ? 'opacity-60 grayscale-[0.3]' : ''}`}>
                  <div className="flex items-start gap-5">
                    <button onClick={() => toggleStatus(task)} className="mt-1 transition-transform active:scale-75 focus:outline-none">
                      {task.completed ? (
                        <CheckCircle size={28} className="text-teal-500 drop-shadow-sm" fill="currentColor" fillOpacity={0.2} />
                      ) : (
                        <Circle size={28} className="text-slate-300 hover:text-teal-500 transition-colors" />
                      )}
                    </button>
                    
                    <div className="flex-1 min-w-0 pt-0.5">
                      <div className="flex items-center flex-wrap gap-2 mb-1.5">
                        <span className={`text-[10px] px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider border ${priorityColors[task.priority]}`}>
                          {task.priority}
                        </span>
                        <span className="text-[10px] px-2.5 py-0.5 rounded-md font-bold bg-slate-100 dark:bg-slate-700/50 text-slate-500 uppercase tracking-wider">
                          {task.category || 'General'}
                        </span>
                      </div>
                      
                      <h3 className={`text-lg font-bold mb-2 break-words leading-tight ${task.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>
                        {task.title}
                      </h3>
                      
                      <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-500">
                        {task.date && (
                          <span className={`flex items-center gap-1.5 px-2 py-1 rounded-md ${overdue && !task.completed ? 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400' : 'bg-slate-50 dark:bg-slate-800/50'}`}>
                            <Calendar size={14} /> 
                            {overdue && !task.completed ? 'Overdue: ' : ''}{task.date}
                          </span>
                        )}
                        <span className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-50 dark:bg-slate-800/50">
                          <Zap size={14} className="text-amber-400" fill="currentColor" fillOpacity={0.2}/> Effort: {task.effort || 1}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEdit(task)} className="p-2.5 bg-slate-50 hover:bg-amber-50 dark:bg-slate-700/50 dark:hover:bg-amber-500/10 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 rounded-xl transition-colors focus:outline-none">
                        <Edit2 size={18}/>
                      </button>
                      <button onClick={() => handleDelete(task.id)} className="p-2.5 bg-slate-50 hover:bg-red-50 dark:bg-slate-700/50 dark:hover:bg-red-500/10 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-xl transition-colors focus:outline-none">
                        <Trash2 size={18}/>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* COLUMN: CONTROLS */}
        <section className={`lg:col-span-3 xl:col-span-3 space-y-8 ${glassCard}`}>
          
          <div>
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-4 flex items-center gap-2">
              <Search size={16}/> Search
            </h2>
            <div className="relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Find tasks..."
                className={`${inputClass} pl-11`}
              />
            </div>
          </div>

          <div>
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-4 flex items-center gap-2">
              <Filter size={16}/> Categories
            </h2>
            <div className="flex flex-wrap gap-2">
              {['All', ...CATEGORIES].map(cat => (
                <button 
                  key={cat} 
                  onClick={() => setCategoryFilter(cat)} 
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 
                    ${categoryFilter === cat 
                      ? 'bg-teal-500 text-white shadow-md shadow-teal-500/20 scale-105' 
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-4 flex items-center gap-2">
              <ListFilter size={16}/> Status
            </h2>
            <div className="flex flex-col gap-2 relative p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl">
              {['All', 'Pending', 'Completed'].map(f => (
                <button 
                  key={f} 
                  onClick={() => setFilter(f)} 
                  className={`w-full text-center px-4 py-3 rounded-xl text-sm font-bold transition-all duration-300 z-10
                    ${filter === f 
                      ? 'bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-400 shadow-sm' 
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 flex items-center gap-2">
                <SlidersHorizontal size={16}/> Sort By
              </h2>
              {sortBy !== 'None' && (
                <button 
                  onClick={() => setSortBy('None')}
                  className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase hover:underline flex items-center gap-1 bg-teal-50 dark:bg-teal-500/10 px-2 py-1 rounded-md"
                >
                  <RefreshCcw size={10}/> Reset
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {['Date', 'Priority'].map(s => (
                <button 
                  key={s} 
                  onClick={() => setSortBy(s)} 
                  className={`py-3 rounded-xl text-xs font-bold transition-all duration-300 flex items-center justify-center gap-2
                    ${sortBy === s 
                      ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 shadow-md scale-105' 
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                >
                  {s === 'Date' ? <Calendar size={14}/> : <Zap size={14}/>}
                  {s}
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}