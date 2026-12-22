import type { SBInstance } from '../generated/pdm';
import SBInstanceSummary from './SBInstanceSummary';
import sbiLowFilesystem from './fixtures/sbi_low_filesystem.json';
import sbiMidGit from './fixtures/sbi_mid_git.json';

// Real SBI JSON (src/oso/sbi/fixtures, made by scripts/pdm/make_fixtures.py) mapped by sbInstanceSummaryProps

export default {
  title: 'OSO/SBInstanceSummary',
  component: SBInstanceSummary,
  parameters: { layout: 'fullscreen' },
  args: {
    open: true,
    onClose: () => {},
    links: [{ label: 'Open in PTT', href: '#' }],
  },
};

/** Script from git, in an environment created for the run */
export const MidGit = { args: { sbi: sbiMidGit as SBInstance } };

/** Script from the filesystem: no repository or commit */
export const LowFilesystem = { args: { sbi: sbiLowFilesystem as SBInstance } };

export const NotRun = {
  args: { sbi: { sbi_id: 'sbi-1qda0q0ptdzj', telescope: 'ska_mid' } as SBInstance },
};
