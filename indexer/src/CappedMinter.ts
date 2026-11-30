import { keccak256, toHex, zeroAddress } from 'viem'

import { indexer } from './indexer'

const minterRole = keccak256(toHex('MINTER_ROLE'))

indexer.on(
  'CappedMinterFactory:CappedMinterV2Created',
  async ({ event, db }) => {
    await db.insert('cappedMinterCreatedEvent', {
      id: event.id,
      timestamp: event.block.timestamp,
      minter: event.args.minterAddress,
    })

    await db.insert('cappedMinter', {
      address: event.args.minterAddress,
      mintable: event.args.mintable,
      admin: event.args.admin,
      cap: event.args.cap,
      startTime: Number(event.args.startTime),
      expirationTime: Number(event.args.expirationTime),
      createdAt: Number(event.block.timestamp),
      minted: 0n,
      minter: zeroAddress,
    })
  }
)

indexer.on('CappedMinter:Minted', async ({ event, db }) => {
  await db.update('cappedMinter', { address: event.log.address }, (row) => ({
    minted: row.minted + event.args.amount,
  }))
})

indexer.on('CappedMinter:RoleGranted', async ({ event, db }) => {
  if (event.args.role === minterRole) {
    await db.update(
      'cappedMinter',
      { address: event.log.address },
      { minter: event.args.account }
    )
  }
})
