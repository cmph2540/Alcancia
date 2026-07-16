// js/theme.js - Gestión de Temas
export class ThemeManager {
    constructor() {
        this.theme = 'light';
        this.listeners = [];
    }

    init() {
        // Cargar tema guardado
        const savedTheme = localStorage.getItem('ahorro_inteligente_theme') || 'light';
        this.setTheme(savedTheme);
        
        // Detectar preferencia del sistema
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
        prefersDark.addEventListener('change', (e) => {
            if (this.theme === 'auto') {
                this.applyTheme(e.matches ? 'dark' : 'light');
            }
        });
    }

    setTheme(theme) {
        this.theme = theme;
        localStorage.setItem('ahorro_inteligente_theme', theme);
        
        if (theme === 'auto') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            this.applyTheme(prefersDark ? 'dark' : 'light');
        } else {
            this.applyTheme(theme);
        }
        
        this.notifyListeners();
    }

    getTheme() {
        return this.theme;
    }

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        
        // Actualizar meta tag para PWA
        const metaThemeColor = document.querySelector('meta[name="theme-color"]');
        if (metaThemeColor) {
            const colors = {
                light: '#FFFFFF',
                dark: '#1A1A2E'
            };
            metaThemeColor.content = colors[theme] || '#FFFFFF';
        }
    }

    toggleTheme() {
        const themes = ['light', 'dark', 'auto'];
        const currentIndex = themes.indexOf(this.theme);
        const nextIndex = (currentIndex + 1) % themes.length;
        this.setTheme(themes[nextIndex]);
    }

    addListener(listener) {
        this.listeners.push(listener);
    }

    notifyListeners() {
        this.listeners.forEach(listener => listener(this.theme));
    }
}