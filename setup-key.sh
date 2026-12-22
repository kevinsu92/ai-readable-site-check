#!/bin/zsh
# 키를 화면에 표시하지 않고 .env에 저장합니다.
printf "GenRank API 키(grk_...)를 붙여넣고 Enter (입력은 보이지 않습니다): "
read -s KEY; echo
case "$KEY" in grk_*) ;; *) echo "grk_ 로 시작하지 않습니다. 다시 실행하세요."; exit 1;; esac
umask 077
printf "GENRANK_API_KEY=%s\n" "$KEY" > .env
echo "저장 완료 (.env, git 제외됨)"
