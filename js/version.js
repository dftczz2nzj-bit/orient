export const VERSION = 'v2.524';
export const BUILD_DATE = '2026-12-31T03:23Z';
export const publiee = () => new Date(BUILD_DATE).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(/[, ]+/, ' à ');
