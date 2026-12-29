export const VERSION = 'v2.469';
export const BUILD_DATE = '2026-12-29T11:30Z';
export const publiee = () => new Date(BUILD_DATE).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(/[, ]+/, ' à ');
