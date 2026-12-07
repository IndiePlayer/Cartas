export type CardCondition = 'NM' | 'LP' | 'MP' | 'HP' | 'DMG'

export interface Profile {
  id: string
  username: string
  email: string
  avatar_url: string | null
  bio: string | null
  favorite_card_id: string | null
  created_at: string
  updated_at: string
}

export interface Card {
  id: string
  card_code: string
  name: string
  franchise: string
  rarity: string | null
  image_url: string
  video_url: string | null
  pack_id: string | null
  created_at: string
}

export interface UserCard {
  id: string
  user_id: string
  card_id: string
  unlocked_via_pack_id: string | null
  quantity: number
  obtained_at: string
}
