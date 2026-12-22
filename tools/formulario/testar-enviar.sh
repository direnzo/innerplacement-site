#!/usr/bin/env bash
# Teste do antispam de public/enviar.php, sem enviar e-mail de verdade: o PHP roda num servidor local, numa pasta
# temporária, com o sendmail trocado por um script que grava a mensagem num arquivo.
# Uso: tools/formulario/testar-enviar.sh   (precisa de php e curl; roda também no validar-pr.yml)
set -uo pipefail   # sem -e: cada verificação conta a falha e segue

raiz=$(cd "$(dirname "$0")/../.." && pwd)
tmp=$(mktemp -d)
trap 'kill "${pid:-0}" 2>/dev/null || true; rm -rf "$tmp"' EXIT

mkdir -p "$tmp/site" "$tmp/mensagens"
cp "${ENVIAR_PHP:-$raiz/public/enviar.php}" "$tmp/site/enviar.php"   # ENVIAR_PHP: testar outra versão do arquivo
cat > "$tmp/inner-formulario.php" <<PHP
<?php return ['destino' => 'destino@exemplo.invalid', 'registro' => '$tmp/mensagens', 'limite_hora' => 50];
PHP
cat > "$tmp/sendmail" <<SH
#!/bin/sh
cat >> "$tmp/emails.txt"
echo "=====FIM=====" >> "$tmp/emails.txt"
SH
chmod +x "$tmp/sendmail"
touch "$tmp/emails.txt"

porta=$((20000 + RANDOM % 20000))
php -d sendmail_path="$tmp/sendmail" -d log_errors=0 -S "127.0.0.1:$porta" -t "$tmp/site" >/dev/null 2>&1 &
pid=$!
for _ in $(seq 50); do curl -s -o /dev/null "http://127.0.0.1:$porta/enviar.php" && break; sleep 0.1; done

falhas=0
agora_ms=$(( $(date +%s) * 1000 ))
# envia <rótulo> <campos extras...>; imprime o JSON da resposta
envia() {
  local rotulo=$1; shift
  curl -s -H 'Accept: application/json' "http://127.0.0.1:$porta/enviar.php" \
    --form-string "nome=Teste $rotulo" --form-string "email=teste@exemplo.invalid" \
    --form-string "mensagem=Mensagem $rotulo" "$@"
}
confere() {   # confere <descrição> <condição já avaliada: 0 ou 1>
  if [ "$2" = 0 ]; then echo "ok    $1"; else echo "FALHA $1"; falhas=$((falhas + 1)); fi
}
emails() { grep -c "Mensagem $1" "$tmp/emails.txt" || true; }
registro() { cat "$tmp"/mensagens/mensagens-*.jsonl 2>/dev/null | grep "\"Teste $1\"" || true; }

envia normal --form-string "t=$((agora_ms - 10000))" | grep -q '"ok":true'; confere 'normal: responde ok' $?
[ "$(emails normal)" = 1 ]; confere 'normal: manda e-mail' $?
registro normal | grep -qv suspeito; confere 'normal: registra sem marca de suspeito' $?

envia semT | grep -q '"ok":true'; confere 'sem t: responde ok (o robô não percebe)' $?
[ "$(emails semT)" = 0 ]; confere 'sem t: não manda e-mail' $?
registro semT | grep -q '"suspeito":true'; confere 'sem t: fica no registro como suspeito' $?

envia tVazio --form-string "t=" | grep -q '"ok":true'; confere 't vazio (sem JavaScript): responde ok' $?
[ "$(emails tVazio)" = 0 ]; confere 't vazio: não manda e-mail' $?
registro tVazio | grep -q '"suspeito":true'; confere 't vazio: fica no registro como suspeito' $?

envia tForjado --form-string "t=1" >/dev/null
[ "$(emails tForjado)" = 0 ]; confere 't=1 (forjado): não manda e-mail' $?
registro tForjado | grep -q '"suspeito":true'; confere 't=1: fica no registro como suspeito' $?

envia rapido --form-string "t=$agora_ms" | grep -q '"ok":true'; confere 'rápido demais: responde ok' $?
[ "$(emails rapido)" = 0 ] && [ -z "$(registro rapido)" ]; confere 'rápido demais: nem e-mail nem registro' $?

envia isca --form-string "t=$((agora_ms - 10000))" --form-string "empresa_site=x" >/dev/null
[ "$(emails isca)" = 0 ] && [ -z "$(registro isca)" ]; confere 'isca preenchida: nem e-mail nem registro' $?

[ "$falhas" = 0 ] && echo "Antispam do enviar.php: tudo certo." || { echo "$falhas falha(s)."; exit 1; }
