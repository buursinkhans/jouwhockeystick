#!/usr/bin/env bash
# Issue handling of the Verkeersmonitor watchdog (docs/verkeersmonitor.md).
# Extracted from the workflow so it can be tested with a fake `gh`.
#   heartbeat           find or create the heartbeat issue, print "number=" and "created=" lines
#   alert <body> <state> <alarm>   create, update or close the single alert issue
# Needs GH_REPO and GH_TOKEN (gh reads both). Never touches issues without the marker.
set -euo pipefail

MARKER='<!-- verkeersmonitor-waakhond -->'

heartbeat() {
  gh label create verkeer --color 0E8A16 --description "Hartslag van de Verkeersmonitor" --force >/dev/null
  gh label create beveiliging --color B60205 --description "Wekelijkse beveiligingscontrole" --force >/dev/null
  local number body
  number=$(gh issue list --label verkeer --state open --limit 100 --json number,title --jq '[.[] | select(.title == "Verkeersmonitor hartslag")][0].number // empty')
  if [ -z "$number" ]; then
    body=$(mktemp)
    cat > "$body" <<'TEXT'
Technisch issue: de dagelijkse taak "Verkeersmonitor" zet hier elke ochtend één hartslag-reactie. De workflow "Verkeersmonitor waakhond" controleert dat de laatste geslaagde hartslag maximaal 30 uur oud is. Reageer hier niet zelf; reacties van anderen dan de eigenaar en de bots tellen niet mee.

Een hartslag bevat alleen een niveau (groen, oranje, rood), vaste codes en aantallen. Nooit IP-adressen, URL's of user-agents. Zie docs/verkeersmonitor.md.
TEXT
    number=$(gh issue create --title "Verkeersmonitor hartslag" --label verkeer --body-file "$body" | grep -o '[0-9]*$')
  fi
  echo "number=$number"
  echo "created=$(gh api "repos/$GH_REPO/issues/$number" --jq .created_at)"
}

alert() {
  local body="$1" state="$2" alarm="$3" existing title
  existing=$(gh issue list --label beveiliging --state open --limit 100 --json number,body \
    --jq "[.[] | select(.body | contains(\"$MARKER\"))][0].number // empty")
  title=$(cat "$body.title")
  if [ "$alarm" = "true" ]; then
    if [ -n "$existing" ]; then
      gh issue edit "$existing" --title "$title" --body-file "$body"
      gh issue comment "$existing" --body "Opnieuw gecontroleerd op $(date -u +%F): status $state."
    else
      gh issue create --title "$title" --label beveiliging --body-file "$body"
    fi
  elif [ -n "$existing" ]; then
    gh issue comment "$existing" --body "Hersteld op $(date -u +%F): de Verkeersmonitor is weer gezond (status $state)."
    gh issue close "$existing"
  else
    echo "Status $state: geen melding nodig."
  fi
}

case "${1:-}" in
  heartbeat) heartbeat ;;
  alert) alert "${2:?body}" "${3:?state}" "${4:?alarm}" ;;
  *) echo "Gebruik: heartbeat | alert <body> <state> <alarm>" >&2; exit 64 ;;
esac
