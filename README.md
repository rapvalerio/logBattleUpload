# logBattleUpload

Serviço de upload do app Android: recebe um JSON `battle-v1` e grava no mesmo
Datastore do site (`logBattleFront`), que continua somente leitura.

## Contrato

`POST /api/battles` com `Authorization: Bearer <token>` e o JSON no corpo
(máx. 1 MB). Respostas: `200 {"ok":true,"file":"<id>.battle.json"}`, `401`
sem token, `400` JSON inválido, `413` acima do limite. `GET /healthz` responde
`{"ok":true}`.

O token vem de `BATTLE_UPLOAD_TOKEN` e é comparado no código: o Cloud Run
precisa aceitar chamadas anônimas na IAM porque um token comum não é um Google
ID token. Token em APK é extraível — use um valor longo e aleatório e rotacione
com `gcloud run services update ... --set-env-vars`, recompilando o app depois.

A chave da entidade é `Battle/<battleId>.battle.json`. `upsert()` mantém o
`order` de batalhas existentes; batalha nova entra no topo. Essa lógica é
idêntica à do seed no `logBattleFront`, que grava no mesmo banco.

## Local

```bash
npm install
npm test
BATTLE_UPLOAD_TOKEN=um_token npm start
```

## Deploy

O projeto/região são os mesmos do site. A conta padrão do Cloud Run precisa de
`roles/datastore.user` no projeto (só na primeira vez).

```bash
PROJECT_ID=$(gcloud config get-value project)

gcloud builds submit --config cloudbuild.upload.yaml .
gcloud run deploy logbattle-upload \
  --image southamerica-east1-docker.pkg.dev/$PROJECT_ID/cloud-run-source-deploy/logbattlefront/logbattle-upload \
  --region southamerica-east1 \
  --allow-unauthenticated \
  --set-env-vars BATTLE_UPLOAD_TOKEN=UM_TOKEN_LONGO_AQUI \
  --max-instances=1
```

`cloudbuild.upload.yaml` usa o `Dockerfile.upload`; a imagem vai para o mesmo
Artifact Registry do site (o push para `gcr.io` falha neste projeto).

No `LogBattleAndroid/local.properties`, configure
`battleUploadUrl=<URL do serviço>/api/battles` e `battleUploadToken=<o mesmo
token>` — são valores locais, fora do git.
