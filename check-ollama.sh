#!/usr/bin/env bash
# Vérifie que le serveur Ollama répond : ./check-ollama.sh  (lit .env.local)
set -a; source .env.local; set +a
echo "--- modèles disponibles"
curl -s -m 10 -u "$IDUSER:$MDP" "${OLLAMA_HOST%/}/api/tags" | head -c 600; echo
echo "--- test de génération"
time curl -s -m 60 -u "$IDUSER:$MDP" "${OLLAMA_HOST%/}/api/chat" -d "{\"model\":\"$OLLAMA_MODEL\",\"stream\":false,\"think\":false,\"messages\":[{\"role\":\"user\",\"content\":\"Dis bonjour en 5 mots.\"}]}" | head -c 600; echo
