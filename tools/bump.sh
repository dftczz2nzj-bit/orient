#!/bin/sh
# Met à jour js/version.js (numéro suivant, date) ; à lancer avant chaque commit.
node "$(dirname "$0")/doublons.mjs" || exit 1
N=$(( $(sed -n "s/.*v2\.\([0-9]*\).*/\1/p" js/version.js) + 1 ))
echo "export const VERSION = 'v2.$N';" > js/version.js
echo "export const BUILD_DATE = '$(date -u '+%d/%m %H:%M')';" >> js/version.js
