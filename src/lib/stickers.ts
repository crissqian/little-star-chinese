import type { PetBreed } from '@/types';

export type Mood = 'happy' | 'hungry' | 'sick' | 'dirty' | 'idle';

export interface StickerDef {
  mood: Mood;
  label: string;
  url: string;
}

export interface StickerPack {
  id: string;
  name: string;
  breed: PetBreed;
  price: number;
  subtitle: string;
  stickers: StickerDef[];
}

export const STICKER_PACKS: StickerPack[] = [
  {
    id: 'tuantuan',
    name: '团团贴纸包',
    breed: 'ragdoll',
    price: 30,
    subtitle: '5 张状态表情·永久收藏',
    stickers: [
      { mood: 'happy', label: '开心', url: 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/tuantuan_happy.webp' },
      { mood: 'hungry', label: '有点饿', url: 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/tuantuan_hungry.webp' },
      { mood: 'sick', label: '不太舒服', url: 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/tuantuan_sick.webp' },
      { mood: 'dirty', label: '有点脏', url: 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/tuantuan_dirty.webp' },
      { mood: 'idle', label: '呆呆的', url: 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/tuantuan_idle.webp' },
    ],
  },
  {
    id: 'lanlan',
    name: '蓝蓝贴纸包',
    breed: 'british',
    price: 30,
    subtitle: '5 张状态表情·永久收藏',
    stickers: [
      { mood: 'happy', label: '开心', url: 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/lanlan_happy.webp' },
      { mood: 'hungry', label: '有点饿', url: 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/lanlan_hungry.webp' },
      { mood: 'sick', label: '不太舒服', url: 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/lanlan_sick.webp' },
      { mood: 'dirty', label: '有点脏', url: 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/lanlan_dirty.webp' },
      { mood: 'idle', label: '呆呆的', url: 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/lanlan_idle.webp' },
    ],
  },
];

export function getPackById(id: string): StickerPack | undefined {
  return STICKER_PACKS.find((p) => p.id === id);
}

export function getStickerUrl(packId: string, mood: Mood): string | undefined {
  const pack = getPackById(packId);
  if (!pack) return undefined;
  return pack.stickers.find((s) => s.mood === mood)?.url;
}

export function getPackByBreed(breed: PetBreed): StickerPack | undefined {
  return STICKER_PACKS.find((p) => p.breed === breed);
}
