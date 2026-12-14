import bundles from './studyData.json'

export const selected = {
  idiolect: 'Idiolect',
  'platos-key': 'Plato’s Key',
  'holdout-ledger': 'Holdout Ledger',
}

type Dataset = { file: string; label: string; ed25519?: string }
export const studyData: Partial<Record<string, Dataset>> = bundles
