#!/bin/sh
# Roda depois de todo deploy. Falha se alguma página não vier como HTML ou se um link de oferta quebrar.
fail=0
chk(){ t=$(curl -s -o /dev/null -w "%{http_code} %{content_type}" "$1?v=$$"); case "$t" in "200 text/html"*) echo "ok   $1";; *) echo "ERRO $1 -> $t"; fail=1;; esac; }
red(){ t=$(curl -s -o /dev/null -w "%{http_code}" -A verificador-bot "$1"); [ "$t" = 302 ] && echo "ok   $1" || { echo "ERRO $1 -> $t"; fail=1; }; }
for p in / /biblioteca/ /english-for-life/; do chk "https://inglesnafila.pages.dev$p"; done
chk https://spanishonthecouch.pages.dev/
for s in app ver-app comecar biblioteca-checkout efl-checkout; do red "https://inglesnafila.pages.dev/ir/$s"; done
for s in italki lingchat; do red "https://spanishonthecouch.pages.dev/go/$s"; done
red https://cliques.spanishonthecouch.workers.dev/r/ingles/app
exit $fail
