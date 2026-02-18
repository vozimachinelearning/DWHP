/*jshint esnext: true */

export function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

export function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

export async function setPersistentItem(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        console.error('LocalStorage set error', e);
    }
}

export async function getPersistentItem(key) {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        console.error('LocalStorage get error', e);
        return null;
    }
}

export async function removePersistentItem(key) {
    try {
        localStorage.removeItem(key);
    } catch (e) {
        console.error('LocalStorage remove error', e);
    }
}
