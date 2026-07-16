// js/storage.js - Gestión de LocalStorage
export class StorageManager {
    constructor() {
        this.prefix = 'ahorro_inteligente_';
    }

    // Guardar datos en localStorage
    save(key, data) {
        try {
            const jsonData = JSON.stringify(data);
            localStorage.setItem(this.prefix + key, jsonData);
            return true;
        } catch (error) {
            console.error('Error al guardar en localStorage:', error);
            return false;
        }
    }

    // Cargar datos desde localStorage
    load(key) {
        try {
            const data = localStorage.getItem(this.prefix + key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error al cargar desde localStorage:', error);
            return null;
        }
    }

    // Eliminar datos
    remove(key) {
        try {
            localStorage.removeItem(this.prefix + key);
            return true;
        } catch (error) {
            console.error('Error al eliminar de localStorage:', error);
            return false;
        }
    }

    // Guardar todos los datos importantes
    saveAll(data) {
        this.save('goals', data.goals || []);
        this.save('savings', data.savings || []);
        this.save('settings', data.settings || {});
        this.save('stats', data.stats || {});
        this.save('achievements', data.achievements || []);
        this.save('preferences', data.preferences || {});
    }

    // Cargar todos los datos
    loadAll() {
        return {
            goals: this.load('goals') || [],
            savings: this.load('savings') || [],
            settings: this.load('settings') || {},
            stats: this.load('stats') || {},
            achievements: this.load('achievements') || [],
            preferences: this.load('preferences') || {}
        };
    }

    // Limpiar todos los datos
    clearAll() {
        const keys = ['goals', 'savings', 'settings', 'stats', 'achievements', 'preferences'];
        keys.forEach(key => this.remove(key));
    }

    // Exportar datos como JSON
    exportData() {
        const data = this.loadAll();
        return JSON.stringify(data, null, 2);
    }

    // Importar datos desde JSON
    importData(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            if (!data || typeof data !== 'object' ||
                (data.goals !== undefined && !Array.isArray(data.goals)) ||
                (data.savings !== undefined && !Array.isArray(data.savings))) {
                throw new Error('Formato de respaldo inválido');
            }
            this.saveAll(data);
            return true;
        } catch (error) {
            console.error('Error al importar datos:', error);
            return false;
        }
    }
}
