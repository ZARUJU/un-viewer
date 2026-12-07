import type { Organ } from './languages';

interface Source {
  repo: string;
  organ: Organ;
  coverage: string;
  files: string[];
  sample: string[];
}

const languages = '{English,French,Spanish,Russian,Chinese,Arabic}';
const gaSample = `78session/${languages}/A_RES_78_{10,249}-*.xml`;
const scSample = [`2023/${languages}/S_RES_{2712,2720}-*.xml`, `2024/${languages}/S_RES_2728-*.xml`];

export const sources: Source[] = [
  {
    repo: 'GAresolutions', organ: 'general-assembly',
    coverage: 'Resolutions from session 78 in English, with additional language editions of 78/10 and 78/249.',
    files: ['78session/English/*.xml', gaSample], sample: [gaSample],
  },
  {
    repo: 'GAdecisions', organ: 'general-assembly',
    coverage: 'Decisions from session 78 in the available official languages.',
    files: [`78 session/${languages}/*.xml`], sample: ['78 session/English/GA decision 78_401_E.xml'],
  },
  {
    repo: 'SCresolutions', organ: 'security-council',
    coverage: 'Resolutions from 2023–2024, presidential statements from 2020–2026 and the drafts in the UNxml “Not adopted” collection.',
    files: [`{2023,2024}/${languages}/*.xml`, 'PRST/202[0-6]/*.xml', `Not adopted/${languages}/*.xml`],
    sample: [...scSample, 'PRST/2024/S_PRST_2024_1-*.xml', 'Not adopted/English/S_2023_212-*.xml'],
  },
  {
    repo: 'HRCresolutions', organ: 'human-rights-council', coverage: 'Resolutions from session 54.',
    files: [`54session/${languages}/*.xml`], sample: ['54session/English/A_HRC_RES_54_10E.xml'],
  },
  {
    repo: 'ECOSOCresolutions', organ: 'economic-and-social-council', coverage: 'Resolutions in the 2024 and 2025 collections.',
    files: [`{2024,2025}/${languages}/*.xml`], sample: ['2024/English/E_RES_2024_1-*.xml'],
  },
  {
    repo: 'UNEAresolutions', organ: 'environment-assembly', coverage: 'All resolutions in the pinned UNxml environment collection.',
    files: [`UNEA resolutions/${languages}/*.xml`], sample: ['UNEA resolutions/English/UNEP_EA.2_Res.1_E.xml'],
  },
  {
    repo: 'uncitral', organ: 'uncitral', coverage: 'The English text of the Convention on Contracts for the International Sale of Goods and its separate publication with explanatory notes.',
    files: ['conventions/*.xml'], sample: ['conventions/*.xml'],
  },
];
