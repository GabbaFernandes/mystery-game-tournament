#!/bin/bash
# Prova de que o app não fala com ninguém por conta própria: roda a primeira execução inteira (a base vem deste PC) sob o strace
# e falha se houver qualquer conexão para fora. Precisa de strace e gamescope.
cd "$(dirname "$0")/.." || exit 1
command -v strace > /dev/null || { echo "strace não encontrado"; exit 1; }
T=$(mktemp); STRACE=$T testes/rodar.sh primeira-execucao || exit 1
n=$(grep -cE 'sa_family=AF_INET' "$T"); fora=$(grep -E 'sa_family=AF_INET6?,' "$T" | grep -vE '"127\.|"::1"')
rm -f "$T"
[ "$n" -gt 0 ] || { echo "✗ o strace não registrou nem a conexão local: a medição não valeu"; exit 1; }
if [ -n "$fora" ]; then echo "✗ conexões para fora:"; echo "$fora"; exit 1; fi
echo "✔ nenhuma conexão para fora ($n locais, do próprio teste)"
