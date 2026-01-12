import type { FilterNode, FilterType } from '@/stores/filterStore'

export interface PresetStyle {
  id: string
  name: string
  description: string
  icon: string
  filters: Array<{ type: FilterType; intensity: number }>
}

export const PRESET_STYLES: PresetStyle[] = [
  {
    id: 'vintage',
    name: '复古',
    description: '温暖怀旧的老照片风格',
    icon: '📷',
    filters: [
      { type: 'saturation', intensity: 0.7 },
      { type: 'contrast', intensity: 0.15 },
      { type: 'vignette', intensity: 0.4 },
      { type: 'brightness', intensity: 0.05 },
    ],
  },
  {
    id: 'fresh',
    name: '清新',
    description: '明亮清透的自然风格',
    icon: '🌿',
    filters: [
      { type: 'brightness', intensity: 0.1 },
      { type: 'saturation', intensity: 1.2 },
      { type: 'sharpen', intensity: 0.3 },
    ],
  },
  {
    id: 'cinematic',
    name: '电影感',
    description: '深沉的电影色调',
    icon: '🎬',
    filters: [
      { type: 'contrast', intensity: 0.25 },
      { type: 'saturation', intensity: 0.85 },
      { type: 'vignette', intensity: 0.5 },
    ],
  },
  {
    id: 'bw-classic',
    name: '黑白经典',
    description: '经典黑白摄影风格',
    icon: '🖤',
    filters: [
      { type: 'grayscale', intensity: 1 },
      { type: 'contrast', intensity: 0.2 },
      { type: 'vignette', intensity: 0.35 },
    ],
  },
  {
    id: 'cyberpunk',
    name: '赛博朋克',
    description: '高饱和霓虹风格',
    icon: '🌆',
    filters: [
      { type: 'saturation', intensity: 1.8 },
      { type: 'contrast', intensity: 0.3 },
      { type: 'hue', intensity: 20 },
    ],
  },
  {
    id: 'dreamy',
    name: '梦幻',
    description: '柔和朦胧的梦境效果',
    icon: '✨',
    filters: [
      { type: 'blur', intensity: 0.3 },
      { type: 'brightness', intensity: 0.15 },
      { type: 'saturation', intensity: 1.1 },
    ],
  },
  {
    id: 'noir',
    name: '黑色电影',
    description: '高对比度的黑暗风格',
    icon: '🎩',
    filters: [
      { type: 'grayscale', intensity: 1 },
      { type: 'contrast', intensity: 0.4 },
      { type: 'brightness', intensity: -0.1 },
      { type: 'vignette', intensity: 0.6 },
    ],
  },
  {
    id: 'pop-art',
    name: '波普艺术',
    description: '鲜艳大胆的艺术风格',
    icon: '🎨',
    filters: [
      { type: 'saturation', intensity: 2 },
      { type: 'contrast', intensity: 0.35 },
      { type: 'sharpen', intensity: 0.5 },
    ],
  },
]

export function presetToFilterNodes(preset: PresetStyle): Omit<FilterNode, 'id'>[] {
  return preset.filters.map(f => ({
    type: f.type,
    intensity: f.intensity,
    enabled: true,
  }))
}

