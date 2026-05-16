/**
 * Static vendor catalog. Same shape as the `vendors` table seeded by
 * `scripts/seed.ts`; frontend components (project studio, etc.) import
 * from here rather than fetching from the backend when only the static
 * brand metadata is needed.
 *
 * Add a vendor here AND in scripts/seed.ts to keep client + DB aligned.
 */

export interface Vendor {
  id: string;
  name: string;
  description: string;
  accent_color: string;
}

export const vendors: Vendor[] = [
  {
    id: 'siemens',
    name: 'Siemens',
    description: 'Global leader in industrial automation and digitalization',
    accent_color: '#009999',
  },
  {
    id: 'allen-bradley',
    name: 'Allen Bradley',
    description: 'Rockwell Automation brand for industrial control products',
    accent_color: '#cc0000',
  },
  {
    id: 'beckhoff',
    name: 'Beckhoff',
    description: 'PC-based automation technology pioneer',
    accent_color: '#e30613',
  },
  {
    id: 'abb',
    name: 'ABB',
    description: 'Power and automation technologies for industry',
    accent_color: '#ff000f',
  },
  {
    id: 'schneider',
    name: 'Schneider Electric',
    description: 'Digital transformation of energy management and automation',
    accent_color: '#3dcd58',
  },
  {
    id: 'mitsubishi',
    name: 'Mitsubishi Electric',
    description: 'Factory automation and industrial mechatronics solutions',
    accent_color: '#e60012',
  },
  {
    id: 'omron',
    name: 'Omron',
    description: 'Sensing and control technology for manufacturing',
    accent_color: '#0054a7',
  },
  {
    id: 'phoenix-contact',
    name: 'Phoenix Contact',
    description: 'Industrial connectivity and automation solutions',
    accent_color: '#00a550',
  },
];
