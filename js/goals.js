// js/goals.js - Gestión de Metas
export class GoalManager {
    constructor(storage) {
        this.storage = storage;
        this.goals = [];
        this.maxGoals = 3;
        this.listeners = [];
    }

    // Establecer metas
    setGoals(goals) {
        this.goals = goals;
        this.notifyListeners();
    }

    // Obtener todas las metas
    getGoals() {
        return this.goals;
    }

    // Obtener meta activa (primera meta no completada)
    getActiveGoal() {
        return this.goals.find(goal => !goal.completed) || null;
    }

    // Crear nueva meta
    createGoal(goalData) {
        if (this.goals.length >= this.maxGoals) {
            throw new Error(`Máximo ${this.maxGoals} metas permitidas`);
        }

        const target = Number(goalData.target);
        const days = Number.parseInt(goalData.days, 10);
        const name = String(goalData.name || '').trim();
        if (!name || !Number.isFinite(target) || target <= 0 || !Number.isInteger(days) || days <= 0) {
            throw new Error('Completa un nombre y valores válidos para la meta');
        }
        const newGoal = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
            name,
            target,
            days,
            color: goalData.color || '#4CAF50',
            icon: goalData.icon || '💰',
            type: goalData.type || 'alcancia',
            createdAt: new Date().toISOString(),
            savedAmount: 0,
            completed: false,
            dailySavings: []
        };

        this.goals.push(newGoal);
        this.saveGoals();
        this.notifyListeners();
        return newGoal;
    }

    // Editar meta existente
    editGoal(id, updatedData) {
        const index = this.goals.findIndex(goal => goal.id === id);
        if (index === -1) throw new Error('Meta no encontrada');

        const goal = this.goals[index];
        const target = Number(updatedData.target);
        const days = Number.parseInt(updatedData.days, 10);
        const name = String(updatedData.name || '').trim();
        if (!name || !Number.isFinite(target) || target <= 0 || !Number.isInteger(days) || days <= 0) {
            throw new Error('Completa un nombre y valores válidos para la meta');
        }
        if (target < goal.savedAmount) throw new Error('El objetivo no puede ser menor que lo ya ahorrado');
        const oldDays = goal.days;
        const oldTarget = goal.target;
        
        // Actualizar datos
        Object.assign(goal, { ...updatedData, name, target, days });
        
        // Recalcular si cambian días o target
        if (days !== oldDays || target !== oldTarget) {
            this.recalculateGoal(goal);
        }

        this.saveGoals();
        this.notifyListeners();
        return goal;
    }

    // Eliminar meta
    deleteGoal(id, confirmDelete = true) {
        if (confirmDelete) {
            if (!confirm('¿Estás seguro de que quieres eliminar esta meta?')) {
                return false;
            }
        }
        
        this.goals = this.goals.filter(goal => goal.id !== id);
        this.saveGoals();
        this.notifyListeners();
        return true;
    }

    // Registrar ahorro en una meta
    addSavings(goalId, amount) {
        const goal = this.goals.find(g => g.id === goalId);
        if (!goal) throw new Error('Meta no encontrada');
        const normalizedAmount = Number(amount);
        if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) throw new Error('El monto del ahorro debe ser mayor que cero');

        // Verificar que no exceda el objetivo
        if (goal.savedAmount + normalizedAmount > goal.target) {
            throw new Error('El ahorro excede el objetivo de la meta');
        }

        goal.savedAmount += normalizedAmount;
        goal.dailySavings.push({
            date: new Date().toISOString(),
            amount: normalizedAmount,
            time: new Date().toLocaleTimeString()
        });

        // Verificar si se completó la meta
        if (goal.savedAmount >= goal.target) {
            goal.completed = true;
            this.triggerCelebration(goal);
        }

        this.saveGoals();
        this.notifyListeners();
        return goal;
    }

    // Recalcular montos de ahorro automáticamente
    recalculateGoal(goal) {
        const remaining = goal.target - goal.savedAmount;
        const daysLeft = this.getDaysLeft(goal);
        
        if (daysLeft <= 0) return;

        // Redondear hacia arriba evita que el plan se quede corto al llegar a la fecha.
        const baseAmount = Math.ceil(remaining / daysLeft);
        const options = this.generateAmountOptions(baseAmount, remaining);
        
        goal.dailyOptions = options;
        this.saveGoals();
        return options;
    }

    // Generar opciones de ahorro psicológicamente amigables
    generateAmountOptions(baseAmount, totalRemaining) {
        const options = [];
        if (!Number.isFinite(totalRemaining) || totalRemaining <= 0) return options;
        const multipliers = [0.45, 0.7, 1, 1.3, 1.7, 2.2];
        
        // Generar opciones base
        multipliers.forEach(mult => {
            let amount = Math.round(baseAmount * mult);
            // Redondear a números amigables
            amount = this.roundToFriendly(amount);
            if (amount > 0 && amount <= totalRemaining) {
                options.push(amount);
            }
        });

        const desiredCount = Math.min(6, Math.floor(totalRemaining));
        const step = Math.max(1, this.roundToFriendly(Math.max(baseAmount * 0.25, 1)));

        // Completar seis importes distintos cuando el redondeo produce duplicados.
        while (options.length < desiredCount) {
            const largest = options.length ? Math.max(...options) : 0;
            const next = Math.min(totalRemaining, Math.max(largest + step, largest + 1));
            if (options.includes(next)) {
                break;
            }
            options.push(next);
        }

        // En el último día o en metas muy pequeñas puede no haber espacio hacia arriba.
        for (let amount = 1; options.length < desiredCount && amount <= totalRemaining; amount++) {
            if (!options.includes(amount)) options.push(amount);
        }

        return [...new Set(options)].sort((a, b) => a - b).slice(0, 6);
    }

    // Redondear a números amigables
    roundToFriendly(number) {
        if (number < 50) {
            return Math.round(number / 5) * 5 || 1;
        } else if (number < 100) {
            return Math.round(number / 25) * 25 || 25;
        } else if (number < 1000) {
            return Math.round(number / 100) * 100;
        } else if (number < 10000) {
            return Math.round(number / 500) * 500;
        } else {
            return Math.round(number / 1000) * 1000;
        }
    }

    // Calcular días restantes
    getDaysLeft(goal) {
        const created = new Date(goal.createdAt);
        const now = new Date();
        const daysUsed = Math.floor((now - created) / (1000 * 60 * 60 * 24));
        return Math.max(0, goal.days - daysUsed);
    }

    // Calcular progreso
    getProgress(goal) {
        return Math.min(100, (goal.savedAmount / goal.target) * 100);
    }

    // Guardar metas en storage
    saveGoals() {
        this.storage.save('goals', this.goals);
    }

    // Notificar a los listeners
    notifyListeners() {
        this.listeners.forEach(listener => listener(this.goals));
    }

    // Registrar listener
    addListener(listener) {
        this.listeners.push(listener);
    }

    // Disparar celebración al completar meta
    triggerCelebration(goal) {
        console.log('🎉 Meta completada:', goal.name);
        // La UI manejará la celebración visual
    }
}
