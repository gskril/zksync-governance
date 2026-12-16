type Address = `0x${string}`

// These should take precedence over ENS names
// All converted to lowercase to match the indexer
// Commenting out the ones that have ENS names
export const delegateNames: Record<Address, string> = {
  '0x000002c34bae6dd7bec72acba6aaac1e01a359de': 'SyncSwap',
  '0x2e21f5d32841cf8c7da805185a041400bf15f21a': 'Stani',
  // '0x1b686ee8e31c5959d9f5bbd8122a58682788eead': 'L2BEAT 💗',
  '0x9e0dc300b751aeddcd3f9525735cff5367bf986e': 'StableLab-ZKsync',
  '0xc11846203b0121c28285fa89ead2249aafffad2c': 'Cyfrin',
  // '0x3fb19771947072629c8eee7995a2ef23b72d4c8a': 'PGov',
  '0xdedd9b3214d422d7efe71465a0915e6d164f360d': 'Keating',
  // '0xe8d848debb3a3e12aa815b15900c8e020b863f31': 'dennisonbertram.eth',
  // '0xe93d59cc0bcecfd4ac204827ef67c5266079e2b5': '404 Gov',
  '0x0fbb75f1490a6403f13d1061aad3a75d708c5881': 'Moonsong Labs',
  // '0x1f76a6bf03429480472b3695e08689219ce15ed6': 'polar',
  // '0xed11e5ea95a5a3440fbaadc4cc404c56d0a5bb04': 'she256.eth',
  '0x3d462caefdfb22a9b748ad9d48ea8e581ea963e4':
    'Haberdasher Labs (Hats Protocol)',
  // '0x1709c344a17614d0da5cccb2ab6e0742b0ed0312': 'ZKsync Latam',
  '0x6abc6d5ce27162ae0227129495571040fe790c25': 'Zyfi',
  '0x3228e4ca48f44dc96f2a683195e9d324fd49d932': 'Holdstation',
  // '0x96f026ae1bd72f8881319541959018e6c1fd3071': 'zkSwap Finance',
  // '0x85670c918fd6a80bdc92202c59d20b6e0c01c7e9': 'drnick.eth',
  '0x59ffe3aa9d369181e5a1d51a75fecf5d5f6ae4c8': 'Blockworks Research',
  '0xaacc5b399df98be8a9125df267d50d357ebaa63b': 'SOPHON',
  '0x5c7d143c6d5fab7c5fab40f44dc39469466eb205': 'Koi Finance',
  // '0xc441b088d9b80faf6dcd5290b37d8f8da62fc638': 'Tevaera',
  // '0xc021a40e01810c0ce65145a7e96769f0a9984265': 'Vest',
  '0xd4045a9300b3d616226e8785528a7ae03031091e': '@chiefbuidl',
  '0xc639e18779c3e07bb3bce5e5acab0ca7e5b6915d': 'Ines txFusion',
  '0x1ec3c36acaa5915a7dd92067a867a0c022369480': 'ZK Penguin',
  // '0xbe97034b366c81e2081b46bf703315aa4e981b76': 'eteiss.eth',
  '0x7bc9b5d188f2896cd9ed7271ae748c9b8579b029': 'Hong',
  '0xc460de06adc7bbbda6fcba94a98e62252e1b242b': 'Alex MAZE',
  // '0x3ae5f83668b75328446c649b6ab342ac46d73b3c': 'growthepie',
  // '0x219895b55a5b88d6a32d48ba28793cd8010d6ee6': 'Madmaxx',
  '0xa911ccf5f6c7bd5fb25188d41a536890c3c8fae5':
    'Takeshi@Think Globally, Act Locally',
  // '0x8b580433568e521ad351b92b98150c0c65ce69b7': 'Daniel Ospina (RnDAO)',
  // '0xbe1d294fd9b71ae2f6831eb80777ff73fb73c953': 'Michael Lewellen',
  '0x8301d989c39cf8bd214810dca9a08880fde4151b': 'Xsolla ZK',
  '0x3dbdf33c95e5fc099447c405691f17cee0a7d381': 'Abstract',
  '0xe4527dc14ab339b22c4a8d1cea2f715aa817b835': 'Spearbit',
  '0xe2f9c50dba1e32044a8ebe5faf6954e9a114ed5d': 'Lens Protocol',
  // '0x97eb37a680ad57bc584bce942eb3990cb11bfdc1': 'fernandezdiego.eth',
  // '0x6cce9bae11b01e9fff30dbe790f64b459a614b0f': 'nevergoingtogiveyouup.eth',
  '0x6fc48b9d92880cb6d81f6832b84ada626c194d12': 'LambdaClass',
  '0xdc817f0977430c97d082d48fb85fcc2b2265f53c': 'Memento ZK Chain',
  // '0x3b12bfc36931155a8dc26c6636d0c888e9a3f55c': 'lex_node',
  '0x09fa762556e24ca89725b0e88f07143561803bb0': 'Demacia',
  // '0xf4b0556b9b6f53e00a1fdd2b0478ce841991d8fa': 'olimpio',
  // '0x4e3d9399c28c724293dd545225ec843ac4c9e953': 'Baki Er',
  '0x9b210d603fa8b3b0f7acd28f63234e8205d95636': 'Areta - ZKsync [new]',
  '0xb45580d32d4b0fa82078e46bb3b9a563a9b0e167': 'Matter Labs',
  // '0x429f9ada43e9f345cbb85ec88681bb70df808892': 'polynya.eth',
  '0x2a7fdc3a466d0c6922a3ee1f99ce9bb12170eda2': 'Cronos Labs',
  '0xafc7805c640c4a9e5d28f6a5eae23b50e59b831c': 'Dedaub',
}

/**
 * Security Council members' Safes, which hold the Protocol Upgrade Council's
 * seats (ZIP-21). Lowercase, like the indexer.
 */
export const councilMemberNames: Record<Address, string> = {
  '0xe38dc029623f0af56bdc46e5318610e257d6b760': 'Matter Labs',
  '0x870ec9631e28ee6c8b304e238e9b6890a99ab8aa': 'Nethermind',
  '0x305798c076b64be35aa6367c6632b79e29d0113a': 'OpenZeppelin',
  '0x356cf4ac9fa86f0a9dddc62e48082fe5cd14be7b': 'Spearbit',
  '0x3043bf9c9a512d20dda2c2b2c3d69af6f7fcd5b1': 'Chainlight',
  '0x9bc8d216d63b38c390e465d664feb63b67659c13': 'Cyfrin',
  '0xdbc2e250cba867d6619bed342ca3eca7b71e8b82': 'Dedaub',
  '0x46fc9a8a72456c84f42c5c9e5df46984c0078b15': 'PeckShield',
}
