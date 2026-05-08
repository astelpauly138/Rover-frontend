/**
 * Seed Supabase with the catalog data.
 *
 * Usage:
 *   1. Ensure `.env.local` has SUPABASE_SERVICE_ROLE_KEY and VITE_SUPABASE_URL
 *   2. `npm run seed`
 *
 * Idempotent: uses `upsert` so re-running is safe.
 * Service-role key bypasses RLS — never ship this script to the browser.
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import type { Database } from '../src/types/supabase';

// Load .env.local manually (this script runs in Node, not Vite).
const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, '..', '.env.local');
const envFile = readFileSync(envPath, 'utf8');
for (const line of envFile.split('\n')) {
  const match = line.match(/^([A-Z_]+)=(.*)$/);
  if (match && !process.env[match[1]!]) {
    process.env[match[1]!] = match[2]!.trim();
  }
}

const SUPABASE_URL = process.env.VITE_SUPABASE_URL!;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient<Database>(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
});

// =============================================================================
// Static seed data (mirrors the soon-to-be-deleted src/data/*.ts files)
// =============================================================================

const vendors = [
  { id: 'siemens',         name: 'Siemens',            description: 'Global leader in industrial automation and digitalization',           accent_color: '#009999' },
  { id: 'allen-bradley',   name: 'Allen Bradley',      description: 'Rockwell Automation brand for industrial control products',           accent_color: '#cc0000' },
  { id: 'beckhoff',        name: 'Beckhoff',           description: 'PC-based automation technology pioneer',                              accent_color: '#e30613' },
  { id: 'abb',             name: 'ABB',                description: 'Power and automation technologies for industry',                       accent_color: '#ff000f' },
  { id: 'schneider',       name: 'Schneider Electric', description: 'Digital transformation of energy management and automation',           accent_color: '#3dcd58' },
  { id: 'mitsubishi',      name: 'Mitsubishi Electric', description: 'Factory automation and industrial mechatronics solutions',           accent_color: '#e60012' },
  { id: 'omron',           name: 'Omron',              description: 'Sensing and control technology for manufacturing',                    accent_color: '#0054a7' },
  { id: 'phoenix-contact', name: 'Phoenix Contact',    description: 'Industrial connectivity and automation solutions',                    accent_color: '#00a550' },
];

const categories = [
  { id: 'plc',              name: 'PLC',              description: 'Programmable Logic Controllers',                       icon: 'Cpu',          sort_order: 1 },
  { id: 'industrial-pc',    name: 'Industrial PC',    description: 'Panel PCs and Industrial Computers',                   icon: 'Monitor',      sort_order: 2 },
  { id: 'control-panel',    name: 'Control Panel',    description: 'Touch Panels and Control Panels',                      icon: 'Tablet',       sort_order: 3 },
  { id: 'panel-pc',         name: 'Panel PC',         description: 'Industrial Panel PCs with Integrated Computing',       icon: 'ScreenShare',  sort_order: 4 },
  { id: 'io-modules',       name: 'IO Modules',       description: 'Digital and Analog I/O Modules',                       icon: 'CircuitBoard', sort_order: 5 },
  { id: 'power-supplies',   name: 'Power Supplies',   description: 'Industrial Power Supply Units',                        icon: 'Zap',          sort_order: 6 },
  { id: 'motors',           name: 'Motors',           description: 'Servo Motors and Industrial Motors',                   icon: 'Settings',     sort_order: 7 },
  { id: 'drives',           name: 'Drives',           description: 'Servo Drives and Motion Controllers',                  icon: 'Gauge',        sort_order: 8 },
  { id: 'vfd',              name: 'VFD',              description: 'Variable Frequency Drives',                            icon: 'Activity',     sort_order: 9 },
  { id: 'sensors',          name: 'Sensors',          description: 'Proximity, Photoelectric, and Temperature Sensors',    icon: 'Radar',        sort_order: 10 },
  { id: 'actuators',        name: 'Actuators',        description: 'Pneumatic, Hydraulic, and Electric Actuators',         icon: 'Cog',          sort_order: 11 },
  { id: 'accessories',      name: 'Accessories',      description: 'Cables, Connectors, and Mounting Hardware',            icon: 'Package2',     sort_order: 12 },
];

// =============================================================================
// Beckhoff catalog transform (in-script copy of src/data/beckhoff-products.ts)
// =============================================================================

interface CatalogProduct {
  'Product Family': string;
  Variant: string;
  'Model Number': string;
  'Model Description': string;
  'Product Status': string;
  'Category (Row)': string;
  'Category (Column)': string;
  'Price (AED)': number | string | null;
  [key: string]: string | number | null;
}

function fixEncoding(value: string): string {
  return value
    .replace(/Â°/g, '°')
    .replace(/Â¦/g, '')
    .replace(/â¦/g, '–')
    .replace(/Â½/g, '½')
    .replace(/Â¼/g, '¼')
    .replace(/Â®/g, '®')
    .replace(/Â /g, ' ')
    .replace(/â€"/g, '–')
    .replace(/â€"/g, '—')
    .replace(/New$/, '')
    .trim();
}

function mapLifecycle(status: string): 'active' | 'end-of-life' | 'discontinued' {
  const s = status.toLowerCase();
  if (s.includes('phase-out') || s.includes('phaseout')) return 'end-of-life';
  if (s.includes('not recommended for new')) return 'end-of-life';
  if (s.includes('discontinued')) return 'discontinued';
  return 'active';
}

function mapCategory(col: string): string {
  if (col === 'Panel PC') return 'panel-pc';
  return 'control-panel';
}

function slugify(model: string): string {
  return `beckhoff-${model.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`;
}

const SPEC_FIELDS: { key: string; label: string }[] = [
  { key: 'Device type', label: 'Device Type' },
  { key: 'Housing', label: 'Housing' },
  { key: 'Display size/resolution', label: 'Display Size & Resolution' },
  { key: 'Touch screen', label: 'Touch Screen' },
  { key: 'Processor', label: 'Processor' },
  { key: 'Memory', label: 'Memory' },
  { key: 'Graphic', label: 'Graphics' },
  { key: 'Motherboard', label: 'Motherboard' },
  { key: 'Ethernet', label: 'Ethernet' },
  { key: 'EtherCAT', label: 'EtherCAT' },
  { key: 'Interfaces', label: 'Interfaces' },
  { key: 'Hard disks/flash', label: 'Hard Disks / Flash' },
  { key: 'Slots for hard disk/flash', label: 'Storage Slots' },
  { key: 'Disk drive', label: 'Disk Drive' },
  { key: 'RAID', label: 'RAID' },
  { key: 'NOVRAM', label: 'NOVRAM' },
  { key: 'Operating system', label: 'Operating System' },
  { key: 'Front keyboard', label: 'Front Keyboard' },
  { key: 'Front flap', label: 'Front Flap' },
  { key: 'Protection rating', label: 'Protection Rating' },
  { key: 'Operating temperature', label: 'Operating Temperature' },
  { key: 'Power supply', label: 'Power Supply' },
  { key: 'Installation', label: 'Installation' },
  { key: 'Cooling', label: 'Cooling' },
  { key: 'Connection technology', label: 'Connection Technology' },
  { key: 'Dimensions (W x H x D)', label: 'Dimensions (W × H × D)' },
  { key: 'Weight of basic configuration', label: 'Weight' },
  { key: 'Extensions', label: 'Extensions' },
  { key: 'Free space for air circulation', label: 'Air Circulation Space' },
  { key: 'Wiring area', label: 'Wiring Area' },
  { key: 'Mounting arm adapter', label: 'Mounting Arm Adapter' },
  { key: 'Approvals/markings', label: 'Approvals / Markings' },
  { key: 'Ex marking', label: 'Ex Marking' },
  { key: '5¼-inch slots', label: '5¼" Slots' },
  { key: 'PCIe® slots', label: 'PCIe® Slots' },
];

function buildSpecs(p: CatalogProduct) {
  const out: { label: string; value: string }[] = [];
  for (const { key, label } of SPEC_FIELDS) {
    const candidates = [
      key,
      key.replace('×', 'x'),
      key.replace('5¼', '5Â¼'),
      key.replace('PCIe®', 'PCIeÂ®'),
    ];
    for (const k of candidates) {
      const v = p[k];
      if (v != null && String(v).trim().length > 0) {
        out.push({ label, value: fixEncoding(String(v)) });
        break;
      }
    }
  }
  return out;
}

function buildDescription(p: CatalogProduct): string {
  const parts = [p['Device type'], p['Housing'], p['Connection technology']]
    .filter((v): v is string => Boolean(v))
    .map(fixEncoding);
  return parts.length ? parts.join('. ') : fixEncoding(p.Variant || '');
}

function parsePrice(raw: number | string | null): number | undefined {
  if (raw == null || raw === '') return undefined;
  const num = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(/[^0-9.]/g, ''));
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return num;
}

function loadBeckhoffProducts(): Database['public']['Tables']['products']['Insert'][] {
  const catalogPath = resolve(__dirname, '..', 'src', 'data', 'beckhoff-catalog.json');
  const raw = JSON.parse(readFileSync(catalogPath, 'utf8')) as { products: CatalogProduct[] };

  return raw.products.map((p) => {
    const status = p['Product Status'] || '';
    const price = parsePrice(p['Price (AED)']);
    const categoryRow = p['Category (Row)'] || '';

    const tags = [
      p['Category (Column)']?.toLowerCase().replace(/\s+/g, '-'),
      ...(categoryRow.includes('multi-touch') ? ['multi-touch'] : []),
      ...(categoryRow.includes('single-touch') ? ['single-touch'] : []),
      ...(categoryRow.toLowerCase().includes('built-in') ? ['built-in'] : []),
      ...(categoryRow.toLowerCase().includes('mounting arm') ? ['mounting-arm'] : []),
      ...(categoryRow.startsWith('Ex ') ? ['atex'] : []),
      ...(status.includes('announcement') ? ['upcoming'] : []),
    ].filter(Boolean) as string[];

    return {
      id: slugify(p['Model Number']),
      name: `${p['Model Number']} ${fixEncoding(p['Model Description'] || '')}`.trim(),
      part_number: p['Model Number'],
      vendor_id: 'beckhoff',
      category_id: mapCategory(p['Category (Column)']),
      description: buildDescription(p),
      specs: buildSpecs(p),
      in_stock: !status.toLowerCase().includes('phase-out') && !status.toLowerCase().includes('not recommended'),
      tags,
      price: price ?? null,
      price_currency: price !== undefined ? ('AED' as const) : null,
      lifecycle: mapLifecycle(status),
    };
  });
}

// =============================================================================
// Run seed
// =============================================================================

async function main() {
  console.log('🌱 Seeding Supabase…');

  // Vendors
  console.log('  • Upserting vendors…');
  const { error: vErr } = await supabase.from('vendors').upsert(vendors);
  if (vErr) throw vErr;
  console.log(`    ✓ ${vendors.length} vendors`);

  // Categories
  console.log('  • Upserting categories…');
  const { error: cErr } = await supabase.from('categories').upsert(categories);
  if (cErr) throw cErr;
  console.log(`    ✓ ${categories.length} categories`);

  // Products (Beckhoff catalog)
  console.log('  • Loading Beckhoff catalog…');
  const products = loadBeckhoffProducts();
  console.log(`    ✓ Transformed ${products.length} products`);

  // Insert in batches of 100 to stay under request size limits.
  console.log('  • Upserting products…');
  const batchSize = 100;
  for (let i = 0; i < products.length; i += batchSize) {
    const batch = products.slice(i, i + batchSize);
    const { error: pErr } = await supabase.from('products').upsert(batch);
    if (pErr) throw pErr;
    process.stdout.write(`    ↳ ${Math.min(i + batchSize, products.length)}/${products.length}\r`);
  }
  console.log(`\n    ✓ ${products.length} products`);

  console.log('\n✅ Seed complete.');
}

main().catch((err) => {
  console.error('\n❌ Seed failed:', err);
  process.exit(1);
});
