// Optimistic governance for protocol upgrades (ZIPs), activated by ZIP-21. A
// council member proposes on the Council Governor; once two council members
// vote for it, queueing it forwards it to the Veto Governor, where delegates
// can veto it. A veto can be overridden by a Supermajority Governor proposal.
// The Council and Veto Governors share proposal ids.
import { ZkTokenGovernor } from './Governor'

export const ZkProtocolUpgradeCouncilGovernor = {
  address: '0x5850cb2858e9c6CAE0EB9bD940531F6108b320fc',
  startBlock: 73214313,
  abi: [
    {
      inputs: [
        { internalType: 'string', name: '_name', type: 'string' },
        {
          internalType: 'contract CouncilERC20',
          name: '_councilToken',
          type: 'address',
        },
        {
          internalType: 'contract IGovernor',
          name: '_councilVetoGovernor',
          type: 'address',
        },
        { internalType: 'address', name: '_governorAdmin', type: 'address' },
        {
          components: [
            {
              internalType: 'uint48',
              name: 'initialVotingDelay',
              type: 'uint48',
            },
            {
              internalType: 'uint32',
              name: 'initialVotingPeriod',
              type: 'uint32',
            },
            {
              internalType: 'uint256',
              name: 'initialProposalThreshold',
              type: 'uint256',
            },
            {
              internalType: 'uint256',
              name: 'initialQuorumFraction',
              type: 'uint256',
            },
            {
              internalType: 'uint256',
              name: 'initialSuperQuorumFraction',
              type: 'uint256',
            },
          ],
          internalType: 'struct BasicCouncilGovernor.InitialCouncilParams',
          name: '_params',
          type: 'tuple',
        },
        { internalType: 'uint256', name: '_quorumSeats', type: 'uint256' },
      ],
      stateMutability: 'nonpayable',
      type: 'constructor',
    },
    { inputs: [], name: 'FailedCall', type: 'error' },
    {
      inputs: [{ internalType: 'address', name: 'voter', type: 'address' }],
      name: 'GovernorAlreadyCastVote',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'GovernorAlreadyQueuedProposal',
      type: 'error',
    },
    { inputs: [], name: 'GovernorDisabledDeposit', type: 'error' },
    {
      inputs: [
        { internalType: 'address', name: 'proposer', type: 'address' },
        { internalType: 'uint256', name: 'votes', type: 'uint256' },
        { internalType: 'uint256', name: 'threshold', type: 'uint256' },
      ],
      name: 'GovernorInsufficientProposerVotes',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'targets', type: 'uint256' },
        { internalType: 'uint256', name: 'calldatas', type: 'uint256' },
        { internalType: 'uint256', name: 'values', type: 'uint256' },
      ],
      name: 'GovernorInvalidProposalLength',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'quorumNumerator', type: 'uint256' },
        { internalType: 'uint256', name: 'quorumDenominator', type: 'uint256' },
      ],
      name: 'GovernorInvalidQuorumFraction',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'quorumNumerator', type: 'uint256' },
        {
          internalType: 'uint256',
          name: 'superQuorumNumerator',
          type: 'uint256',
        },
      ],
      name: 'GovernorInvalidQuorumTooLarge',
      type: 'error',
    },
    {
      inputs: [{ internalType: 'address', name: 'voter', type: 'address' }],
      name: 'GovernorInvalidSignature',
      type: 'error',
    },
    {
      inputs: [
        {
          internalType: 'uint256',
          name: 'superQuorumNumerator',
          type: 'uint256',
        },
        { internalType: 'uint256', name: 'denominator', type: 'uint256' },
      ],
      name: 'GovernorInvalidSuperQuorumFraction',
      type: 'error',
    },
    {
      inputs: [
        {
          internalType: 'uint256',
          name: 'superQuorumNumerator',
          type: 'uint256',
        },
        { internalType: 'uint256', name: 'quorumNumerator', type: 'uint256' },
      ],
      name: 'GovernorInvalidSuperQuorumTooSmall',
      type: 'error',
    },
    { inputs: [], name: 'GovernorInvalidVoteParams', type: 'error' },
    { inputs: [], name: 'GovernorInvalidVoteType', type: 'error' },
    {
      inputs: [
        { internalType: 'uint256', name: 'votingPeriod', type: 'uint256' },
      ],
      name: 'GovernorInvalidVotingPeriod',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'GovernorNonexistentProposal',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'GovernorNotQueuedProposal',
      type: 'error',
    },
    {
      inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
      name: 'GovernorOnlyExecutor',
      type: 'error',
    },
    { inputs: [], name: 'GovernorQueueNotImplemented', type: 'error' },
    {
      inputs: [{ internalType: 'address', name: 'proposer', type: 'address' }],
      name: 'GovernorRestrictedProposer',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'address', name: 'account', type: 'address' },
      ],
      name: 'GovernorUnableToCancel',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        {
          internalType: 'enum IGovernor.ProposalState',
          name: 'current',
          type: 'uint8',
        },
        { internalType: 'bytes32', name: 'expectedStates', type: 'bytes32' },
      ],
      name: 'GovernorUnexpectedProposalState',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'address', name: 'account', type: 'address' },
        { internalType: 'uint256', name: 'currentNonce', type: 'uint256' },
      ],
      name: 'InvalidAccountNonce',
      type: 'error',
    },
    { inputs: [], name: 'InvalidShortString', type: 'error' },
    {
      inputs: [{ internalType: 'address', name: 'owner', type: 'address' }],
      name: 'OwnableInvalidOwner',
      type: 'error',
    },
    {
      inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
      name: 'OwnableUnauthorizedAccount',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint8', name: 'bits', type: 'uint8' },
        { internalType: 'uint256', name: 'value', type: 'uint256' },
      ],
      name: 'SafeCastOverflowedUintDowncast',
      type: 'error',
    },
    {
      inputs: [{ internalType: 'string', name: 'str', type: 'string' }],
      name: 'StringTooLong',
      type: 'error',
    },
    {
      inputs: [],
      name: 'ZkProtocolUpgradeCouncilGovernor__InvalidQuorumSeats',
      type: 'error',
    },
    {
      inputs: [],
      name: 'ZkProtocolUpgradeCouncilGovernor__QuorumFractionDisabled',
      type: 'error',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'address',
          name: 'oldVetoGovernor',
          type: 'address',
        },
        {
          indexed: true,
          internalType: 'address',
          name: 'newVetoGovernor',
          type: 'address',
        },
      ],
      name: 'CouncilVetoGovernorSet',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [],
      name: 'EIP712DomainChanged',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'address',
          name: 'previousOwner',
          type: 'address',
        },
        {
          indexed: true,
          internalType: 'address',
          name: 'newOwner',
          type: 'address',
        },
      ],
      name: 'OwnershipTransferred',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
      ],
      name: 'ProposalCanceled',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'address',
          name: 'proposer',
          type: 'address',
        },
        {
          indexed: false,
          internalType: 'address[]',
          name: 'targets',
          type: 'address[]',
        },
        {
          indexed: false,
          internalType: 'uint256[]',
          name: 'values',
          type: 'uint256[]',
        },
        {
          indexed: false,
          internalType: 'string[]',
          name: 'signatures',
          type: 'string[]',
        },
        {
          indexed: false,
          internalType: 'bytes[]',
          name: 'calldatas',
          type: 'bytes[]',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'voteStart',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'voteEnd',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'string',
          name: 'description',
          type: 'string',
        },
      ],
      name: 'ProposalCreated',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
      ],
      name: 'ProposalExecuted',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'etaSeconds',
          type: 'uint256',
        },
      ],
      name: 'ProposalQueued',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldProposalThreshold',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newProposalThreshold',
          type: 'uint256',
        },
      ],
      name: 'ProposalThresholdSet',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldQuorumNumerator',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newQuorumNumerator',
          type: 'uint256',
        },
      ],
      name: 'QuorumNumeratorUpdated',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldSuperQuorumNumerator',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newSuperQuorumNumerator',
          type: 'uint256',
        },
      ],
      name: 'SuperQuorumNumeratorUpdated',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'address',
          name: 'voter',
          type: 'address',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint8',
          name: 'support',
          type: 'uint8',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'weight',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'string',
          name: 'reason',
          type: 'string',
        },
      ],
      name: 'VoteCast',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'address',
          name: 'voter',
          type: 'address',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint8',
          name: 'support',
          type: 'uint8',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'weight',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'string',
          name: 'reason',
          type: 'string',
        },
        {
          indexed: false,
          internalType: 'bytes',
          name: 'params',
          type: 'bytes',
        },
      ],
      name: 'VoteCastWithParams',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldVotingDelay',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newVotingDelay',
          type: 'uint256',
        },
      ],
      name: 'VotingDelaySet',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldVotingPeriod',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newVotingPeriod',
          type: 'uint256',
        },
      ],
      name: 'VotingPeriodSet',
      type: 'event',
    },
    {
      inputs: [],
      name: 'BALLOT_TYPEHASH',
      outputs: [{ internalType: 'bytes32', name: '', type: 'bytes32' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'CLOCK_MODE',
      outputs: [{ internalType: 'string', name: '', type: 'string' }],
      stateMutability: 'pure',
      type: 'function',
    },
    {
      inputs: [],
      name: 'COUNTING_MODE',
      outputs: [{ internalType: 'string', name: '', type: 'string' }],
      stateMutability: 'pure',
      type: 'function',
    },
    {
      inputs: [],
      name: 'EXTENDED_BALLOT_TYPEHASH',
      outputs: [{ internalType: 'bytes32', name: '', type: 'bytes32' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'QUORUM',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: 'targets', type: 'address[]' },
        { internalType: 'uint256[]', name: 'values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: 'calldatas', type: 'bytes[]' },
        { internalType: 'bytes32', name: 'descriptionHash', type: 'bytes32' },
      ],
      name: 'cancel',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint8', name: 'support', type: 'uint8' },
      ],
      name: 'castVote',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint8', name: 'support', type: 'uint8' },
        { internalType: 'address', name: 'voter', type: 'address' },
        { internalType: 'bytes', name: 'signature', type: 'bytes' },
      ],
      name: 'castVoteBySig',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint8', name: 'support', type: 'uint8' },
        { internalType: 'string', name: 'reason', type: 'string' },
      ],
      name: 'castVoteWithReason',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint8', name: 'support', type: 'uint8' },
        { internalType: 'string', name: 'reason', type: 'string' },
        { internalType: 'bytes', name: 'params', type: 'bytes' },
      ],
      name: 'castVoteWithReasonAndParams',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint8', name: 'support', type: 'uint8' },
        { internalType: 'address', name: 'voter', type: 'address' },
        { internalType: 'string', name: 'reason', type: 'string' },
        { internalType: 'bytes', name: 'params', type: 'bytes' },
        { internalType: 'bytes', name: 'signature', type: 'bytes' },
      ],
      name: 'castVoteWithReasonAndParamsBySig',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [],
      name: 'clock',
      outputs: [{ internalType: 'uint48', name: '', type: 'uint48' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'councilVetoGovernor',
      outputs: [
        { internalType: 'contract IGovernor', name: '', type: 'address' },
      ],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'eip712Domain',
      outputs: [
        { internalType: 'bytes1', name: 'fields', type: 'bytes1' },
        { internalType: 'string', name: 'name', type: 'string' },
        { internalType: 'string', name: 'version', type: 'string' },
        { internalType: 'uint256', name: 'chainId', type: 'uint256' },
        { internalType: 'address', name: 'verifyingContract', type: 'address' },
        { internalType: 'bytes32', name: 'salt', type: 'bytes32' },
        { internalType: 'uint256[]', name: 'extensions', type: 'uint256[]' },
      ],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: 'targets', type: 'address[]' },
        { internalType: 'uint256[]', name: 'values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: 'calldatas', type: 'bytes[]' },
        { internalType: 'bytes32', name: 'descriptionHash', type: 'bytes32' },
      ],
      name: 'execute',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'payable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: 'targets', type: 'address[]' },
        { internalType: 'uint256[]', name: 'values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: 'calldatas', type: 'bytes[]' },
        { internalType: 'bytes32', name: 'descriptionHash', type: 'bytes32' },
      ],
      name: 'getProposalId',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: 'account', type: 'address' },
        { internalType: 'uint256', name: 'timepoint', type: 'uint256' },
      ],
      name: 'getVotes',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: 'account', type: 'address' },
        { internalType: 'uint256', name: 'timepoint', type: 'uint256' },
        { internalType: 'bytes', name: 'params', type: 'bytes' },
      ],
      name: 'getVotesWithParams',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'address', name: 'account', type: 'address' },
      ],
      name: 'hasVoted',
      outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: 'targets', type: 'address[]' },
        { internalType: 'uint256[]', name: 'values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: 'calldatas', type: 'bytes[]' },
        { internalType: 'bytes32', name: 'descriptionHash', type: 'bytes32' },
      ],
      name: 'hashProposal',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'pure',
      type: 'function',
    },
    {
      inputs: [],
      name: 'name',
      outputs: [{ internalType: 'string', name: '', type: 'string' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'address', name: 'owner', type: 'address' }],
      name: 'nonces',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'uint256[]', name: '', type: 'uint256[]' },
        { internalType: 'uint256[]', name: '', type: 'uint256[]' },
        { internalType: 'bytes', name: '', type: 'bytes' },
      ],
      name: 'onERC1155BatchReceived',
      outputs: [{ internalType: 'bytes4', name: '', type: 'bytes4' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'uint256', name: '', type: 'uint256' },
        { internalType: 'uint256', name: '', type: 'uint256' },
        { internalType: 'bytes', name: '', type: 'bytes' },
      ],
      name: 'onERC1155Received',
      outputs: [{ internalType: 'bytes4', name: '', type: 'bytes4' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'uint256', name: '', type: 'uint256' },
        { internalType: 'bytes', name: '', type: 'bytes' },
      ],
      name: 'onERC721Received',
      outputs: [{ internalType: 'bytes4', name: '', type: 'bytes4' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [],
      name: 'owner',
      outputs: [{ internalType: 'address', name: '', type: 'address' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'proposalDeadline',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
      ],
      name: 'proposalEta',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
      ],
      name: 'proposalNeedsQueuing',
      outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'proposalProposer',
      outputs: [{ internalType: 'address', name: '', type: 'address' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'proposalSnapshot',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'proposalThreshold',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
      ],
      name: 'proposalVotes',
      outputs: [
        { internalType: 'uint256', name: 'againstVotes', type: 'uint256' },
        { internalType: 'uint256', name: 'forVotes', type: 'uint256' },
        { internalType: 'uint256', name: 'abstainVotes', type: 'uint256' },
      ],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: '_targets', type: 'address[]' },
        { internalType: 'uint256[]', name: '_values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: '_calldatas', type: 'bytes[]' },
        { internalType: 'string', name: '_description', type: 'string' },
      ],
      name: 'propose',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: 'targets', type: 'address[]' },
        { internalType: 'uint256[]', name: 'values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: 'calldatas', type: 'bytes[]' },
        { internalType: 'bytes32', name: 'descriptionHash', type: 'bytes32' },
      ],
      name: 'queue',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      name: 'quorum',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'quorumDenominator',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'uint256', name: 'timepoint', type: 'uint256' }],
      name: 'quorumNumerator',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'quorumNumerator',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: 'target', type: 'address' },
        { internalType: 'uint256', name: 'value', type: 'uint256' },
        { internalType: 'bytes', name: 'data', type: 'bytes' },
      ],
      name: 'relay',
      outputs: [],
      stateMutability: 'payable',
      type: 'function',
    },
    {
      inputs: [],
      name: 'renounceOwnership',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        {
          internalType: 'contract IGovernor',
          name: '_newCouncilVetoGovernor',
          type: 'address',
        },
      ],
      name: 'setCouncilVetoGovernor',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        {
          internalType: 'uint256',
          name: '_newProposalThreshold',
          type: 'uint256',
        },
      ],
      name: 'setProposalThreshold',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint48', name: '_newVotingDelay', type: 'uint48' },
      ],
      name: 'setVotingDelay',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint32', name: '_newVotingPeriod', type: 'uint32' },
      ],
      name: 'setVotingPeriod',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
      ],
      name: 'state',
      outputs: [
        {
          internalType: 'enum IGovernor.ProposalState',
          name: '',
          type: 'uint8',
        },
      ],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      name: 'superQuorum',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'superQuorumNumerator',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'uint256', name: 'timepoint', type: 'uint256' }],
      name: 'superQuorumNumerator',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'bytes4', name: 'interfaceId', type: 'bytes4' }],
      name: 'supportsInterface',
      outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'token',
      outputs: [
        { internalType: 'contract IERC5805', name: '', type: 'address' },
      ],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'address', name: 'newOwner', type: 'address' }],
      name: 'transferOwnership',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        {
          internalType: 'uint256',
          name: 'newQuorumNumerator',
          type: 'uint256',
        },
      ],
      name: 'updateQuorumNumerator',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        {
          internalType: 'uint256',
          name: 'newSuperQuorumNumerator',
          type: 'uint256',
        },
      ],
      name: 'updateSuperQuorumNumerator',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [],
      name: 'version',
      outputs: [{ internalType: 'string', name: '', type: 'string' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'votingDelay',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'votingPeriod',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    { stateMutability: 'payable', type: 'receive' },
  ],
} as const

export const ZkProtocolUpgradeVetoGovernor = {
  address: '0x1A5386b85B18D431d7C1aa1BD51322B93b4f1cB4',
  startBlock: 73214315,
  abi: [
    {
      inputs: [
        {
          components: [
            { internalType: 'string', name: 'name', type: 'string' },
            { internalType: 'address', name: 'token', type: 'address' },
            { internalType: 'uint48', name: 'votingDelay', type: 'uint48' },
            { internalType: 'uint32', name: 'votingPeriod', type: 'uint32' },
            {
              internalType: 'uint256',
              name: 'proposalThreshold',
              type: 'uint256',
            },
            { internalType: 'address', name: 'vetoGuardian', type: 'address' },
            {
              internalType: 'address',
              name: 'vetoOverrideRole',
              type: 'address',
            },
            {
              internalType: 'uint48',
              name: 'vetoOverrideDuration',
              type: 'uint48',
            },
            {
              internalType: 'uint48',
              name: 'votingPeriodExtension',
              type: 'uint48',
            },
            {
              internalType: 'uint16',
              name: 'votingPeriodExtensionThresholdPct',
              type: 'uint16',
            },
            {
              internalType: 'uint256',
              name: 'vetoThresholdNumerator',
              type: 'uint256',
            },
            {
              internalType: 'contract TimelockController',
              name: 'timelock',
              type: 'address',
            },
            { internalType: 'address', name: 'governorAdmin', type: 'address' },
            { internalType: 'address', name: 'council', type: 'address' },
          ],
          internalType: 'struct BasicCouncilVetoGovernor.ConstructorParams',
          name: '_params',
          type: 'tuple',
        },
        {
          internalType: 'uint256',
          name: '_initialVetoThreshold',
          type: 'uint256',
        },
      ],
      stateMutability: 'nonpayable',
      type: 'constructor',
    },
    { inputs: [], name: 'CheckpointUnorderedInsertion', type: 'error' },
    { inputs: [], name: 'FailedCall', type: 'error' },
    {
      inputs: [{ internalType: 'address', name: 'voter', type: 'address' }],
      name: 'GovernorAlreadyCastVote',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'GovernorAlreadyQueuedProposal',
      type: 'error',
    },
    { inputs: [], name: 'GovernorDisabledDeposit', type: 'error' },
    {
      inputs: [
        {
          internalType: 'uint16',
          name: 'minorVetoExtensionThresholdPct',
          type: 'uint16',
        },
      ],
      name: 'GovernorExtendVetoPeriod_InvalidThreshold',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'address', name: 'proposer', type: 'address' },
        { internalType: 'uint256', name: 'votes', type: 'uint256' },
        { internalType: 'uint256', name: 'threshold', type: 'uint256' },
      ],
      name: 'GovernorInsufficientProposerVotes',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'targets', type: 'uint256' },
        { internalType: 'uint256', name: 'calldatas', type: 'uint256' },
        { internalType: 'uint256', name: 'values', type: 'uint256' },
      ],
      name: 'GovernorInvalidProposalLength',
      type: 'error',
    },
    {
      inputs: [{ internalType: 'address', name: 'voter', type: 'address' }],
      name: 'GovernorInvalidSignature',
      type: 'error',
    },
    {
      inputs: [
        {
          internalType: 'uint256',
          name: 'vetoThresholdNumerator',
          type: 'uint256',
        },
        {
          internalType: 'uint256',
          name: 'vetoThresholdDenominator',
          type: 'uint256',
        },
      ],
      name: 'GovernorInvalidVetoThresholdFraction',
      type: 'error',
    },
    { inputs: [], name: 'GovernorInvalidVoteParams', type: 'error' },
    { inputs: [], name: 'GovernorInvalidVoteType', type: 'error' },
    {
      inputs: [
        { internalType: 'uint256', name: 'votingPeriod', type: 'uint256' },
      ],
      name: 'GovernorInvalidVotingPeriod',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'GovernorNonexistentProposal',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'GovernorNotQueuedProposal',
      type: 'error',
    },
    {
      inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
      name: 'GovernorOnlyExecutor',
      type: 'error',
    },
    { inputs: [], name: 'GovernorQueueNotImplemented', type: 'error' },
    {
      inputs: [{ internalType: 'address', name: 'proposer', type: 'address' }],
      name: 'GovernorRestrictedProposer',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'address', name: 'account', type: 'address' },
      ],
      name: 'GovernorUnableToCancel',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        {
          internalType: 'enum IGovernor.ProposalState',
          name: 'current',
          type: 'uint8',
        },
        { internalType: 'bytes32', name: 'expectedStates', type: 'bytes32' },
      ],
      name: 'GovernorUnexpectedProposalState',
      type: 'error',
    },
    { inputs: [], name: 'GovernorVetoGuardian_Unauthorized', type: 'error' },
    {
      inputs: [
        { internalType: 'address', name: 'account', type: 'address' },
        { internalType: 'uint256', name: 'currentNonce', type: 'uint256' },
      ],
      name: 'InvalidAccountNonce',
      type: 'error',
    },
    { inputs: [], name: 'InvalidShortString', type: 'error' },
    {
      inputs: [{ internalType: 'address', name: 'owner', type: 'address' }],
      name: 'OwnableInvalidOwner',
      type: 'error',
    },
    {
      inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
      name: 'OwnableUnauthorizedAccount',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint8', name: 'bits', type: 'uint8' },
        { internalType: 'uint256', name: 'value', type: 'uint256' },
      ],
      name: 'SafeCastOverflowedUintDowncast',
      type: 'error',
    },
    {
      inputs: [{ internalType: 'string', name: 'str', type: 'string' }],
      name: 'StringTooLong',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint48', name: 'currentTimepoint', type: 'uint48' },
      ],
      name: 'VetoOverrideOutsideWindow',
      type: 'error',
    },
    {
      inputs: [{ internalType: 'address', name: 'caller', type: 'address' }],
      name: 'VetoOverrideUnauthorizedAccount',
      type: 'error',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        {
          internalType: 'enum IGovernor.ProposalState',
          name: 'currentState',
          type: 'uint8',
        },
      ],
      name: 'VetoOverrideUnexpectedState',
      type: 'error',
    },
    {
      inputs: [],
      name: 'ZkProtocolUpgradeVetoGovernor__InvalidVetoThreshold',
      type: 'error',
    },
    {
      inputs: [],
      name: 'ZkProtocolUpgradeVetoGovernor__ProposalThresholdNotZero',
      type: 'error',
    },
    {
      inputs: [],
      name: 'ZkProtocolUpgradeVetoGovernor__VetoThresholdFractionDisabled',
      type: 'error',
    },
    {
      anonymous: false,
      inputs: [],
      name: 'EIP712DomainChanged',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldVotingPeriodExtensionThresholdPct',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newVotingPeriodExtensionThresholdPct',
          type: 'uint256',
        },
      ],
      name: 'MinorVetoExtensionThresholdPctSet',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'address',
          name: 'previousOwner',
          type: 'address',
        },
        {
          indexed: true,
          internalType: 'address',
          name: 'newOwner',
          type: 'address',
        },
      ],
      name: 'OwnershipTransferred',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
      ],
      name: 'ProposalCanceled',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'address',
          name: 'proposer',
          type: 'address',
        },
        {
          indexed: false,
          internalType: 'address[]',
          name: 'targets',
          type: 'address[]',
        },
        {
          indexed: false,
          internalType: 'uint256[]',
          name: 'values',
          type: 'uint256[]',
        },
        {
          indexed: false,
          internalType: 'string[]',
          name: 'signatures',
          type: 'string[]',
        },
        {
          indexed: false,
          internalType: 'bytes[]',
          name: 'calldatas',
          type: 'bytes[]',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'voteStart',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'voteEnd',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'string',
          name: 'description',
          type: 'string',
        },
      ],
      name: 'ProposalCreated',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
      ],
      name: 'ProposalExecuted',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'extendedDeadline',
          type: 'uint256',
        },
      ],
      name: 'ProposalExtended',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'etaSeconds',
          type: 'uint256',
        },
      ],
      name: 'ProposalQueued',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldProposalThreshold',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newProposalThreshold',
          type: 'uint256',
        },
      ],
      name: 'ProposalThresholdSet',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
      ],
      name: 'ProposalVetoedByGuardian',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'address',
          name: 'oldTimelock',
          type: 'address',
        },
        {
          indexed: false,
          internalType: 'address',
          name: 'newTimelock',
          type: 'address',
        },
      ],
      name: 'TimelockChange',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'address',
          name: 'oldVetoGuardian',
          type: 'address',
        },
        {
          indexed: true,
          internalType: 'address',
          name: 'newVetoGuardian',
          type: 'address',
        },
      ],
      name: 'VetoGuardianModified',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
      ],
      name: 'VetoOverridden',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint48',
          name: 'oldVetoOverrideDuration',
          type: 'uint48',
        },
        {
          indexed: false,
          internalType: 'uint48',
          name: 'newVetoOverrideDuration',
          type: 'uint48',
        },
      ],
      name: 'VetoOverrideDurationSet',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'address',
          name: 'oldVetoOverrideRole',
          type: 'address',
        },
        {
          indexed: true,
          internalType: 'address',
          name: 'newVetoOverrideRole',
          type: 'address',
        },
      ],
      name: 'VetoOverrideRoleSet',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldVetoThresholdNumerator',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newVetoThresholdNumerator',
          type: 'uint256',
        },
      ],
      name: 'VetoThresholdNumeratorUpdated',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldVetoThreshold',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newVetoThreshold',
          type: 'uint256',
        },
      ],
      name: 'VetoThresholdSet',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'address',
          name: 'voter',
          type: 'address',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint8',
          name: 'support',
          type: 'uint8',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'weight',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'string',
          name: 'reason',
          type: 'string',
        },
      ],
      name: 'VoteCast',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: true,
          internalType: 'address',
          name: 'voter',
          type: 'address',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'proposalId',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint8',
          name: 'support',
          type: 'uint8',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'weight',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'string',
          name: 'reason',
          type: 'string',
        },
        {
          indexed: false,
          internalType: 'bytes',
          name: 'params',
          type: 'bytes',
        },
      ],
      name: 'VoteCastWithParams',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldVotingDelay',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newVotingDelay',
          type: 'uint256',
        },
      ],
      name: 'VotingDelaySet',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldVotingPeriodExtension',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newVotingPeriodExtension',
          type: 'uint256',
        },
      ],
      name: 'VotingPeriodExtensionSet',
      type: 'event',
    },
    {
      anonymous: false,
      inputs: [
        {
          indexed: false,
          internalType: 'uint256',
          name: 'oldVotingPeriod',
          type: 'uint256',
        },
        {
          indexed: false,
          internalType: 'uint256',
          name: 'newVotingPeriod',
          type: 'uint256',
        },
      ],
      name: 'VotingPeriodSet',
      type: 'event',
    },
    {
      inputs: [],
      name: 'BALLOT_TYPEHASH',
      outputs: [{ internalType: 'bytes32', name: '', type: 'bytes32' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'CLOCK_MODE',
      outputs: [{ internalType: 'string', name: '', type: 'string' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'COUNCIL',
      outputs: [{ internalType: 'address', name: '', type: 'address' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'COUNTING_MODE',
      outputs: [{ internalType: 'string', name: '', type: 'string' }],
      stateMutability: 'pure',
      type: 'function',
    },
    {
      inputs: [],
      name: 'EXTENDED_BALLOT_TYPEHASH',
      outputs: [{ internalType: 'bytes32', name: '', type: 'bytes32' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: 'targets', type: 'address[]' },
        { internalType: 'uint256[]', name: 'values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: 'calldatas', type: 'bytes[]' },
        { internalType: 'bytes32', name: 'descriptionHash', type: 'bytes32' },
      ],
      name: 'cancel',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint8', name: 'support', type: 'uint8' },
      ],
      name: 'castVote',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint8', name: 'support', type: 'uint8' },
        { internalType: 'address', name: 'voter', type: 'address' },
        { internalType: 'bytes', name: 'signature', type: 'bytes' },
      ],
      name: 'castVoteBySig',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint8', name: 'support', type: 'uint8' },
        { internalType: 'string', name: 'reason', type: 'string' },
      ],
      name: 'castVoteWithReason',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint8', name: 'support', type: 'uint8' },
        { internalType: 'string', name: 'reason', type: 'string' },
        { internalType: 'bytes', name: 'params', type: 'bytes' },
      ],
      name: 'castVoteWithReasonAndParams',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
        { internalType: 'uint8', name: 'support', type: 'uint8' },
        { internalType: 'address', name: 'voter', type: 'address' },
        { internalType: 'string', name: 'reason', type: 'string' },
        { internalType: 'bytes', name: 'params', type: 'bytes' },
        { internalType: 'bytes', name: 'signature', type: 'bytes' },
      ],
      name: 'castVoteWithReasonAndParamsBySig',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [],
      name: 'clock',
      outputs: [{ internalType: 'uint48', name: '', type: 'uint48' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'eip712Domain',
      outputs: [
        { internalType: 'bytes1', name: 'fields', type: 'bytes1' },
        { internalType: 'string', name: 'name', type: 'string' },
        { internalType: 'string', name: 'version', type: 'string' },
        { internalType: 'uint256', name: 'chainId', type: 'uint256' },
        { internalType: 'address', name: 'verifyingContract', type: 'address' },
        { internalType: 'bytes32', name: 'salt', type: 'bytes32' },
        { internalType: 'uint256[]', name: 'extensions', type: 'uint256[]' },
      ],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: '_targets', type: 'address[]' },
        { internalType: 'uint256[]', name: '_values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: '_calldatas', type: 'bytes[]' },
        { internalType: 'bytes32', name: '_descriptionHash', type: 'bytes32' },
      ],
      name: 'execute',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'payable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: 'targets', type: 'address[]' },
        { internalType: 'uint256[]', name: 'values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: 'calldatas', type: 'bytes[]' },
        { internalType: 'bytes32', name: 'descriptionHash', type: 'bytes32' },
      ],
      name: 'getProposalId',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: 'account', type: 'address' },
        { internalType: 'uint256', name: 'timepoint', type: 'uint256' },
      ],
      name: 'getVotes',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: 'account', type: 'address' },
        { internalType: 'uint256', name: 'timepoint', type: 'uint256' },
        { internalType: 'bytes', name: 'params', type: 'bytes' },
      ],
      name: 'getVotesWithParams',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      name: 'guardianVetoed',
      outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
        { internalType: 'address', name: '_account', type: 'address' },
      ],
      name: 'hasVoted',
      outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: 'targets', type: 'address[]' },
        { internalType: 'uint256[]', name: 'values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: 'calldatas', type: 'bytes[]' },
        { internalType: 'bytes32', name: 'descriptionHash', type: 'bytes32' },
      ],
      name: 'hashProposal',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'pure',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'isVetoOverridden',
      outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'minorVetoExtensionThresholdDenominator',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_timepoint', type: 'uint256' },
      ],
      name: 'minorVetoExtensionThresholdPct',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'minorVetoExtensionThresholdPct',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'name',
      outputs: [{ internalType: 'string', name: '', type: 'string' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'address', name: 'owner', type: 'address' }],
      name: 'nonces',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'uint256[]', name: '', type: 'uint256[]' },
        { internalType: 'uint256[]', name: '', type: 'uint256[]' },
        { internalType: 'bytes', name: '', type: 'bytes' },
      ],
      name: 'onERC1155BatchReceived',
      outputs: [{ internalType: 'bytes4', name: '', type: 'bytes4' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'uint256', name: '', type: 'uint256' },
        { internalType: 'uint256', name: '', type: 'uint256' },
        { internalType: 'bytes', name: '', type: 'bytes' },
      ],
      name: 'onERC1155Received',
      outputs: [{ internalType: 'bytes4', name: '', type: 'bytes4' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'address', name: '', type: 'address' },
        { internalType: 'uint256', name: '', type: 'uint256' },
        { internalType: 'bytes', name: '', type: 'bytes' },
      ],
      name: 'onERC721Received',
      outputs: [{ internalType: 'bytes4', name: '', type: 'bytes4' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
      ],
      name: 'overrideVeto',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [],
      name: 'owner',
      outputs: [{ internalType: 'address', name: '', type: 'address' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
      ],
      name: 'proposalDeadline',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'proposalEta',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
      ],
      name: 'proposalNeedsQueuing',
      outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'proposalProposer',
      outputs: [{ internalType: 'address', name: '', type: 'address' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: 'proposalId', type: 'uint256' },
      ],
      name: 'proposalSnapshot',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'proposalThreshold',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
      ],
      name: 'proposalVotes',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: '_targets', type: 'address[]' },
        { internalType: 'uint256[]', name: '_values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: '_calldatas', type: 'bytes[]' },
        { internalType: 'string', name: '_description', type: 'string' },
      ],
      name: 'propose',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address[]', name: 'targets', type: 'address[]' },
        { internalType: 'uint256[]', name: 'values', type: 'uint256[]' },
        { internalType: 'bytes[]', name: 'calldatas', type: 'bytes[]' },
        { internalType: 'bytes32', name: 'descriptionHash', type: 'bytes32' },
      ],
      name: 'queue',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      name: 'quorum',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: 'target', type: 'address' },
        { internalType: 'uint256', name: 'value', type: 'uint256' },
        { internalType: 'bytes', name: 'data', type: 'bytes' },
      ],
      name: 'relay',
      outputs: [],
      stateMutability: 'payable',
      type: 'function',
    },
    {
      inputs: [],
      name: 'renounceOwnership',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        {
          internalType: 'uint16',
          name: '_newMinorVetoExtensionThresholdPct',
          type: 'uint16',
        },
      ],
      name: 'setMinorVetoExtensionThresholdPct',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        {
          internalType: 'uint256',
          name: 'newProposalThreshold',
          type: 'uint256',
        },
      ],
      name: 'setProposalThreshold',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: '_vetoGuardian', type: 'address' },
      ],
      name: 'setVetoGuardian',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        {
          internalType: 'uint48',
          name: '_vetoOverrideDuration',
          type: 'uint48',
        },
      ],
      name: 'setVetoOverrideDuration',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'address', name: '_vetoOverrideRole', type: 'address' },
      ],
      name: 'setVetoOverrideRole',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_newVetoThreshold', type: 'uint256' },
      ],
      name: 'setVetoThreshold',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint48', name: 'newVotingDelay', type: 'uint48' },
      ],
      name: 'setVotingDelay',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint32', name: 'newVotingPeriod', type: 'uint32' },
      ],
      name: 'setVotingPeriod',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        {
          internalType: 'uint48',
          name: '_newVoteExtensionFraction',
          type: 'uint48',
        },
      ],
      name: 'setVotingPeriodExtension',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
      ],
      name: 'state',
      outputs: [
        {
          internalType: 'enum IGovernor.ProposalState',
          name: '',
          type: 'uint8',
        },
      ],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'bytes4', name: 'interfaceId', type: 'bytes4' }],
      name: 'supportsInterface',
      outputs: [{ internalType: 'bool', name: '', type: 'bool' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'timelock',
      outputs: [{ internalType: 'address', name: '', type: 'address' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'token',
      outputs: [
        { internalType: 'contract IERC5805', name: '', type: 'address' },
      ],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'address', name: 'newOwner', type: 'address' }],
      name: 'transferOwnership',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        {
          internalType: 'contract TimelockController',
          name: 'newTimelock',
          type: 'address',
        },
      ],
      name: 'updateTimelock',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [
        {
          internalType: 'uint256',
          name: 'newVetoThresholdNumerator',
          type: 'uint256',
        },
      ],
      name: 'updateVetoThresholdNumerator',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [],
      name: 'version',
      outputs: [{ internalType: 'string', name: '', type: 'string' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_proposalId', type: 'uint256' },
      ],
      name: 'vetoByGuardian',
      outputs: [],
      stateMutability: 'nonpayable',
      type: 'function',
    },
    {
      inputs: [],
      name: 'vetoGuardian',
      outputs: [{ internalType: 'address', name: '', type: 'address' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'vetoOverrideDuration',
      outputs: [{ internalType: 'uint48', name: '', type: 'uint48' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'vetoOverrideRole',
      outputs: [{ internalType: 'address', name: '', type: 'address' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_timepoint', type: 'uint256' },
      ],
      name: 'vetoThreshold',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'vetoThresholdDenominator',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'vetoThresholdNumerator',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [{ internalType: 'uint256', name: 'timepoint', type: 'uint256' }],
      name: 'vetoThresholdNumerator',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'votingDelay',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'votingPeriod',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [
        { internalType: 'uint256', name: '_timepoint', type: 'uint256' },
      ],
      name: 'votingPeriodExtension',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    {
      inputs: [],
      name: 'votingPeriodExtension',
      outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
      stateMutability: 'view',
      type: 'function',
    },
    { stateMutability: 'payable', type: 'receive' },
  ],
} as const

/** Votes on overriding a veto. Same contract as the Protocol Governor. */
export const ZkSupermajorityGovernor = {
  address: '0xfE93c81F5D761cFf1587565E25b25692f1C08718',
  startBlock: 73214273,
  abi: ZkTokenGovernor.abi,
} as const

/** Council seats (one per member). Its votes are a member's voting power on the Council Governor. */
export const ZkProtocolUpgradeCouncilToken = {
  address: '0x397558336796b6BD704946C4da1A7885e00a28f7',
} as const
