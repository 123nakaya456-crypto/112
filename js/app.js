document.addEventListener('DOMContentLoaded', () => {
    // === DOM Elements ===
    const btnDailyView = document.getElementById('btn-daily-view');
    const btnMonthlyView = document.getElementById('btn-monthly-view');
    const dailyView = document.getElementById('daily-view');
    const monthlyView = document.getElementById('monthly-view');
    
    const dateNavigator = document.getElementById('date-navigator');
    const monthNavigator = document.getElementById('month-navigator');
    const currentDateDisplay = document.getElementById('current-date-display');
    const currentMonthDisplay = document.getElementById('current-month-display');
    
    const taskList = document.getElementById('task-list');
    const newTaskInput = document.getElementById('new-task-input');
    const btnAddTask = document.getElementById('btn-add-task');
    const emptyState = document.getElementById('empty-state');
    
    // Modal Elements
    const btnOpenAddTask = document.getElementById('btn-open-add-task');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const addTaskModal = document.getElementById('add-task-modal');
    
    const btnPrevDay = document.getElementById('btn-prev-day');
    const btnNextDay = document.getElementById('btn-next-day');
    const btnPrevMonth = document.getElementById('btn-prev-month');
    const btnNextMonth = document.getElementById('btn-next-month');
    
    const taskProgressText = document.getElementById('task-progress-text');
    const taskProgressBar = document.getElementById('task-progress-bar');
    
    const calendarGrid = document.getElementById('calendar-grid');

    // === State ===
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    let currentMonthDate = new Date(currentDate.getTime());
    currentMonthDate.setDate(1);

    // === Constants ===
    const STORAGE_PREFIX = 'taskly_tasks_';

    // === Utility Functions ===
    const formatDateKey = (date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    const formatDateDisplay = (date) => {
        const y = date.getFullYear();
        const m = date.getMonth() + 1;
        const d = date.getDate();
        const dayNames = ['日', '月', '火', '水', '木', '金', '土'];
        const day = dayNames[date.getDay()];
        return `${y}年${m}月${d}日 (${day})`;
    };

    const formatMonthDisplay = (date) => {
        const y = date.getFullYear();
        const m = date.getMonth() + 1;
        return `${y}年${m}月`;
    };

    const isSameDate = (d1, d2) => {
        return d1.getFullYear() === d2.getFullYear() &&
               d1.getMonth() === d2.getMonth() &&
               d1.getDate() === d2.getDate();
    };

    // === Data Management ===
    const getMostRecentPastTasks = (dateKey) => {
        let latestDate = '';
        let latestTasks = [];
        
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(STORAGE_PREFIX)) {
                const storedDateKey = key.substring(STORAGE_PREFIX.length);
                if (storedDateKey < dateKey) {
                    if (latestDate === '' || storedDateKey > latestDate) {
                        latestDate = storedDateKey;
                        const stored = localStorage.getItem(key);
                        if (stored) {
                            try {
                                latestTasks = JSON.parse(stored);
                            } catch (e) {
                                latestTasks = [];
                            }
                        }
                    }
                }
            }
        }
        return latestTasks;
    };

    const getTasks = (dateKey) => {
        const stored = localStorage.getItem(STORAGE_PREFIX + dateKey);
        if (stored) return JSON.parse(stored);
        
        // その日のデータが未作成の場合、直近の過去のデータから生成
        const prevTasks = getMostRecentPastTasks(dateKey);
        if (prevTasks.length > 0) {
            const newTasks = prevTasks.map(t => ({
                id: t.id,
                text: t.text,
                completed: false,
                createdAt: t.createdAt
            }));
            return newTasks;
        }
        return [];
    };

    const saveTasks = (dateKey, tasks) => {
        if (tasks.length === 0) {
            // タスクが空になっても、直近の過去データから再生成されるのを防ぐため、空配列で保存する
            localStorage.setItem(STORAGE_PREFIX + dateKey, JSON.stringify([]));
        } else {
            localStorage.setItem(STORAGE_PREFIX + dateKey, JSON.stringify(tasks));
        }
        updateProgress(tasks);
    };

    const getMonthTaskData = (year, month) => {
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const data = {};
        for(let i = 1; i <= daysInMonth; i++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            const tasks = getTasks(dateStr);
            if (tasks.length > 0) {
                const completed = tasks.filter(t => t.completed).length;
                data[i] = { total: tasks.length, completed };
            }
        }
        return data;
    };

    const generateId = () => {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    };

    // === Render Functions ===
    const renderDailyTasks = () => {
        const dateKey = formatDateKey(currentDate);
        currentDateDisplay.textContent = formatDateDisplay(currentDate);
        
        taskList.innerHTML = '';
        const tasks = getTasks(dateKey);
        
        if (tasks.length === 0) {
            emptyState.classList.remove('hidden');
        } else {
            emptyState.classList.add('hidden');
            tasks.forEach(task => {
                const li = document.createElement('li');
                li.className = `task-item ${task.completed ? 'completed' : ''}`;
                li.dataset.id = task.id;
                
                li.innerHTML = `
                    <label class="checkbox-wrapper">
                        <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                        <span class="checkmark"></span>
                    </label>
                    <span class="task-content">${escapeHTML(task.text)}</span>
                    <button class="btn-delete" aria-label="タスクを削除"><i class="fas fa-trash-alt"></i></button>
                `;
                
                taskList.appendChild(li);
            });
        }
        
        updateProgress(tasks);
    };

    const escapeHTML = (str) => {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    };

    const updateProgress = (tasks) => {
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        
        taskProgressText.textContent = `${completed} / ${total}`;
        
        if (total === 0) {
            taskProgressBar.style.width = '0%';
        } else {
            const percentage = (completed / total) * 100;
            taskProgressBar.style.width = `${percentage}%`;
        }
    };

    const renderCalendar = () => {
        currentMonthDisplay.textContent = formatMonthDisplay(currentMonthDate);
        calendarGrid.innerHTML = '';
        
        const year = currentMonthDate.getFullYear();
        const month = currentMonthDate.getMonth();
        
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        
        const startingDayOfWeek = firstDay.getDay(); // 0(Sun) - 6(Sat)
        const daysInMonth = lastDay.getDate();
        
        const monthData = getMonthTaskData(year, month);
        const today = new Date();
        
        // 空白のセル（前月分）
        for (let i = 0; i < startingDayOfWeek; i++) {
            const cell = document.createElement('div');
            cell.className = 'calendar-day empty-day';
            calendarGrid.appendChild(cell);
        }
        
        // 日付のセル
        for (let i = 1; i <= daysInMonth; i++) {
            const cellDate = new Date(year, month, i);
            const cell = document.createElement('div');
            cell.className = 'calendar-day';
            
            // 日曜・土曜のスタイル
            const dayOfWeek = cellDate.getDay();
            if (dayOfWeek === 0) cell.classList.add('sunday');
            if (dayOfWeek === 6) cell.classList.add('saturday');
            
            // 今日のスタイル
            if (isSameDate(cellDate, today)) {
                cell.classList.add('today');
            }
            
            let indicatorHtml = '';
            if (monthData[i]) {
                const { total, completed } = monthData[i];
                let indicatorClass = 'none';
                if (total === completed && total > 0) {
                    indicatorClass = 'all-done';
                } else if (completed > 0) {
                    indicatorClass = 'partial';
                } else if (total > 0) {
                    indicatorClass = 'none'; // 未完了タスクあり
                }
                
                // タスクがあればインジケーターを表示
                if(total > 0) {
                    indicatorHtml = `<div class="day-indicators"><div class="indicator ${indicatorClass}"></div></div>`;
                }
            }
            
            cell.innerHTML = `
                <span class="day-number">${i}</span>
                ${indicatorHtml}
            `;
            
            cell.addEventListener('click', () => {
                currentDate = new Date(year, month, i);
                switchToDailyView();
                renderDailyTasks();
            });
            
            calendarGrid.appendChild(cell);
        }
    };

    const switchToDailyView = () => {
        btnDailyView.classList.add('active');
        btnMonthlyView.classList.remove('active');
        
        dailyView.classList.add('active');
        monthlyView.classList.remove('active');
        
        dateNavigator.classList.remove('hidden');
        monthNavigator.classList.add('hidden');
    };

    const switchToMonthlyView = () => {
        btnMonthlyView.classList.add('active');
        btnDailyView.classList.remove('active');
        
        monthlyView.classList.add('active');
        dailyView.classList.remove('active');
        
        monthNavigator.classList.remove('hidden');
        dateNavigator.classList.add('hidden');
        
        // カレンダー表示月を、現在選択されている日付の月に合わせる
        currentMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        renderCalendar();
    };

    // === Event Listeners ===
    
    // Modal handlers
    const openAddTaskModal = () => {
        addTaskModal.classList.remove('hidden');
        setTimeout(() => newTaskInput.focus(), 100); // Focus input slightly after animation starts
    };

    const closeAddTaskModal = () => {
        addTaskModal.classList.add('hidden');
        newTaskInput.blur();
    };

    btnOpenAddTask.addEventListener('click', openAddTaskModal);
    btnCloseModal.addEventListener('click', closeAddTaskModal);
    
    // Close modal when clicking on overlay background
    addTaskModal.addEventListener('click', (e) => {
        if (e.target === addTaskModal) {
            closeAddTaskModal();
        }
    });
    
    // View Switch
    btnDailyView.addEventListener('click', switchToDailyView);
    btnMonthlyView.addEventListener('click', switchToMonthlyView);

    // Date Navigation (Daily)
    btnPrevDay.addEventListener('click', () => {
        currentDate.setDate(currentDate.getDate() - 1);
        renderDailyTasks();
    });
    
    btnNextDay.addEventListener('click', () => {
        currentDate.setDate(currentDate.getDate() + 1);
        renderDailyTasks();
    });

    // Date Navigation (Monthly)
    btnPrevMonth.addEventListener('click', () => {
        currentMonthDate.setMonth(currentMonthDate.getMonth() - 1);
        renderCalendar();
    });
    
    btnNextMonth.addEventListener('click', () => {
        currentMonthDate.setMonth(currentMonthDate.getMonth() + 1);
        renderCalendar();
    });

    // Task Actions
    const addTask = () => {
        const text = newTaskInput.value.trim();
        if (!text) return;
        
        const dateKey = formatDateKey(currentDate);
        const tasks = getTasks(dateKey);
        
        const newTask = {
            id: generateId(),
            text: text,
            completed: false,
            createdAt: Date.now()
        };
        
        tasks.push(newTask);
        saveTasks(dateKey, tasks);
        
        newTaskInput.value = '';
        renderDailyTasks();
        closeAddTaskModal();
    };

    btnAddTask.addEventListener('click', addTask);
    
    newTaskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addTask();
        }
    });

    // Task List Interactions (Delegation)
    taskList.addEventListener('click', (e) => {
        const btnDelete = e.target.closest('.btn-delete');
        if (btnDelete) {
            const li = btnDelete.closest('.task-item');
            const taskId = li.dataset.id;
            
            li.classList.add('removing');
            
            setTimeout(() => {
                const dateKey = formatDateKey(currentDate);
                let tasks = getTasks(dateKey);
                
                tasks = tasks.filter(t => t.id !== taskId);
                saveTasks(dateKey, tasks);
                renderDailyTasks();
            }, 300); // 削除アニメーション待機
        }
    });

    taskList.addEventListener('change', (e) => {
        if (e.target.classList.contains('task-checkbox')) {
            const li = e.target.closest('.task-item');
            const taskId = li.dataset.id;
            const completed = e.target.checked;
            
            const dateKey = formatDateKey(currentDate);
            const tasks = getTasks(dateKey);
            const task = tasks.find(t => t.id === taskId);
            
            if (task) {
                task.completed = completed;
                saveTasks(dateKey, tasks);
                
                if (completed) {
                    li.classList.add('completed');
                } else {
                    li.classList.remove('completed');
                }
            }
        }
    });

    // === Background Restore / Midnight Crossing ===
    let lastKnownRealTodayDate = new Date();
    lastKnownRealTodayDate.setHours(0, 0, 0, 0);

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            const now = new Date();
            now.setHours(0, 0, 0, 0);
            
            if (now.getTime() !== lastKnownRealTodayDate.getTime()) {
                if (isSameDate(currentDate, lastKnownRealTodayDate)) {
                    currentDate = new Date(now.getTime());
                    currentMonthDate = new Date(now.getFullYear(), now.getMonth(), 1);
                }
                lastKnownRealTodayDate = new Date(now.getTime());
                
                if (dailyView.classList.contains('active')) {
                    renderDailyTasks();
                } else {
                    renderCalendar();
                }
            }
        }
    });

    // === Initial Render ===
    renderDailyTasks();
});
