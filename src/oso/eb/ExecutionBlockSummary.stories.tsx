import type { OSOExecutionBlock } from '../generated/pdm';
import ExecutionBlockSummary from './ExecutionBlockSummary';
import ebLowComplete from './fixtures/eb_low_complete.json';
import ebMidFailed from './fixtures/eb_mid_failed.json';

// Real EB JSON (src/oso/eb/fixtures, made by scripts/pdm/make_fixtures.py) mapped by executionBlockSummaryProps

export default {
  title: 'OSO/ExecutionBlockSummary',
  component: ExecutionBlockSummary,
  parameters: { layout: 'fullscreen' },
  args: {
    open: true,
    onClose: () => {},
    links: [{ label: 'Open in PTT', href: '#' }],
  },
};

export const LowComplete = { args: { eb: ebLowComplete as OSOExecutionBlock } };

/** A configure that fails a state transition, then an Abort with no response */
export const MidFailed = { args: { eb: ebMidFailed as OSOExecutionBlock } };

export const MidFailedCommands = {
  args: { eb: ebMidFailed as OSOExecutionBlock, initialTab: 'commands' },
};

export const Empty = {
  args: { eb: { eb_id: 'eb-1qda0q0mtc3j', telescope: 'ska_low' } as OSOExecutionBlock },
};
