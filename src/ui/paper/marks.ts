// What a paper figure can name, in order: the words, the short form a pressure wears, and where the dot stands. Pure data.
export interface Mark {
  key: string; name: string; short?: string;
  /** a station's id (labels/stations.ts), a vessel's mid-course, the navel's fan, or the ascites */
  at: { station: string } | { vessel: string } | 'caput' | 'ascites';
  /** the topology node whose pressure a "pressures" figure prints */
  node?: string;
  /** an area, not a tube: its leader ends in a dot */
  area?: boolean;
}
const route = (id: string, name: string): Mark => ({ key: id, name, at: { station: `route:${id}` } });
export const MARKS: readonly Mark[] = [
  { key: 'IVCS', name: 'Inferior vena cava', at: { station: 'IVCS' } },
  { key: 'RHV', name: 'Right hepatic vein', short: 'RHV', at: { station: 'RHV' }, node: 'RHV' },
  { key: 'liver', name: 'Liver', at: { station: 'organ:liver' }, area: true },
  { key: 'SIN_R', name: 'Sinusoids', short: 'Sinusoids', at: { station: 'SIN_R' }, node: 'SIN_R', area: true },
  { key: 'CONF', name: 'Portal vein', short: 'PV', at: { station: 'CONF' }, node: 'CONF' },
  { key: 'IVCI', name: 'Lower IVC', short: 'Lower IVC', at: { station: 'IVCI' }, node: 'IVCI' },
  { key: 'EPI', name: 'Abdominal wall vein', at: { vessel: 'EPI_SVC' } },
  route('C3', 'Paraumbilical vein'),
  { key: 'caput', name: 'Caput medusae', at: 'caput' },
  { key: 'ascites', name: 'Ascites', at: 'ascites', area: true },
  { key: 'AZY', name: 'Azygos vein', at: { station: 'AZY' } },
  { key: 'VAR', name: 'Esophageal varices', short: 'Varices', at: { station: 'VAR' }, node: 'VAR' },
  { key: 'GV', name: 'Fundal varices', at: { station: 'GV' } },
  { key: 'LGV', name: 'Left gastric vein', short: 'LGV', at: { station: 'LGV' }, node: 'LGV' },
  { key: 'spleen', name: 'Spleen', at: { station: 'organ:spleen' }, area: true },
  { key: 'SV', name: 'Splenic vein', at: { station: 'SV' } },
  { key: 'IMV', name: 'Inferior mesenteric vein', short: 'IMV', at: { station: 'IMV' }, node: 'IMV' },
  { key: 'SMV', name: 'Superior mesenteric vein', at: { station: 'SMV' } },
  route('C7', 'Retroperitoneal shunts'),
  route('C4', 'Rectal varices'),
  route('C5', 'Gastrorenal shunt'),
  route('C6', 'Splenorenal shunt'),
  route('C8', 'Periportal collaterals'),
  route('C9', 'Caval collaterals'),
  { key: 'TIPS', name: 'TIPS', at: { vessel: 'TIPS' } },
  { key: 'DIPS', name: 'DIPS', at: { vessel: 'DIPS' } },
  route('S_PC', 'Portocaval shunt'), route('S_DSR', 'Distal splenorenal shunt'), route('S_MC', 'Mesocaval shunt'), route('REX', 'Meso-Rex bypass'),
];
/** What a "pressures" figure prints: the nodes along the path from portal to systemic blood, and nothing more (a value on every vein would not read at column width). */
export const PRESSURE_KEYS: readonly string[] = ['RHV', 'SIN_R', 'CONF', 'IVCI', 'VAR', 'LGV', 'IMV'];
