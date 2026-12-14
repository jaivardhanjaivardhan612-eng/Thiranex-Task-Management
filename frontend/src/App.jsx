import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import { Plus, Trash2, CheckCircle2, Clock, Circle, LogOut } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';
const socket = io('http://localhost:5000');

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');

  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    dueDate: '',
  });

  const fetchTasks = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get(`${API_URL}/tasks?status=${filter}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks(res.data);
    } catch (err) {
      if (err.response?.status === 401) handleLogout();
    }
  }, [token, filter]);

  useEffect(() => {
    if (token && user?.id) {
      fetchTasks();
      socket.emit('joinUserRoom', user.id);
      socket.on('tasksChanged', fetchTasks);
      return () => socket.off('tasksChanged', fetchTasks);
    }
  }, [token, user, fetchTasks]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const res = await axios.post(`${API_URL}${endpoint}`, authForm);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setToken(res.data.token);
      setUser(res.data.user);
    } catch (err) {
      setAuthError(err.response?.data?.message || 'Authentication failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    setTasks([]);
  };

  const createTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    await axios.post(`${API_URL}/tasks`, taskForm, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setTaskForm({ title: '', description: '', priority: 'medium', dueDate: '' });
    fetchTasks();
  };

  const updateStatus = async (id, status) => {
    await axios.put(
      `${API_URL}/tasks/${id}`,
      { status },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    fetchTasks();
  };

  const deleteTask = async (id) => {
    await axios.delete(`${API_URL}/tasks/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchTasks();
  };

  // Auth Screen
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-lg p-8">
          <h1 className="text-2xl font-bold text-slate-800 mb-2">
            {isRegister ? 'Create an Account' : 'Welcome Back'}
          </h1>
          <p className="text-sm text-slate-500 mb-6">
            Sign in to manage and sync your tasks in real time.
          </p>

          {authError && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {isRegister && (
              <input
                type="text"
                placeholder="Full Name"
                required
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
              />
            )}
            <input
              type="email"
              placeholder="Email Address"
              required
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            />
            <input
              type="password"
              placeholder="Password"
              required
              className="w-full border border-slate-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
            />
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-lg transition"
            >
              {isRegister ? 'Sign Up' : 'Log In'}
            </button>
          </form>

          <button
            onClick={() => setIsRegister(!isRegister)}
            className="w-full text-center text-sm text-indigo-600 mt-4 hover:underline"
          >
            {isRegister ? 'Already have an account? Log in' : "Don't have an account? Sign up"}
          </button>
        </div>
      </div>
    );
  }

  // Dashboard Screen
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-indigo-600">TaskFlow</h1>
          <p className="text-xs text-slate-500">Signed in as {user?.name}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-red-600 transition"
        >
          <LogOut size={16} /> Logout
        </button>
      </header>

      <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
        {/* Create Task Form */}
        <form
          onSubmit={createTask}
          className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <input
            type="text"
            placeholder="Task title..."
            required
            className="sm:col-span-4 border border-slate-300 rounded-lg px-3 py-2 text-sm"
            value={taskForm.title}
            onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
          />
          <input
            type="text"
            placeholder="Description (optional)"
            className="sm:col-span-3 border border-slate-300 rounded-lg px-3 py-2 text-sm"
            value={taskForm.description}
            onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
          />
          <select
            className="sm:col-span-2 border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            value={taskForm.priority}
            onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
          >
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
          </select>
          <input
            type="date"
            className="sm:col-span-2 border border-slate-300 rounded-lg px-3 py-2 text-sm"
            value={taskForm.dueDate}
            onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
          />
          <button
            type="submit"
            className="sm:col-span-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center justify-center py-2 transition"
          >
            <Plus size={20} />
          </button>
        </form>

        {/* Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {['all', 'todo', 'in-progress', 'completed'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition ${
                filter === tab
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab.replace('-', ' ')}
            </button>
          ))}
        </div>

        {/* Task Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tasks.map((task) => (
            <div
              key={task._id}
              className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex justify-between items-start gap-2 mb-2">
                  <h3 className="font-semibold text-slate-800">{task.title}</h3>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${
                      task.priority === 'high'
                        ? 'bg-red-100 text-red-700'
                        : task.priority === 'medium'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {task.priority}
                  </span>
                </div>
                {task.description && (
                  <p className="text-sm text-slate-600 mb-3">{task.description}</p>
                )}
                {task.dueDate && (
                  <p className="text-xs text-slate-400">
                    Due: {new Date(task.dueDate).toLocaleDateString()}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <div className="flex gap-1.5">
                  <button
                    onClick={() => updateStatus(task._id, 'todo')}
                    title="To Do"
                    className={`p-1.5 rounded-lg ${
                      task.status === 'todo' ? 'bg-slate-200 text-slate-800' : 'text-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    <Circle size={16} />
                  </button>
                  <button
                    onClick={() => updateStatus(task._id, 'in-progress')}
                    title="In Progress"
                    className={`p-1.5 rounded-lg ${
                      task.status === 'in-progress' ? 'bg-amber-100 text-amber-700' : 'text-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    <Clock size={16} />
                  </button>
                  <button
                    onClick={() => updateStatus(task._id, 'completed')}
                    title="Completed"
                    className={`p-1.5 rounded-lg ${
                      task.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'text-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle2 size={16} />
                  </button>
                </div>

                <button
                  onClick={() => deleteTask(task._id)}
                  className="text-slate-400 hover:text-red-600 p-1.5 transition"
                  title="Delete Task"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}