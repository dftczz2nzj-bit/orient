#!/bin/sh
# Met à jour js/version.js (numéro suivant, date) ; à lancer avant chaque commit.
node "$(dirname "$0")/doublons.mjs" || exit 1
N=$(( $(sed -n "s/.*v2\.\([0-9]*\).*/\1/p" js/version.js) + 1 ))
sed -i "s|css/style.css[^\"]*\"|css/style.css?v=2.$N\"|" "$(dirname "$0")/../index.html"
echo "export const VERSION = 'v2.$N';" > js/version.js
echo "export const BUILD_DATE = '$(date -u '+%Y-%m-%dT%H:%MZ')';" >> js/version.js
echo "export const publiee = () => new Date(BUILD_DATE).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(/[, ]+/, ' à ');" >> js/version.js
