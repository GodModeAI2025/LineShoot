#!/bin/zsh -l
cd "${0:A:h}" || exit 1
if ! command -v node >/dev/null && [[ -s "$HOME/.nvm/nvm.sh" ]]; then
  source "$HOME/.nvm/nvm.sh"
fi
exec node server.js --open
