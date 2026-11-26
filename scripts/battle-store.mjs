// Escrita de batalhas no Datastore, compartilhada pelo seed e pelo upload.
// Cada .battle.json inteiro é uma entidade Battle: chave = nome do arquivo,
// data = JSON completo, order = posição no histórico.
export const KIND = 'Battle'

export function entity(datastore, name, data, order) {
  return {
    key: datastore.key([KIND, name]),
    data: [
      // JSON de batalha passa de 1500 bytes: sem excluir do índice o commit falha.
      { name: 'data', value: data, excludeFromIndexes: true },
      { name: 'order', value: order },
      { name: 'updatedAt', value: new Date() },
    ],
  }
}

export async function minOrder(datastore) {
  const [rows] = await datastore.createQuery(KIND).order('order').limit(1).run()
  return rows.length ? rows[0].order : 0
}

export async function upsert(datastore, name, data) {
  const [existing] = await datastore.get(datastore.key([KIND, name]))
  // Atualização mantém a posição; batalha nova vai para o topo (mais recente).
  const order = existing ? existing.order : (await minOrder(datastore)) - 1
  await datastore.upsert(entity(datastore, name, data, order))
  return order
}

// Mesma validação do endpoint de dev (vite.config.ts): battleId vira nome de
// arquivo e chave do banco, então nunca pode sair do alfabeto seguro.
export function battleFileName(doc) {
  const id = doc && typeof doc.battleId === 'string' ? doc.battleId : ''
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error('battleId inválido')
  if (!Array.isArray(doc.turns) || !doc.roster) {
    throw new Error('JSON de batalha inválido (espera battleId, roster e turns)')
  }
  return `${id}.battle.json`
}
