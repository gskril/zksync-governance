import { parseAbi } from 'viem'

import { ZkTokenGovernor } from './Governor'

// Protocol upgrades since ZIP-21. The Council Governor forwards a passed
// proposal to the Veto Governor under the same id.
export const ZkProtocolUpgradeCouncilGovernor = {
  address: '0x5850cb2858e9c6CAE0EB9bD940531F6108b320fc',
  startBlock: 73214313,
  abi: ZkTokenGovernor.abi,
} as const

export const ZkProtocolUpgradeVetoGovernor = {
  address: '0x1A5386b85B18D431d7C1aa1BD51322B93b4f1cB4',
  startBlock: 73214315,
  abi: parseAbi([
    'event ProposalCreated(uint256 proposalId, address proposer, address[] targets, uint256[] values, string[] signatures, bytes[] calldatas, uint256 voteStart, uint256 voteEnd, string description)',
    'event VoteCast(address indexed voter, uint256 proposalId, uint8 support, uint256 weight, string reason)',
    'event VoteCastWithParams(address indexed voter, uint256 proposalId, uint8 support, uint256 weight, string reason, bytes params)',
    'event ProposalExtended(uint256 indexed proposalId, uint256 extendedDeadline)',
    'event ProposalVetoedByGuardian(uint256 indexed proposalId)',
    'event VetoOverridden(uint256 proposalId)',
    'event ProposalQueued(uint256 proposalId, uint256 etaSeconds)',
    'event ProposalExecuted(uint256 proposalId)',
    'function vetoThreshold(uint256 timepoint) view returns (uint256)',
    'function minorVetoExtensionThresholdPct(uint256 timepoint) view returns (uint256)',
    'function minorVetoExtensionThresholdDenominator() view returns (uint256)',
    'function vetoOverrideDuration() view returns (uint48)',
    'function overrideVeto(uint256 proposalId)',
  ]),
} as const

export const ZkSupermajorityGovernor = {
  address: '0xfE93c81F5D761cFf1587565E25b25692f1C08718',
} as const

export const ZkProtocolUpgradeCouncilToken = {
  address: '0x397558336796b6BD704946C4da1A7885e00a28f7',
} as const
