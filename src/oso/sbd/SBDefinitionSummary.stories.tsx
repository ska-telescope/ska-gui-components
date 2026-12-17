import type { SBDefinition } from '../generated/pdm';
import SBDefinitionSummary from './SBDefinitionSummary';
import lowMultiBeam from './fixtures/low_multi_beam.json';
import lowSingleBeam from './fixtures/low_single_beam.json';
import midMultiscan from './fixtures/mid_multiscan.json';

// Real SBD JSON (src/oso/sbd/fixtures, made by scripts/pdm/make_fixtures.py)
// mapped by summariseSbd / sbDefinitionSummaryProps

// Placeholder deployments; the links are built from the SBD's IDs
const extras = { odtUrl: 'https://example.org/odt', pttUrl: 'https://example.org/ptt' };

export default {
  title: 'OSO/SBDefinitionSummary',
  component: SBDefinitionSummary,
  parameters: { layout: 'fullscreen' },
  args: { open: true, onClose: () => {}, ...extras },
};

export const MidMultiscan = { args: { sbd: midMultiscan as SBDefinition } };

export const LowSingleBeam = { args: { sbd: lowSingleBeam as SBDefinition } };

export const LowMultiBeam = { args: { sbd: lowMultiBeam as SBDefinition } };

/** A reference that resolves to nothing: the summary shows "—" and a warning */
export const WithWarnings = {
  args: {
    sbd: {
      ...(lowMultiBeam as SBDefinition),
      targets: (lowMultiBeam as SBDefinition).targets!.slice(1),
    },
  },
};

export const NoScans = {
  args: { sbd: { sbd_id: 'sbd-1qd1tmmatdep', name: 'Blank SBD', telescope: 'ska_mid' } },
};
