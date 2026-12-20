/*eslint-disable no-undef */
const {Keypair} = require('@stellar/stellar-sdk')
const Node = require('../../models/node')

const pubkey = Keypair.random().publicKey()
const node = url => () => new Node({pubkey, url, domain: 'node.example'})

describe('node url', () => {
    test.each(['ws://host', 'wss://host:443', 'ws://8.8.8.8:9000', 'ws://some.node.com', 'ws://127.0.0.1:3001'])('url %s passes', url => {
        expect(node(url)).not.toThrow()
    })

    test.each(['http://host:30347', 'ws://user@host:1', 'ws://host:1/path', 'ws://host:1?x', 'ws://host:1#x', 'ws://[::1]:1',
        'host:3000', '127.0.0.1:3000', 'ws://host:0', 'ws://host:65536', 'ws://:3000', 'ws://a:b:c', '', 12345, ['ws://host:1']])('url %p is refused', url => {
        expect(node(url)).toThrow('url is undefined or invalid')
    })
})
