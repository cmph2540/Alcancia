// js/savings.js - Gestión de Ahorros
export class SavingsManager {
    constructor(storage) {
        this.storage = storage;
        this.savings = [];
        this.listeners = [];
    }

    // Establecer ahorros
    setSavings(savings) {
        this.savings = savings;
        this.notifyListeners();
    }

    // Obtener todos los ahorros
    getSavings() {
        return this.savings;
    }

    // Registrar nuevo ahorro
    addSavings(amount, goalId, note = '') {
        const normalizedAmount = Number(amount);
        if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
            throw new Error('El monto del ahorro debe ser mayor que cero');
        }
        const saving = {
            id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
            amount: normalizedAmount,
            goalId: goalId,
            note: note,
            date: new Date().toISOString(),
            time: new Date().toLocaleTimeString()
        };

        this.savings.push(saving);
        this.saveSavings();
        this.notifyListeners();
        return saving;
    }

    // Deshacer último ahorro
    undoLastSavings() {
        if (this.savings.length === 0) return null;
        
        const lastSaving = this.savings.pop();
        this.saveSavings();
        this.notifyListeners();
        return lastSaving;
    }

    removeSavingsByGoal(goalId) {
        this.savings = this.savings.filter(saving => saving.goalId !== goalId);
        this.saveSavings();
        this.notifyListeners();
    }

    // Obtener estadísticas
    getStats() {
        if (this.savings.length === 0) {
            return {
                total: 0,
                count: 0,
                average: 0,
                max: 0,
                min: 0,
                streak: 0
            };
        }

        const amounts = this.savings.map(s => s.amount);
        const total = amounts.reduce((a, b) => a + b, 0);
        const average = total / amounts.length;
        const max = Math.max(...amounts);
        const min = Math.min(...amounts);
        const streak = this.calculateStreak();

        return {
            total,
            count: amounts.length,
            average,
            max,
            min,
            streak
        };
    }

    // Calcular racha de días consecutivos
    calculateStreak() {
        if (this.savings.length === 0) return 0;

        // Ordenar por fecha
        const sorted = [...this.savings].sort((a, b) => 
            new Date(b.date) - new Date(a.date)
        );

        const savedDays = new Set(sorted.map(saving => {
            const date = new Date(saving.date);
            date.setHours(0, 0, 0, 0);
            return date.getTime();
        }));
        let streak = 0;
        let currentDate = new Date();
        currentDate.setHours(0, 0, 0, 0);

        while (savedDays.has(currentDate.getTime())) {
            streak++;
            currentDate.setDate(currentDate.getDate() - 1);
        }

        return streak;
    }

    // Obtener ahorros por meta
    getSavingsByGoal(goalId) {
        return this.savings.filter(s => s.goalId === goalId);
    }

    // Obtener ahorros por fecha
    getSavingsByDate(date) {
        const targetDate = new Date(date);
        targetDate.setHours(0, 0, 0, 0);
        
        return this.savings.filter(s => {
            const savingDate = new Date(s.date);
            savingDate.setHours(0, 0, 0, 0);
            return savingDate.getTime() === targetDate.getTime();
        });
    }

    // Guardar ahorros en storage
    saveSavings() {
        this.storage.save('savings', this.savings);
    }

    // Notificar a los listeners
    notifyListeners() {
        this.listeners.forEach(listener => listener(this.savings));
    }

    // Registrar listener
    addListener(listener) {
        this.listeners.push(listener);
    }
}
