try {
    const preferred = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = localStorage.getItem('khanPost_theme') || preferred;
} catch {
    document.documentElement.dataset.theme = 'light';
}
