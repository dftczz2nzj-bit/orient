export const VERSION = 'v2.578';
export const BUILD_DATE = '2027-01-02T09:04Z';
export const publiee = () => new Date(BUILD_DATE).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(/[, ]+/, ' à ');
