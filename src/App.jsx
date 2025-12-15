import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Square, 
  Plus, 
  Trash2, 
  Trophy, 
  TrendingDown, 
  Clock, 
  AlertCircle,
  History,
  Edit2,
  Check,
  X
} from 'lucide-react';

const TimeDebtTracker = () => {
  // --- State ---
  const [categories, setCategories] = useState(() => {
    const saved = localStorage.getItem('timeDebtCategories');
    return saved ? JSON.parse(saved) : [
      { id: '1', name: 'Productivity', time: 5 },
      { id: '2', name: 'Entertainment', time: 20 },
      { id: '3', name: 'Sleep', time: 8 }
    ];
  });

  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showExplanation, setShowExplanation] = useState(false);
  
  // Edit State
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');

  const timerIntervalRef = useRef(null);

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('timeDebtCategories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    // Select first category by default if none selected and categories exist
    if (!selectedCategoryId && categories.length > 0) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  // --- Timer Logic ---
  const startTimer = () => {
    if (!selectedCategoryId) return;
    setIsRunning(true);
    setStartTime(Date.now() - elapsedMs);
    
    timerIntervalRef.current = setInterval(() => {
      setElapsedMs(Date.now() - (Date.now() - elapsedMs)); // Simplified: just track delta
      // Actually, better robust approach:
      setElapsedMs(prev => prev + 100);
    }, 100);
  };

  const stopTimer = () => {
    if (!isRunning) return;
    
    clearInterval(timerIntervalRef.current);
    setIsRunning(false);

    // Calculate hours rounded up
    // Prevent 0ms clicks from adding an hour; require at least 1 second of activity
    if (elapsedMs < 1000) {
        setElapsedMs(0);
        return; 
    }

    const hoursToAdd = Math.ceil(elapsedMs / (1000 * 60 * 60));
    
    applyTimeLogic(hoursToAdd);
    setElapsedMs(0);
  };

  const applyTimeLogic = (hours) => {
    setCategories(prevCats => {
      // 1. Identify the Global Max Category (The "Debt Holder")
      // We sort to find the max. If tie, first one picks up the role.
      const sortedByTime = [...prevCats].sort((a, b) => b.time - a.time);
      const maxCategory = sortedByTime[0];
      
      // 2. Identify Current Selection
      const currentCategory = prevCats.find(c => c.id === selectedCategoryId);
      
      if (!currentCategory || !maxCategory) return prevCats;

      // Logic Branch A: Current is the Max (or tied for Max)
      // "Just add to the timer as usual"
      if (currentCategory.id === maxCategory.id || currentCategory.time === maxCategory.time) {
        return prevCats.map(cat => 
          cat.id === currentCategory.id 
            ? { ...cat, time: cat.time + hours }
            : cat
        );
      } 
      
      // Logic Branch B: Current is NOT the Max
      // "Subtract ... from category with most time instead of adding ... until 0"
      else {
        return prevCats.map(cat => {
          if (cat.id === maxCategory.id) {
            // Subtract, but don't go below 0
            const newTime = Math.max(0, cat.time - hours);
            return { ...cat, time: newTime };
          }
          // Current category time does NOT change in this mode
          return cat;
        });
      }
    });
  };

  useEffect(() => {
    if (isRunning) {
      timerIntervalRef.current = setInterval(() => {
        setElapsedMs(Date.now() - startTime);
      }, 100);
    } else {
      clearInterval(timerIntervalRef.current);
    }
    return () => clearInterval(timerIntervalRef.current);
  }, [isRunning, startTime]);


  // --- Helper Functions ---
  const formatTime = (ms) => {
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor(ms / (1000 * 60 * 60));
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const addCategory = (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    const newCat = {
      id: Date.now().toString(),
      name: newCategoryName,
      time: 0
    };
    setCategories([...categories, newCat]);
    setNewCategoryName('');
    if (!selectedCategoryId) setSelectedCategoryId(newCat.id);
  };

  const deleteCategory = (id) => {
    setCategories(categories.filter(c => c.id !== id));
    if (selectedCategoryId === id) {
      setSelectedCategoryId(categories[0]?.id || '');
    }
  };

  const startEditing = (cat) => {
    setEditingId(cat.id);
    setEditValue(cat.time.toString());
  };

  const saveEdit = () => {
    if (!editingId) return;
    const newTime = parseInt(editValue, 10);
    if (!isNaN(newTime) && newTime >= 0) {
      setCategories(categories.map(c => c.id === editingId ? { ...c, time: newTime } : c));
    }
    setEditingId(null);
    setEditValue('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue('');
  };

  // --- Derived State for UI ---
  const sortedCategories = [...categories].sort((a, b) => b.time - a.time);
  const maxCategory = sortedCategories[0];
  const minCategory = sortedCategories[sortedCategories.length - 1];
  
  // Calculate projected hours for display during run
  const currentSessionHours = Math.ceil(elapsedMs / (1000 * 60 * 60));
  const isTargetingMax = selectedCategoryId === maxCategory?.id;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 md:p-8 font-sans">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* Header / Global Debt Counter */}
        <div className="bg-slate-800 rounded-2xl p-6 shadow-lg border border-slate-700 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Clock size={120} />
          </div>
          
          <div className="relative z-10 text-center space-y-2">
            <h2 className="text-slate-400 text-sm uppercase tracking-wider font-semibold">Global Time Debt</h2>
            {categories.length > 0 ? (
              <div className="space-y-1">
                <div className="text-5xl md:text-6xl font-bold text-white tracking-tight">
                  {maxCategory?.time || 0} <span className="text-2xl text-slate-400">hours</span>
                </div>
                <div className="text-xl text-indigo-300 font-medium">
                  in favor of <span className="text-white border-b-2 border-indigo-500 pb-0.5">{minCategory?.name}</span>
                </div>
              </div>
            ) : (
              <p className="text-slate-500 italic">Add categories to calculate debt</p>
            )}
          </div>
        </div>

        {/* Stopwatch Section */}
        <div className="bg-slate-800 rounded-2xl p-8 shadow-xl border border-slate-700">
          <div className="flex flex-col items-center space-y-8">
            
            {/* Display Logic Hint */}
            {selectedCategoryId && maxCategory && (
               <div className={`text-sm px-4 py-2 rounded-full flex items-center gap-2 ${
                 isTargetingMax 
                   ? 'bg-red-500/10 text-red-300 border border-red-500/20'
                   : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
               }`}>
                 {isTargetingMax ? (
                   <>
                     <TrendingDown size={16} />
                     <span>Adding time to debt leader</span>
                   </>
                 ) : (
                   <>
                     <Trophy size={16} />
                     <span>Reducing {maxCategory.name}'s time</span>
                   </>
                 )}
               </div>
            )}

            {/* Timer Display */}
            <div className="text-7xl md:text-8xl font-mono font-bold tracking-wider text-white tabular-nums">
              {formatTime(elapsedMs)}
            </div>

            {/* Controls */}
            <div className="w-full max-w-md space-y-6">
              <div className="space-y-2">
                <label className="text-sm text-slate-400 font-medium block">Select Activity</label>
                <select 
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  disabled={isRunning}
                  className="w-full bg-slate-700 border border-slate-600 text-white text-lg rounded-xl p-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:opacity-50 transition-all"
                >
                  <option value="" disabled>Choose a category...</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} ({cat.time}h)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-4">
                {!isRunning ? (
                  <button 
                    onClick={startTimer}
                    disabled={!selectedCategoryId}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xl font-bold py-6 rounded-xl shadow-lg shadow-indigo-900/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
                  >
                    <Play size={28} fill="currentColor" />
                    Start Timer
                  </button>
                ) : (
                  <button 
                    onClick={stopTimer}
                    className="flex-1 bg-rose-600 hover:bg-rose-500 text-white text-xl font-bold py-6 rounded-xl shadow-lg shadow-rose-900/20 transition-all flex items-center justify-center gap-3 active:scale-95"
                  >
                    <Square size={28} fill="currentColor" />
                    Stop & Record
                  </button>
                )}
              </div>
            </div>

            {/* Live Preview of Result */}
            {isRunning && (
              <div className="text-slate-400 text-sm animate-pulse">
                Stopping now will record <strong>{currentSessionHours} hour{currentSessionHours !== 1 && 's'}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Categories List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <History className="text-indigo-400" />
              Categories
            </h3>
            <button 
              onClick={() => setShowExplanation(!showExplanation)}
              className="text-xs text-slate-400 hover:text-white underline"
            >
              How does this work?
            </button>
          </div>

          {showExplanation && (
            <div className="bg-indigo-900/30 border border-indigo-500/30 p-4 rounded-xl text-sm text-indigo-200 space-y-2">
              <p><strong className="text-white">The Rules:</strong> Times are rounded up to the nearest hour.</p>
              <ul className="list-disc pl-4 space-y-1 opacity-90">
                <li>If you work on the category with the <strong>most time</strong>, your time is added to it (increasing the debt).</li>
                <li>If you work on <strong>any other category</strong>, the time you earn is subtracted from the leader's time (paying off the debt).</li>
                <li>The goal is to reduce the leader's time to 0.</li>
              </ul>
            </div>
          )}

          {/* Add Category Input */}
          <form onSubmit={addCategory} className="flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="New category name..."
              className="flex-1 bg-slate-800 border-slate-700 text-white rounded-lg px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <button 
              type="submit"
              disabled={!newCategoryName.trim()}
              className="bg-slate-700 hover:bg-slate-600 text-white px-6 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              <Plus size={20} />
            </button>
          </form>

          {/* List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {sortedCategories.map((cat, index) => {
              const isLeader = index === 0;
              const isLast = index === sortedCategories.length - 1;
              const isSelected = cat.id === selectedCategoryId;
              const isEditing = editingId === cat.id;

              return (
                <div 
                  key={cat.id} 
                  className={`
                    relative group p-4 rounded-xl border transition-all
                    ${isSelected ? 'bg-indigo-900/20 border-indigo-500/50 ring-1 ring-indigo-500/50' : 'bg-slate-800 border-slate-700 hover:border-slate-600'}
                  `}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-bold text-lg text-white truncate pr-2">{cat.name}</span>
                    <button 
                      onClick={() => deleteCategory(cat.id)}
                      className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  
                  <div className="flex justify-between items-end">
                    <div className="flex items-center gap-2">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-20 bg-slate-900 border border-slate-600 text-white rounded px-2 py-1 text-lg font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                            autoFocus
                            onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                          />
                          <button onClick={saveEdit} className="text-emerald-400 hover:text-emerald-300 bg-slate-700 p-1 rounded">
                            <Check size={16} />
                          </button>
                          <button onClick={cancelEdit} className="text-rose-400 hover:text-rose-300 bg-slate-700 p-1 rounded">
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 group/time">
                          <span className="text-3xl font-bold text-slate-200">{cat.time}h</span>
                          <button 
                            onClick={() => startEditing(cat)}
                            className="text-slate-500 hover:text-indigo-400 opacity-0 group-hover/time:opacity-100 transition-opacity"
                            title="Edit time"
                          >
                            <Edit2 size={16} />
                          </button>
                        </div>
                      )}
                      
                      {!isEditing && isLeader && <Trophy size={16} className="text-yellow-500" />}
                      {!isEditing && isLast && sortedCategories.length > 1 && <div className="text-xs bg-slate-700 px-2 py-0.5 rounded text-slate-400">Favored</div>}
                    </div>
                  </div>
                  
                  {/* Progress Bar visual relative to leader */}
                  {categories.length > 0 && (
                    <div className="mt-3 w-full bg-slate-900/50 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${isLeader ? 'bg-yellow-500' : 'bg-indigo-500'}`}
                        style={{ width: `${maxCategory.time > 0 ? (cat.time / maxCategory.time) * 100 : 0}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};

export default TimeDebtTracker;