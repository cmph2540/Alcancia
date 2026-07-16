// js/app.js - Módulo Principal
import { StorageManager } from './storage.js';
import { GoalManager } from './goals.js';
import { SavingsManager } from './savings.js';
import { UIHandler } from './ui.js';
import { ThemeManager } from './theme.js';

class App {
    constructor() {
        this.storage = new StorageManager();
        this.goalManager = new GoalManager(this.storage);
        this.savingsManager = new SavingsManager(this.storage);
        this.themeManager = new ThemeManager();
        this.ui = new UIHandler(this);
        
        this.init();
    }

    init() {
        // Inicializar temas
        this.themeManager.init();
        
        // Cargar datos guardados
        this.loadData();
        
        // Configurar eventos de UI
        this.ui.setupEventListeners();
        
        // Actualizar vista inicial
        this.ui.updateAll();
        this.ui.navigateFromHash();
        
        // Verificar recordatorios
        this.checkReminders();
        
        console.log('🚀 Ahorro Inteligente iniciado correctamente');
    }

    loadData() {
        const data = this.storage.loadAll();
        if (data) {
            this.goalManager.setGoals(data.goals || []);
            this.savingsManager.setSavings(data.savings || []);
        }
    }

    checkReminders() {
        // Verificar si hay recordatorios pendientes
        const settings = this.storage.get('settings') || {};
        if (settings.reminders) {
            // Lógica para verificar recordatorios
            console.log('Recordatorios configurados:', settings.reminders);
        }
    }

    // Método para reiniciar la aplicación
    resetApp() {
        if (confirm('¿Estás seguro de que quieres reiniciar la aplicación? Se perderán todos los datos.')) {
            if (confirm('Confirmación doble: ¿Realmente quieres eliminar todos los datos?')) {
                this.storage.clearAll();
                this.goalManager.setGoals([]);
                this.savingsManager.setSavings([]);
                this.ui.updateAll();
                console.log('🗑️ Aplicación reiniciada');
            }
        }
    }
}

// Iniciar aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});

export { App };
