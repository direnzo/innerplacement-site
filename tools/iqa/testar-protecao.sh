#!/usr/bin/env bash
# Teste das proteções do IQA (iqa/api/submit.php e iqa/src/protecao.php), sem enviar e-mail nem tocar no banco:
# o PHP roda num servidor local, numa cópia temporária do IQA, com o banco apontando para uma porta fechada
# (a gravação falha, como num banco fora do ar) e o sendmail trocado por um script que grava num arquivo.
# Uso: tools/iqa/testar-protecao.sh   (precisa de php e curl). IQA_DIR: testar outra cópia do código.
set -uo pipefail   # sem -e: cada verificação conta a falha e segue

raiz=$(cd "$(dirname "$0")/../.." && pwd)
tmp=$(mktemp -d)
trap 'kill "${pid:-0}" 2>/dev/null || true; rm -rf "$tmp"' EXIT

cp -r "${IQA_DIR:-$raiz/iqa}" "$tmp/iqa"
rm -rf "$tmp/iqa/vendor"   # sem PHPMailer: o envio cai no mail(), que vai para o sendmail falso
cat > "$tmp/iqa/src/config.php" <<PHP
<?php return [
  'db'   => ['host' => '127.0.0.1;port=9', 'nome' => 'x', 'user' => 'x', 'senha' => 'x', 'charset' => 'utf8mb4'],
  'mail' => ['driver' => 'mail', 'de_email' => 'iqa@exemplo.invalid', 'de_nome' => 'IQA', 'responder_para' => '', 'copia_interna' => null],
  'app'  => ['url_base' => 'http://localhost', 'site' => 'http://localhost', 'limite_ip' => 2, 'limite_global_hora' => 3,
             'tempo_minimo' => 15, 'pasta_limite' => '$tmp/limite', 'token_export' => ''],
];
PHP
cat > "$tmp/sendmail" <<SH
#!/bin/sh
cat >> "$tmp/emails.txt"
echo "=====FIM=====" >> "$tmp/emails.txt"
SH
chmod +x "$tmp/sendmail"
touch "$tmp/emails.txt"

porta=$((20000 + RANDOM % 20000))
php -d sendmail_path="$tmp/sendmail" -d log_errors=0 -S "127.0.0.1:$porta" -t "$tmp/iqa" >/dev/null 2>&1 &
pid=$!
for _ in $(seq 50); do curl -s -o /dev/null "http://127.0.0.1:$porta/api/submit.php" && break; sleep 0.1; done

falhas=0
confere() { if [ "$2" = 0 ]; then echo "ok    $1"; else echo "FALHA $1"; falhas=$((falhas + 1)); fi; }
emails() { grep -c "$1" "$tmp/emails.txt" || true; }
zera() { rm -rf "$tmp/limite"; : > "$tmp/emails.txt"; }

respostas=$(php -r '$r=[]; for($i=1;$i<=15;$i++) $r[$i]=["eu"=>4,"equipe"=>3]; echo json_encode($r);')
agora_ms=$(( $(date +%s) * 1000 ))
# envia <nome> <t ou vazio> [cabeçalho extra]; imprime "status corpo"
envia() {
  local nome=$1 t=$2; shift 2
  local tcampo=''; [ -n "$t" ] && tcampo=",\"t\":$t"
  curl -s -w ' %{http_code}' "http://127.0.0.1:$porta/api/submit.php" -H 'Content-Type: application/json' "$@" \
    --data-binary "{\"nome\":\"$nome\",\"email\":\"${EMAIL:-$nome@exemplo.invalid}\",\"consentimento\":true,\"evento\":\"mosaic-uberaba\",\"respostas\":$respostas$tcampo}"
}
ok_t=$((agora_ms - 60000))

# Funções isoladas
php -r 'require "'"$tmp"'/iqa/src/protecao.php";
  $c = ["=IMPORTXML(\"https://x\")" => true, "+55 11" => true, "-1" => true, "@soma" => true, "Ana" => false, "" => false];
  foreach ($c as $v => $esc) { $s = iqa_celula_segura((string)$v); if (($s !== (string)$v) !== $esc) { echo "celula: $v\n"; exit(1); } }
  if (iqa_celula_segura(42) !== 42) exit(1);
  if (iqa_texto_limpo("a\r\nBcc: x\u{0}", 120) !== "a Bcc: x") exit(1);
  if (mb_strlen(iqa_texto_limpo(str_repeat("é", 500), 120)) !== 120) exit(1);'
confere 'célula: = + - @ viram texto; nomes e números não mudam; texto limpo e cortado em 120' $?

zera
r=$(envia normal "$ok_t"); [[ "$r" == *'"resultado"'* && "$r" == *' 200' ]]; confere 'normal: devolve o resultado (mesmo com o banco fora do ar)' $?
[ "$(emails normal@exemplo.invalid)" -ge 1 ]; confere 'normal: manda o e-mail' $?

zera
r=$(envia semT ""); [[ "$r" == *'"ok":true'* && "$r" != *'"resultado"'* ]]; confere 'sem t: responde ok sem resultado (o robô não percebe)' $?
[ "$(emails semT@exemplo.invalid)" = 0 ]; confere 'sem t: não manda e-mail' $?
envia rapido "$agora_ms" >/dev/null; [ "$(emails rapido@exemplo.invalid)" = 0 ]; confere 'rápido demais (< 15 s): não manda e-mail' $?
envia forjado 1 >/dev/null; [ "$(emails forjado@exemplo.invalid)" = 0 ]; confere 't=1 (forjado): não manda e-mail' $?

zera   # limite_ip = 2: o CF-Connecting-IP trocado a cada envio não pode furar o limite
envia ip1 "$ok_t" -H 'CF-Connecting-IP: 10.0.0.1' >/dev/null
envia ip2 "$ok_t" -H 'CF-Connecting-IP: 10.0.0.2' >/dev/null
r=$(envia ip3 "$ok_t" -H 'CF-Connecting-IP: 10.0.0.3'); [[ "$r" == *' 429' ]]; confere 'CF-Connecting-IP forjado não fura o limite por IP' $?
[ "$(emails ip3@exemplo.invalid)" = 0 ]; confere 'acima do limite: não manda e-mail' $?

zera   # o banco fora do ar não desliga a contagem (antes, o limite contava as linhas do banco)
longo=$(printf 'x%.0s' $(seq 300))
export EMAIL=longo@exemplo.invalid; envia "$longo" "$ok_t" >/dev/null; envia "$longo" "$ok_t" >/dev/null
r=$(envia "$longo" "$ok_t"); unset EMAIL; [[ "$r" == *' 429' ]]; confere 'nome longo + banco fora do ar: o limite continua contando' $?

zera   # teto geral = 3 por hora, de IPs diferentes (o contador é por hora; simula três IPs já contados)
php -r 'require "'"$tmp"'/iqa/src/protecao.php"; foreach (["a","b","c"] as $ip) iqa_contar_envio("'"$tmp"'/limite", $ip, 2, 3);
  exit(iqa_contar_envio("'"$tmp"'/limite", "d", 2, 3) === "global" ? 0 : 1);'
confere 'teto geral por hora bloqueia mesmo com IPs novos' $?
r=$(envia global "$ok_t"); [[ "$r" == *' 429' ]] && [ "$(emails global@exemplo.invalid)" = 0 ]; confere 'teto geral: o envio responde 429 e não manda e-mail' $?

[ "$falhas" = 0 ] && echo "Proteções do IQA: tudo certo." || { echo "$falhas falha(s)."; exit 1; }
