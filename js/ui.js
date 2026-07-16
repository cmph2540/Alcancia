// js/ui.js - Manejo de la Interfaz de Usuario
export class UIHandler {
    constructor(app) {
        this.app = app;
        this.currentPage = 'inicio';
        this.selectedGoalId = null;
        this.dailyOptions = [];
        
        // Referencias a elementos
        this.elements = {
            navLinks: document.querySelectorAll('.nav-link'),
            pages: document.querySelectorAll('.page'),
            navToggle: document.getElementById('navToggle'),
            goalsGrid: document.getElementById('goalsGrid'),
            optionsGrid: document.getElementById('optionsGrid'),
            progressFill: document.getElementById('progressFill'),
            piggyBank: document.getElementById('piggyBank'),
            modal: document.getElementById('goalModal'),
            goalForm: document.getElementById('goalForm'),
            modalTitle: document.getElementById('modalTitle'),
            addGoalBtn: document.getElementById('addGoalBtn'),
            exportBtn: document.getElementById('exportData'),
            importBtn: document.getElementById('importData'),
            resetBtn: document.getElementById('resetApp'),
            themeBtns: document.querySelectorAll('.theme-btn'),
            soundToggle: document.getElementById('soundToggle')
        };
    }

    setupEventListeners() {
        // Navegación
        this.elements.navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateTo(e.currentTarget.dataset.page, { updateUrl: true });
            });
        });

        window.addEventListener('hashchange', () => this.navigateFromHash());

        this.elements.navToggle.addEventListener('click', () => {
            this.elements.navToggle.classList.toggle('active');
            document.querySelector('.nav-links').classList.toggle('active');
        });

        // Modal de metas
        this.elements.addGoalBtn.addEventListener('click', () => this.openModal());
        document.querySelector('.modal-close').addEventListener('click', () => this.closeModal());
        this.elements.modal.addEventListener('click', (e) => {
            if (e.target === this.elements.modal) this.closeModal();
        });
        this.elements.goalForm.addEventListener('submit', (e) => this.handleGoalSubmit(e));

        // Alcancía - interacción
        this.elements.piggyBank.addEventListener('click', () => this.handlePiggyBankClick());

        // Configuración
        this.elements.themeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.app.themeManager.setTheme(btn.dataset.theme);
                this.updateThemeButtons();
            });
        });

        this.elements.exportBtn.addEventListener('click', () => this.exportData());
        this.elements.importBtn.addEventListener('click', () => this.importData());
        this.elements.resetBtn.addEventListener('click', () => this.app.resetApp());

        // Guardar configuración de sonido
        this.elements.soundToggle.addEventListener('change', (e) => {
            this.app.storage.save('preferences', {
                sounds: e.target.checked
            });
        });

        // Teclado - cerrar modal con Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
    }

    navigateTo(page, { updateUrl = false } = {}) {
        if (!document.getElementById(page)) return;
        // Actualizar navegación
        this.elements.navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.page === page);
        });

        // Mostrar página correspondiente
        this.elements.pages.forEach(p => {
            p.classList.toggle('active', p.id === page);
        });

        this.currentPage = page;

        if (updateUrl && window.location.hash !== `#${page}`) {
            window.location.hash = page;
        }

        // Actualizar contenido según página
        if (page === 'inicio') this.updateDashboard();
        if (page === 'metas') this.updateGoals();
        if (page === 'estadisticas') this.updateStats();

        // Cerrar menú móvil
        this.elements.navToggle.classList.remove('active');
        document.querySelector('.nav-links').classList.remove('active');
    }

    navigateFromHash() {
        this.navigateTo(window.location.hash.slice(1) || 'inicio');
    }

    updateAll() {
        this.updateDashboard();
        this.updateGoals();
        this.updateStats();
        this.updateThemeButtons();
        this.loadPreferences();
    }

    updateDashboard() {
        const goals = this.app.goalManager.getGoals();
        const activeGoal = this.app.goalManager.getActiveGoal();
        const stats = this.app.savingsManager.getStats();

        // Actualizar resumen
        document.getElementById('totalSaved').textContent = `$${stats.total.toLocaleString()}`;
        document.getElementById('streakDays').textContent = `${stats.streak} días`;

        if (activeGoal) {
            const progress = this.app.goalManager.getProgress(activeGoal);
            document.getElementById('progressPercent').textContent = `${Math.round(progress)}%`;
            
            // Actualizar alcancía
            this.updatePiggyBank(progress);
            
            // Actualizar opciones diarias
            this.updateDailyOptions(activeGoal);
        } else {
            document.getElementById('progressPercent').textContent = '0%';
            this.updatePiggyBank(0);
            this.updateDailyOptions(null);
        }

        // Frase motivacional
        this.updateMotivationalQuote(stats);
    }

    updatePiggyBank(progress) {
        const fill = this.elements.progressFill;
        if (fill instanceof SVGElement) {
            const fillHeight = 112 * (progress / 100);
            fill.setAttribute('y', String(158 - fillHeight));
            fill.setAttribute('height', String(fillHeight));
        } else {
            fill.style.height = `${progress}%`;
        }

        // Cambiar expresión de la alcancía según progreso
        const snout = document.querySelector('.piggy-snout');
        const eyes = document.querySelectorAll('.piggy-eye');
        
        if (progress >= 100) {
            // Celebración
            snout.style.fill = '#FFD700';
            snout.style.backgroundColor = '#FFD700';
            eyes.forEach(eye => {
                eye.style.backgroundColor = '#FFD700';
            });
        } else if (progress >= 75) {
            snout.style.fill = '#FFB6C8';
            snout.style.backgroundColor = '#FFB6C8';
            eyes.forEach(eye => {
                eye.style.backgroundColor = 'white';
            });
        } else if (progress >= 50) {
            snout.style.fill = '#FFB6C8';
            snout.style.backgroundColor = '#FFB6C8';
        } else if (progress >= 25) {
            snout.style.fill = '#FFC0CB';
            snout.style.backgroundColor = '#FFC0CB';
        } else {
            snout.style.fill = '#FFC0CB';
            snout.style.backgroundColor = '#FFC0CB';
            eyes.forEach(eye => { eye.style.backgroundColor = 'white'; });
        }
    }

    updateDailyOptions(goal) {
        const grid = this.elements.optionsGrid;
        grid.innerHTML = '';

        if (!goal) {
            grid.innerHTML = '<p>No hay metas activas. ¡Crea una meta para empezar!</p>';
            return;
        }

        const remaining = goal.target - goal.savedAmount;
        const daysLeft = Math.max(1, this.app.goalManager.getDaysLeft(goal));
        const requiredToday = Math.ceil(remaining / daysLeft);
        // Se recalcula en cada vista para reflejar cada ahorro y cada día transcurrido.
        const options = this.app.goalManager.generateAmountOptions(requiredToday, remaining);
        const recommendedAmount = options.reduce((closest, amount) =>
            Math.abs(amount - requiredToday) < Math.abs(closest - requiredToday) ? amount : closest,
        options[0]);

        this.dailyOptions = options;

        options.forEach(amount => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'option-card';
            card.setAttribute('aria-label', `Ahorrar $${amount.toLocaleString()}`);
            const description = amount === recommendedAmount
                ? 'Ritmo recomendado'
                : amount < requiredToday
                    ? 'Ahorro ligero'
                    : 'Adelanta tu meta';
            card.innerHTML = `
                <div class="option-amount">$${amount.toLocaleString()}</div>
                <div class="option-label">${description}</div>
            `;
            card.addEventListener('click', () => this.selectDailyOption(amount, goal));
            grid.appendChild(card);
        });
    }

    selectDailyOption(amount, goal) {
        // Verificar que no exceda el objetivo
        if (goal.savedAmount + amount > goal.target) {
            alert('Este monto excede el objetivo de la meta');
            return;
        }

        // Registrar ahorro
        try {
            this.app.goalManager.addSavings(goal.id, amount);
            this.app.savingsManager.addSavings(amount, goal.id);
            
            // Actualizar UI
            this.updateAll();
            
            // Mostrar confirmación
            this.showNotification(`¡Has ahorrado $${amount.toLocaleString()}! 🎉`);
            
            // Efecto de moneda
            this.animateCoin(amount);
        } catch (error) {
            alert(error.message);
        }
    }

    animateCoin(amount) {
        const coin = document.createElement('div');
        coin.className = 'coin-animation';
        coin.textContent = '💰';
        coin.style.position = 'fixed';
        coin.style.fontSize = '3rem';
        coin.style.left = '50%';
        coin.style.top = '50%';
        coin.style.transform = 'translate(-50%, -50%) scale(0)';
        coin.style.zIndex = '9999';
        coin.style.pointerEvents = 'none';
        coin.style.transition = 'all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)';
        
        document.body.appendChild(coin);
        
        // Animar
        requestAnimationFrame(() => {
            coin.style.transform = 'translate(-50%, -80%) scale(1.5)';
            coin.style.opacity = '1';
        });
        
        setTimeout(() => {
            coin.style.transform = 'translate(-50%, -200%) scale(0.5)';
            coin.style.opacity = '0';
        }, 600);
        
        setTimeout(() => {
            document.body.removeChild(coin);
        }, 1200);
    }

    showNotification(message) {
        // Implementar notificación simple
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: #4CAF50;
            color: white;
            padding: 15px 25px;
            border-radius: 10px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 9999;
            animation: slideUp 0.3s ease;
            font-weight: 500;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transition = 'opacity 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }

    updateGoals() {
        const grid = this.elements.goalsGrid;
        const goals = this.app.goalManager.getGoals();
        
        if (goals.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <p style="text-align:center;color:var(--text-secondary);padding:40px;">
                        🎯 No hay metas creadas.<br>
                        ¡Crea tu primera meta haciendo clic en "Nueva Meta"!
                    </p>
                </div>
            `;
            return;
        }

        grid.innerHTML = goals.map(goal => `
            <div class="goal-card" style="border-left-color: ${goal.color}">
                <div class="goal-header">
                    <div>
                        <span class="goal-icon">${goal.icon}</span>
                        <span class="goal-name">${goal.name}</span>
                    </div>
                    <span style="font-size:0.8rem;color:var(--text-secondary)">
                        ${goal.completed ? '✅ Completada' : '🔄 En progreso'}
                    </span>
                </div>
                <div class="goal-target">
                    $${goal.savedAmount.toLocaleString()} / $${goal.target.toLocaleString()}
                </div>
                <div class="goal-progress">
                    <div class="progress-bar">
                        <div class="progress-fill-goal" style="width:${this.app.goalManager.getProgress(goal)}%;background-color:${goal.color}"></div>
                    </div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:0.9rem;color:var(--text-secondary)">
                    <span>${this.app.goalManager.getDaysLeft(goal)} días restantes</span>
                    <span>${Math.round(this.app.goalManager.getProgress(goal))}%</span>
                </div>
                ${!goal.completed ? `
                    <div class="goal-actions">
                        <button class="btn-edit" data-goal-id="${goal.id}">✏️ Editar</button>
                        <button class="btn-delete" data-goal-id="${goal.id}">🗑️ Eliminar</button>
                    </div>
                ` : ''}
            </div>
        `).join('');

        // Eventos para botones de acción
        grid.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const goalId = e.target.dataset.goalId;
                this.openModal(goalId);
            });
        });

        grid.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const goalId = e.target.dataset.goalId;
                if (this.app.goalManager.deleteGoal(goalId)) {
                    this.app.savingsManager.removeSavingsByGoal(goalId);
                    this.updateAll();
                }
            });
        });
    }

    updateStats() {
        const stats = this.app.savingsManager.getStats();
        const activeGoal = this.app.goalManager.getActiveGoal();
        
        document.getElementById('statTotal').textContent = `$${stats.total.toLocaleString()}`;
        document.getElementById('statAverage').textContent = `$${stats.average.toFixed(0)}`;
        document.getElementById('statMax').textContent = `$${stats.max.toLocaleString()}`;
        document.getElementById('statDaysLeft').textContent = activeGoal ? 
            this.app.goalManager.getDaysLeft(activeGoal) : 0;

        // Actualizar calendario
        this.updateCalendar();
    }

    renderLegacyCalendar() {
        const grid = document.getElementById('calendarGrid');
        grid.innerHTML = '';

        // Mostrar últimos 30 días
        const today = new Date();
        const savings = this.app.savingsManager.getSavings();
        const savedDates = new Set(savings.map(s => 
            new Date(s.date).toDateString()
        ));

        for (let i = 29; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            
            const dayEl = document.createElement('div');
            dayEl.className = 'calendar-day';
            
            const dateKey = date.toDateString();
            if (savedDates.has(dateKey)) {
                dayEl.classList.add('has-saved');
                dayEl.textContent = '●';
            } else if (i < 1) {
                dayEl.classList.add('missed');
                dayEl.textContent = '○';
            } else {
                dayEl.textContent = '·';
            }
            
            dayEl.title = date.toLocaleDateString();
            grid.appendChild(dayEl);
        }
    }

    updateCalendar() {
        const grid = document.getElementById('calendarGrid');
        if (!grid) return;

        grid.innerHTML = '';
        const savingsByDate = new Map();
        this.app.savingsManager.getSavings().forEach(saving => {
            const key = new Date(saving.date).toDateString();
            savingsByDate.set(key, (savingsByDate.get(key) || 0) + Number(saving.amount || 0));
        });

        const today = new Date();
        for (let i = 29; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateKey = date.toDateString();
            const savedAmount = savingsByDate.get(dateKey);
            const dayEl = document.createElement('div');
            dayEl.className = 'calendar-day';

            if (savedAmount) {
                dayEl.classList.add('has-saved');
                dayEl.title = `${date.toLocaleDateString()}: ahorraste $${savedAmount.toLocaleString()}`;
            } else if (i === 0) {
                dayEl.classList.add('missed');
                dayEl.title = `${date.toLocaleDateString()}: sin ahorro registrado`;
            } else {
                dayEl.classList.add('no-saved');
                dayEl.title = `${date.toLocaleDateString()}: sin ahorro registrado`;
            }

            dayEl.innerHTML = `<span>${date.getDate()}</span>${savedAmount ? '<small>✓</small>' : ''}`;
            dayEl.setAttribute('aria-label', dayEl.title);
            grid.appendChild(dayEl);
        }
    }

    updateMotivationalQuote(stats) {
        const quotes = [
            "El hábito del ahorro es la base de la libertad financiera",
            "Pequeños ahorros construyen grandes sueños",
            "Cada moneda cuenta en el camino hacia tus metas",
            "El mejor momento para empezar a ahorrar es ahora",
            "La disciplina hoy, es libertad mañana",
            "Ahorrar no es privarse, es invertir en tus sueños",
            "El dinero ahorrado es dinero ganado",
            "Constancia y paciencia, la fórmula del éxito"
        ];

        let quoteIndex = Math.floor(Math.random() * quotes.length);
        const quoteEl = document.querySelector('.motivational-quote p');
        if (quoteEl) {
            quoteEl.textContent = `"${quotes[quoteIndex]}"`;
        }
    }

    updateThemeButtons() {
        const currentTheme = this.app.themeManager.getTheme();
        this.elements.themeBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === currentTheme);
        });
    }

    loadPreferences() {
        const prefs = this.app.storage.load('preferences') || {};
        if (this.elements.soundToggle) {
            this.elements.soundToggle.checked = prefs.sounds !== false;
        }
    }

    openModal(goalId = null) {
        this.selectedGoalId = goalId;
        const form = this.elements.goalForm;
        form.reset();
        
        if (goalId) {
            const goal = this.app.goalManager.getGoals().find(g => g.id === goalId);
            if (goal) {
                this.elements.modalTitle.textContent = 'Editar Meta';
                document.getElementById('goalName').value = goal.name;
                document.getElementById('goalTarget').value = goal.target;
                document.getElementById('goalDays').value = goal.days;
                document.getElementById('goalColor').value = goal.color;
                document.getElementById('goalIcon').value = goal.icon;
            }
        } else {
            this.elements.modalTitle.textContent = 'Nueva Meta';
        }
        
        this.elements.modal.classList.add('active');
    }

    closeModal() {
        this.elements.modal.classList.remove('active');
        this.selectedGoalId = null;
        this.elements.goalForm.reset();
    }

    handleGoalSubmit(e) {
        e.preventDefault();
        
        const formData = {
            name: document.getElementById('goalName').value,
            target: document.getElementById('goalTarget').value,
            days: document.getElementById('goalDays').value,
            color: document.getElementById('goalColor').value,
            icon: document.getElementById('goalIcon').value
        };

        try {
            if (this.selectedGoalId) {
                // Editar meta existente
                this.app.goalManager.editGoal(this.selectedGoalId, formData);
                this.showNotification('✅ Meta actualizada correctamente');
            } else {
                // Crear nueva meta
                this.app.goalManager.createGoal(formData);
                this.showNotification('🎯 Meta creada correctamente');
            }
            
            this.closeModal();
            this.updateAll();
        } catch (error) {
            alert(error.message);
        }
    }

    handlePiggyBankClick() {
        // Interacción divertida con la alcancía
        const piggy = this.elements.piggyBank;
        piggy.classList.remove('is-bouncing');
        void piggy.offsetWidth;
        piggy.classList.add('is-bouncing');
        this.navigateTo('metas', { updateUrl: true });

        if (!this.app.goalManager.getActiveGoal()) {
            setTimeout(() => this.openModal(), 220);
        }

        // Efecto de sonido (si está habilitado)
        const prefs = this.app.storage.load('preferences') || {};
        if (prefs.sounds !== false) {
            this.playSound('click');
        }
    }

    playSound(type) {
        // Implementación simple de sonidos usando Web Audio API
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            
            if (type === 'click') {
                oscillator.frequency.value = 800;
                gainNode.gain.value = 0.1;
                oscillator.start();
                oscillator.stop(audioCtx.currentTime + 0.05);
            } else if (type === 'coin') {
                oscillator.frequency.value = 1200;
                gainNode.gain.value = 0.15;
                oscillator.start();
                oscillator.stop(audioCtx.currentTime + 0.1);
            }
        } catch (error) {
            console.log('Audio no disponible');
        }
    }

    exportData() {
        const data = this.app.storage.exportData();
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ahorro_inteligente_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.showNotification('📤 Datos exportados correctamente');
    }

    importData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = (e) => {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const success = this.app.storage.importData(event.target.result);
                    if (success) {
                        this.app.loadData();
                        this.updateAll();
                        this.showNotification('📥 Datos importados correctamente');
                    } else {
                        alert('Error al importar los datos');
                    }
                } catch (error) {
                    alert('Error al leer el archivo');
                }
            };
            reader.readAsText(file);
        };
        input.click();
    }
}
