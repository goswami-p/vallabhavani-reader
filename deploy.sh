#!/bin/bash
# Bump build id everywhere, then deploy. Usage: ./deploy.sh
set -e; cd "$(dirname "$0")"
B=$(date +%s)
sed -i -E "s/\?v=[0-9]+/?v=$B/g; s/(name=\"vv-build\" content=\")[0-9]+/\1$B/" index.html
echo "{\"build\":\"$B\"}" > version.json
~/gsst-site/tools/node_modules/.bin/firebase deploy --only hosting --project vallabhavani --account rishigoswamiformal@gmail.com | tail -1
echo "build $B"
