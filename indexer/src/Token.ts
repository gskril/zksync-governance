import { indexer } from './indexer'

indexer.on('Token:DelegateChanged', async ({ event, db }) => {
  await db.insert('delegateChangedEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    delegator: event.args.delegator,
    fromDelegate: event.args.fromDelegate,
    toDelegate: event.args.toDelegate,
  })

  await db.upsert(
    'account',
    { address: event.args.delegator, delegate: event.args.toDelegate },
    { delegate: event.args.toDelegate }
  )
})

indexer.on('Token:DelegateVotesChanged', async ({ event, db }) => {
  await db.insert('delegateVotesChangedEvent', {
    id: event.id,
    timestamp: event.block.timestamp,
    delegate: event.args.delegate,
    previousBalance: event.args.previousBalance,
    newBalance: event.args.newBalance,
  })

  // Sometimes this event can be emitted without `DelegateChanged`
  await db.upsert(
    'account',
    { address: event.args.delegate, votes: event.args.newBalance },
    { votes: event.args.newBalance }
  )
})
