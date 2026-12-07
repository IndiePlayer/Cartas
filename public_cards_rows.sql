-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.profiles (
  id uuid NOT NULL,
  username text NOT NULL UNIQUE,
  email text NOT NULL,
  avatar_url text,
  bio text DEFAULT ''::text,
  favorite_card_id uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id),
  CONSTRAINT profiles_favorite_card_fk FOREIGN KEY (favorite_card_id) REFERENCES public.cards(id)
);
CREATE TABLE public.packs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  pack_number integer NOT NULL UNIQUE,
  code text NOT NULL UNIQUE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT packs_pkey PRIMARY KEY (id)
);
CREATE TABLE public.cards (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  card_code text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT ''::text,
  franchise text NOT NULL,
  rarity text NOT NULL CHECK (rarity = ANY (ARRAY['Comun'::text, 'Rara'::text, 'Raro'::text, 'Holo'::text, 'Epic'::text, 'Legendaria'::text, 'Original'::text])),
  image_url text NOT NULL,
  pack_id uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT cards_pkey PRIMARY KEY (id),
  CONSTRAINT cards_pack_id_fkey FOREIGN KEY (pack_id) REFERENCES public.packs(id)
);
CREATE TABLE public.user_packs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  pack_id uuid NOT NULL,
  claimed_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT user_packs_pkey PRIMARY KEY (id),
  CONSTRAINT user_packs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT user_packs_pack_id_fkey FOREIGN KEY (pack_id) REFERENCES public.packs(id)
);
CREATE TABLE public.user_cards (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  card_id uuid NOT NULL,
  unlocked_via_pack_id uuid,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  obtained_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT user_cards_pkey PRIMARY KEY (id),
  CONSTRAINT user_cards_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id),
  CONSTRAINT user_cards_card_id_fkey FOREIGN KEY (card_id) REFERENCES public.cards(id),
  CONSTRAINT user_cards_unlocked_via_pack_id_fkey FOREIGN KEY (unlocked_via_pack_id) REFERENCES public.packs(id)
);