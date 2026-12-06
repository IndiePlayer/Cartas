export type CardCondition = 'NM' | 'LP' | 'MP' | 'HP' | 'DMG'

export interface Profile {
  id: string
  username: string | null
  avatar_url: string | null
  bio: string | null
  favorite_card_id: string | null
  created_at: string
  updated_at: string
}

export interface CardSet {
  id: string
  name: string
  series: string | null
  release_date: string | null
  total_cards: number
  symbol_url: string | null
  logo_url: string | null
  created_at: string
}

export interface Card {
  id: string
  set_id: string
  number: string
  name: string
  rarity: string | null
  card_type: string | null
  supertype: string | null
  image_url: string | null
  image_url_hi: string | null
  metadata: Record<string, unknown>
  created_at: string
}

export interface UserCollectionItem {
  id: string
  user_id: string
  card_id: string
  quantity: number
  condition: CardCondition
  variant: string
  notes: string | null
  created_at: string
  updated_at: string
}
