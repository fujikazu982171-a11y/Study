// 完了のお祝いに出す、動物とほめる言葉

const animals = [
  { emoji: '🐶', name: 'いぬ' },
  { emoji: '🐱', name: 'ねこ' },
  { emoji: '🐰', name: 'うさぎ' },
  { emoji: '🐼', name: 'パンダ' },
  { emoji: '🐨', name: 'コアラ' },
  { emoji: '🐹', name: 'ハムスター' },
  { emoji: '🦊', name: 'きつね' },
  { emoji: '🐻', name: 'くま' },
  { emoji: '🐧', name: 'ペンギン' },
  { emoji: '🐥', name: 'ひよこ' },
  { emoji: '🦉', name: 'ふくろう' },
  { emoji: '🐸', name: 'かえる' },
  { emoji: '🐷', name: 'ぶた' },
  { emoji: '🐯', name: 'とら' },
  { emoji: '🦁', name: 'ライオン' },
  { emoji: '🐮', name: 'うし' },
  { emoji: '🐵', name: 'さる' },
  { emoji: '🐘', name: 'ぞう' },
  { emoji: '🦒', name: 'きりん' },
  { emoji: '🐿️', name: 'りす' },
  { emoji: '🦔', name: 'はりねずみ' },
  { emoji: '🐢', name: 'かめ' },
  { emoji: '🐬', name: 'いるか' },
  { emoji: '🐳', name: 'くじら' },
  { emoji: '🦆', name: 'あひる' },
  { emoji: '🐑', name: 'ひつじ' },
  { emoji: '🦘', name: 'カンガルー' },
  { emoji: '🦦', name: 'かわうそ' },
  { emoji: '🦥', name: 'なまけもの' },
  { emoji: '🦄', name: 'ユニコーン' },
]

// 合計の順に1匹ずつ進むので、続けて同じ動物は出ない。全部出たら最初に戻る
export function pickAnimal(total: number) {
  return animals[(total - 1) % animals.length]
}

// 10個ごとの節目は、豪華な演出にする
export function isMilestone(total: number): boolean {
  return total % 10 === 0
}

export function praise(total: number): string {
  if (total === 1) return 'はじめての完了！おめでとう！'
  if (isMilestone(total)) return `ついに${total}個！お祝いだね！`
  if (total < 5) return 'よく頑張ってるね！'
  if (total < 10) return 'すごい！その調子！'
  if (total < 30) return 'とってもすごい！'
  if (total < 50) return 'すごすぎる！頼もしい！'
  return 'もう達人だね！'
}
