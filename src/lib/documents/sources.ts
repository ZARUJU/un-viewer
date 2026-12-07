import type { Organ } from './languages';
import type { Locale } from '../i18n';

interface Source {
  repo: string;
  organ: Organ;
  coverage: Record<Locale, string>;
  files: string[];
  exclude?: string[];
  sample: string[];
}

const languages = '{English,French,Spanish,Russian,Chinese,Arabic}';
const gaSample = `78session/${languages}/A_RES_78_{10,249}-*.xml`;
const scSample = [`2023/${languages}/S_RES_{2712,2720}-*.xml`, `2024/${languages}/S_RES_2728-*.xml`];

export const sources: Source[] = [
  {
    repo: 'GAresolutions', organ: 'general-assembly',
    coverage: {
      en: 'Resolutions from sessions 75–80 and emergency special sessions 10 and 11, primarily in English. Resolutions 78/10 and 78/249 are available in all six official languages.',
      ja: '第75〜80会期および第10・11緊急特別総会の決議を、英語版を中心に収録しています。決議 78/10 と 78/249 は全6公用語で閲覧できます。',
    },
    files: ['**/English/*.xml', gaSample, '80session/Arabic/A_RES_80_{2,107}-*.xml'],
    exclude: [
      '75session/English/75_274_F.xml', // French copy filed under English.
      '75session/English/75_290 B_E.xml', // Same FRBR Expression as part A.
      // These collections only identify their components, not the enclosing document.
      '80session/English/A_RES_80_236AB-2521243E.xml', '80session/English/A_RES_80_244AC-2521251E.xml',
      // Also distributed under the regular session directories.
      'Emergency sessions/ES-11/English/A_RES_ES-11_1-2204067E.xml',
      'Emergency sessions/ES-11/English/A_RES_ES-11_4_2223239E.xml',
      'Emergency sessions/ES-11/English/A_RES_ES-11_6-E.xml',
    ],
    sample: [gaSample],
  },
  {
    repo: 'GAdecisions', organ: 'general-assembly',
    coverage: {
      en: 'Decisions from sessions 76–78, including all available official language editions for session 78.',
      ja: '第76〜78会期の決定。第78会期は提供されている全公用語版を収録しています。',
    },
    files: ['{76,77} session/English/*.xml', `78 session/${languages}/*.xml`],
    sample: ['78 session/English/GA decision 78_401_E.xml'],
  },
  {
    repo: 'SCresolutions', organ: 'security-council',
    coverage: {
      en: 'Resolutions and presidential statements from 2000–2026, and drafts from the “Not adopted” collection. Resolutions from 2023–2024 and the drafts include the available official language editions.',
      ja: '2000〜2026年の決議・議長声明と「Not adopted」に収録された未採択案。2023〜2024年の決議と未採択案は提供されている公用語版も収録しています。',
    },
    files: [
      'Pre-2020/*/*.xml', '20*/English/*.xml', '2020/Arabic/S_RES_2510*.xml',
      `{2023,2024}/${languages}/*.xml`, 'PRST/*/*.xml', `Not adopted/${languages}/*.xml`,
    ],
    exclude: [
      '2020/English/S_PRST_2020_11.xml', // Also in the PRST collection.
      // Copies of resolutions under 2014 or a second 2019 filename.
      'Pre-2020/2015/S_RES_2193_1467585E.xml', 'Pre-2020/2015/S_RES_2194_1467590E.xml',
      'Pre-2020/2015/S_RES_2195_1467661E.xml', 'Pre-2020/2019/S_RES_2464_1906112E.xml',
    ],
    sample: [...scSample, 'PRST/2024/S_PRST_2024_1-*.xml', 'Not adopted/English/S_2023_212-*.xml'],
  },
  {
    repo: 'HRCresolutions', organ: 'human-rights-council', coverage: {
      en: 'Resolutions from sessions 54–61, with all available official language editions for session 54.',
      ja: '第54〜61会期の決議。第54会期は提供されている全公用語版を収録しています。',
    },
    files: ['*session/English/*E.xml', `54session/${languages}/*.xml`, '57session/Arabic/A_HRC_RES_57_37A.xml'],
    exclude: ['55session/English/A_HRC_RES_55_16E.xml'], // XML identifies and contains resolution 55/15.
    sample: ['54session/English/A_HRC_RES_54_10E.xml'],
  },
  {
    repo: 'ECOSOCresolutions', organ: 'economic-and-social-council', coverage: {
      en: 'Resolutions from 2021–2026, with all available official language editions for 2024 and 2025.',
      ja: '2021〜2026年の決議。2024・2025年は提供されている全公用語版を収録しています。',
    },
    files: ['20*/English/*.xml', `{2024,2025}/${languages}/*.xml`], sample: ['2024/English/E_RES_2024_1-*.xml'],
  },
  {
    repo: 'UNEAresolutions', organ: 'environment-assembly', coverage: {
      en: 'All resolutions in the pinned UNxml environment collection.',
      ja: '収録時点の UNxml 国連環境総会コレクションに含まれるすべての決議。',
    },
    files: [`UNEA resolutions/${languages}/*.xml`], sample: ['UNEA resolutions/English/UNEP_EA.2_Res.1_E.xml'],
  },
  {
    repo: 'uncitral', organ: 'uncitral', coverage: {
      en: 'The English text of the Convention on Contracts for the International Sale of Goods and its separate publication with explanatory notes.',
      ja: '国際物品売買契約に関する国際連合条約の英語正文、および解説付きの英語出版物。',
    },
    files: ['conventions/*.xml'], sample: ['conventions/*.xml'],
  },
];
